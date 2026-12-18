// The top of the side menu (18 December 2026): the region's line opens the Region page, the flag wears its frame and
// coat of arms (Settings › Navigation can turn that off), the epithet reads as an honour and opens Customise, the motto
// shows on hover, and a ▾ beside the name opens the nation's own menu, with its keys. Phones and the icon rail keep
// their short header. The stamps (alliance, Delegate) need other players: test/nav-header.test.mjs covers them.
//   python3 build.py
//   node test/nav-header.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.ico': 'image/x-icon' };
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await ctx.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, window.EDICTUM_PROBE.SNH, G); G.commit(n); G.render(); }, fn.toString());
const view = () => page.evaluate(() => window.__game.S.view);
const goNation = async () => { await page.evaluate(() => { location.hash = '#nation'; }); await until(async () => (await view()) === 'nation'); };
const focusId = () => page.evaluate(() => document.activeElement && document.activeElement.id);
const shot = (name, el = '.side-top') => page.locator(el).first().screenshot({ path: path.join(OUT, name) });
const dress = () => edit((n, P) => {
  n.motto = 'Through the stars, together';
  n.m200 = 3;
  const a = P.czDefaultArms(n, 1); a.on = 1;
  n.cz = Object.assign({}, n.cz, { t: 't-ducenti', f: 'f-double', a });
});

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Eternia');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await sleep(800);
  await page.evaluate(() => document.querySelector('#tut-g [data-act="tut-g-close"]')?.click());
  await goNation();

  /* a nation with nothing to show: the plain flag, no epithet, no motto */
  const bare = await page.evaluate(() => ({ plain: !!document.querySelector('.side-flag:not(.snh-deco)'), ep: !!document.querySelector('.side-ep') }));
  check('a new nation has its plain flag, and no epithet to show', bare.plain && !bare.ep, JSON.stringify(bare));
  await edit(n => { n.motto = ''; });
  const noMotto = await page.evaluate(() => ({ motto: !!document.querySelector('.snh-motto'), desc: document.querySelector('.side-nation').getAttribute('aria-describedby') }));
  check('without a motto there is nothing to show on hover', !noMotto.motto && noMotto.desc === null, JSON.stringify(noMotto));

  /* 3: the region's line */
  const reg = await page.evaluate(() => { const b = document.querySelector('.side-top .snh-reg'); return b && { tag: b.tagName, v: b.dataset.v, act: b.dataset.act, text: b.textContent, title: b.title, cls: b.className }; });
  check('the region’s line is a button to the Region page', reg && reg.tag === 'BUTTON' && reg.act === 'go' && reg.v === 'region' && /^Region of \S/.test(reg.text) && /brand-sub/.test(reg.cls), JSON.stringify(reg));
  check('and says how many nations the region has on hover', reg && /^.+ · \d+ nations$/.test(reg.title), reg && reg.title);
  await page.click('.side-top .snh-reg');
  check('a click opens the Region page', await until(async () => (await view()) === 'region'));
  await goNation();

  /* 5, 6, 8: dressed up */
  await dress();
  await sleep(300);
  const fl = await page.evaluate(() => { const f = document.querySelector('.side-nation .side-flag'); return f && { deco: f.classList.contains('snh-deco'), arms: f.classList.contains('snh-arms'), frame: !!f.querySelector('.czf'), armsSvg: !!f.querySelector('.cz-harms svg'),
    divs: f.querySelectorAll('div').length, w: Math.round(f.getBoundingClientRect().width), h: Math.round(f.getBoundingClientRect().height), flagW: Math.round((f.querySelector('.flag-frame') || f).getBoundingClientRect().width) }; });
  check('the flag wears its frame and coat of arms, as on the Nation page', fl && fl.deco && fl.arms && fl.frame && fl.armsSvg, JSON.stringify(fl));
  check('drawn with spans only, as a button may hold', fl && fl.divs === 0, JSON.stringify(fl));
  check('and fits the side bar', fl && fl.w > 150 && fl.w <= 216 && fl.h > 60 && fl.h < 200 && fl.flagW > 60, JSON.stringify(fl));
  const ep = await page.evaluate(() => { const b = document.querySelector('.side-who > .side-ep'); return b && { tag: b.tagName, id: b.dataset.id, text: b.textContent.trim(), medal: !!b.querySelector('svg.snh-medal'), title: b.title, label: b.getAttribute('aria-label'),
    inNation: !!b.closest('.side-nation'), color: getComputedStyle(b).color }; });
  check('the epithet is its own button, outside the nation’s, with a medal', ep && ep.tag === 'BUTTON' && !ep.inNation && ep.medal && ep.text === 'of the Two Hundred' && ep.id === 't-ducenti', JSON.stringify(ep));
  check('on hover it says how it was earned', ep && /200 nations/.test(ep.title) && /^Epithet: of the Two Hundred\. .*200 nations.* Show it in Customise\.$/.test(ep.label), JSON.stringify(ep));
  const motto = await page.evaluate(() => ({ desc: document.querySelector('.side-nation').getAttribute('aria-describedby'), text: document.getElementById('snh-motto')?.textContent, role: document.getElementById('snh-motto')?.getAttribute('role'),
    op: getComputedStyle(document.getElementById('snh-motto')).opacity }));
  check('the motto is the nation button’s description, hidden until wanted', motto.desc === 'snh-motto' && motto.text === '“Through the stars, together”' && motto.role === 'tooltip' && motto.op === '0', JSON.stringify(motto));
  await page.hover('.side-nation .side-nm');
  check('pointing at the nation shows the motto', await until(() => page.evaluate(() => getComputedStyle(document.getElementById('snh-motto')).opacity === '1'), 2000));
  await shot('nav-header-light-motto.png');
  await page.mouse.move(700, 500);
  check('and it goes again', await until(() => page.evaluate(() => getComputedStyle(document.getElementById('snh-motto')).opacity === '0'), 2000));
  await shot('nav-header-light.png');

  /* 12: the nation's menu */
  const mb = await page.evaluate(() => { const b = document.getElementById('snh-menu'); return b && { label: b.getAttribute('aria-label'), pop: b.getAttribute('aria-haspopup'), exp: b.getAttribute('aria-expanded'), afterPill: !b.previousElementSibling.classList.contains('side-nation') || !document.querySelector('.side-who .adm-pill') }; });
  check('a ▾ beside the name, closed', mb && mb.label === 'Nation menu' && mb.pop === 'menu' && mb.exp === 'false' && !(await page.$('#snh-pop')), JSON.stringify(mb));
  const nb = await page.evaluate(() => { const a = document.querySelector('.side-nation .side-nm').getBoundingClientRect(), b = document.getElementById('snh-menu').getBoundingClientRect(); return { overlap: a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom, gapBottom: Math.round(Math.abs(a.bottom - b.bottom)) }; });
  check('it sits beside the name, not over it', !nb.overlap && nb.gapBottom < 14, JSON.stringify(nb));
  await page.click('#snh-menu');
  const pop = await page.evaluate(() => ({ exp: document.getElementById('snh-menu').getAttribute('aria-expanded'), role: document.getElementById('snh-pop')?.getAttribute('role'),
    items: [...document.querySelectorAll('#snh-pop [role="menuitem"]')].map(b => b.id), focus: document.activeElement.id, cur: document.querySelector('#snh-pop .cur')?.id }));
  check('a click opens the menu: the nation’s page, Customise, Passport and Settings', pop.exp === 'true' && pop.role === 'menu' && ['snh-i-nation', 'snh-i-customise', 'snh-i-passport', 'snh-i-settings'].every((id, i) => pop.items[i] === id), JSON.stringify(pop));
  check('with the focus on its first item, and the page that is open marked', pop.focus === 'snh-i-nation' && pop.cur === 'snh-i-nation', JSON.stringify(pop));
  await shot('nav-header-menu.png', '.side');
  await page.keyboard.press('ArrowDown'); const k1 = await focusId();
  await page.keyboard.press('End'); const k2 = await focusId();
  await page.keyboard.press('ArrowDown'); const k3 = await focusId();
  await page.keyboard.press('ArrowUp'); const k4 = await focusId();
  check('the arrows, Home and End move through it, round the ends', k1 === 'snh-i-customise' && k2 === pop.items[pop.items.length - 1] && k3 === 'snh-i-nation' && k4 === k2, [k1, k2, k3, k4].join());
  /* the clock or a save draws the page again: the menu stays, and so does the focus */
  await page.keyboard.press('Home');
  await page.evaluate(() => { window.__game.S.lastCount = -1; window.__game.render(); });
  check('a redraw keeps it open, with the focus where it was', (await page.$('#snh-pop')) && (await focusId()) === 'snh-i-nation');
  await page.keyboard.press('Escape');
  check('Escape closes it and goes back to the ▾', !(await page.$('#snh-pop')) && (await focusId()) === 'snh-menu' && (await page.getAttribute('#snh-menu', 'aria-expanded')) === 'false');
  await page.keyboard.press('ArrowUp');
  check('ArrowUp on the ▾ opens it at its last item', (await page.$('#snh-pop')) && (await focusId()) === pop.items[pop.items.length - 1]);
  await page.keyboard.press('Tab');
  check('Tab closes it', !(await page.$('#snh-pop')));
  await page.click('#snh-menu');
  await page.click('.main', { position: { x: 400, y: 300 } });
  check('a click elsewhere closes it', !(await page.$('#snh-pop')));
  await page.click('#snh-menu'); await page.click('#snh-i-passport');
  check('Passport goes to the passport, and the menu is gone', await until(async () => (await view()) === 'passport') && !(await page.$('#snh-pop')));
  await page.click('#snh-menu'); await page.click('#snh-i-settings');
  check('Settings goes to the settings', await until(async () => (await view()) === 'settings'));
  await goNation();

  /* 6: the epithet opens Customise at its own tile */
  await page.click('.side-who > .side-ep');
  check('the epithet opens Customise at its tile', await until(async () => (await view()) === 'customise' && await page.evaluate(() => !!document.querySelector('[data-czid="t-ducenti"]'))));
  await goNation();

  /* 5: Settings › Navigation turns the dress off and on, saved with the nation */
  await page.evaluate(() => { location.hash = '#settings'; });
  await until(async () => (await view()) === 'settings' && await page.evaluate(() => !!document.getElementById('sg-tab-nav')));
  await page.evaluate(() => document.getElementById('sg-tab-nav').click());
  await until(() => page.evaluate(() => !!document.getElementById('set-nav-top')));
  const card = await page.evaluate(() => { const c = document.getElementById('set-nav-top'), b = document.getElementById('set-nav-presets'); return c && { on: document.getElementById('nv-flagdeco').checked, hint: c.textContent, before: !!(b && (c.compareDocumentPosition(b) & 4)), scope: c.querySelector('.sg-scope, [data-scope]')?.textContent || '' }; });
  check('Settings › Navigation has the flag’s card, before the presets, ticked', card && card.on && card.before && /frame and its coat of arms, as on your Nation page/.test(card.hint), JSON.stringify(card));
  await page.screenshot({ path: path.join(OUT, 'nav-header-settings.png') });
  await page.click('#nv-flagdeco');
  check('unticking it keeps the plain flag with the nation', await until(() => page.evaluate(() => (window.__game.S.nation.nav || {}).f === 'p' && !!document.querySelector('.side-nation .side-flag:not(.snh-deco)'))));
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation);
  await until(() => page.evaluate(() => !!document.querySelector('.side-nation')));
  check('and after a reload', await page.evaluate(() => (window.__game.S.nation.nav || {}).f === 'p' && !!document.querySelector('.side-nation .side-flag:not(.snh-deco)')));
  await until(() => page.evaluate(() => !!document.getElementById('nv-flagdeco')));
  check('the card says so', await page.evaluate(() => !document.getElementById('nv-flagdeco').checked));
  await page.click('#nv-flagdeco');
  check('ticking it dresses the flag again, and nothing is left saved', await until(() => page.evaluate(() => !window.__game.S.nation.nav && !!document.querySelector('.side-nation .side-flag.snh-deco'))));
  await page.click('#nv-flagdeco');
  await until(() => page.evaluate(() => (window.__game.S.nation.nav || {}).f === 'p'));
  await page.click('#nv-reset');
  check('Reset navigation brings the dress back', await until(() => page.evaluate(() => !window.__game.S.nation.nav && !!document.querySelector('.side-nation .side-flag.snh-deco'))));
  await goNation();

  /* the icon rail: the flag alone */
  await edit(n => { n.nav = { s: 'i' }; });
  await sleep(300);
  const rail = await page.evaluate(() => { const vis = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
    return { plain: !!document.querySelector('.side-nation .side-flag:not(.snh-deco)'), menu: vis('#snh-menu'), ep: vis('.side-who > .side-ep'), w: Math.round(document.querySelector('.side-flag').getBoundingClientRect().width) }; });
  check('the icon rail keeps its small plain flag, without the ▾ or the epithet', rail.plain && !rail.menu && !rail.ep && rail.w <= 60, JSON.stringify(rail));
  await edit(n => { delete n.nav; });

  /* the dark theme */
  await page.emulateMedia({ colorScheme: 'dark' });
  await sleep(300);
  const dk = await page.evaluate(() => getComputedStyle(document.querySelector('.side-who > .side-ep')).color);
  check('the epithet takes a lighter gold in the dark', dk !== ep.color, `${dk} vs ${ep.color}`);
  await shot('nav-header-dark.png');
  await page.click('#snh-menu');
  await shot('nav-header-dark-menu.png', '.side');
  await page.keyboard.press('Escape');
  await page.emulateMedia({ colorScheme: 'light' });

  /* French */
  await page.evaluate(() => { localStorage.setItem('statehood.lang.v1', 'fr'); });
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation);
  await until(() => page.evaluate(() => !!document.getElementById('snh-menu')));
  await page.click('#snh-menu');
  const fr = await until(() => page.evaluate(() => { const t = document.querySelector('#snh-i-nation .snh-il')?.textContent, l = document.getElementById('snh-menu').getAttribute('aria-label'), r = document.querySelector('.snh-reg')?.textContent;
    return t === 'Page de la nation' && l === 'Menu de la nation' && /^Région/.test(r || '') ? { t, l, r } : null; }), 4000);
  check('in French too', !!fr, JSON.stringify(fr));
  await page.keyboard.press('Escape');
  await page.evaluate(() => { localStorage.removeItem('statehood.lang.v1'); });
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation);

  /* a phone: the one-line header as before */
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(500);
  await until(() => page.evaluate(() => !!document.querySelector('.tabbar')));
  const ph = await page.evaluate(() => { const vis = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; }, top = document.querySelector('.side-top').getBoundingClientRect();
    return { plain: !!document.querySelector('.side-nation .side-flag:not(.snh-deco)'), menu: vis('#snh-menu'), ep: vis('.side-who > .side-ep'), reg: vis('.snh-reg'), h: Math.round(top.height), w: Math.round(document.querySelector('.side-flag').getBoundingClientRect().width) }; });
  check('a phone keeps its one-line header: the small plain flag and the name', ph.plain && !ph.menu && !ph.ep && !ph.reg && ph.h < 60 && ph.w <= 44, JSON.stringify(ph));
  await page.screenshot({ path: path.join(OUT, 'nav-header-phone.png'), clip: { x: 0, y: 0, width: 390, height: 140 } });

  check('no script errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.error(e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
