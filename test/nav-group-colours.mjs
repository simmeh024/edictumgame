// A colour for each menu group (13 December 2026): Settings › Navigation › Group colours. A row of colours for each
// group with a small menu as the preview, trying a colour before keeping it, the side bar following, the keys, the
// light and dark shades, Custom (the browser's colour picker, any colour, shaded to read on either theme), a reload,
// the phone's All pages sheet, and both ways back to the usual colours.
//   python3 build.py
//   node test/nav-group-colours.mjs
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
await page.addInitScript(() => {
  window.EDICTUM_PROBE = g => { window.__game = g; };
  /* the browser's colour picker is a window of its own that a test cannot reach: count that it opens, then send
     the events it would send */
  HTMLInputElement.prototype.showPicker = function () { window.__picks = (window.__picks || 0) + 1; };
});

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const navC = () => page.evaluate(() => { const n = window.__game.S.nation.nav; return n && n.c || ''; });
/* the colour an icon is drawn in, and the colour a swatch shows */
const sideIc = v => page.evaluate(v => { const e = document.querySelector(`.side nav.nav [data-v="${v}"] .nav-ic`); return e ? getComputedStyle(e).color : null; }, v);
const dot = (g, c) => page.evaluate(([g, c]) => { const e = document.querySelector(`#nv-col-${g}-${c} .ngc-dot`); return e ? getComputedStyle(e).backgroundColor : null; }, [g, c]);
const rowIc = g => page.evaluate(g => getComputedStyle(document.querySelector(`.ngc-r[data-g="${g}"] .ngc-ics`)).color, g);
const prevIc = g => page.evaluate(g => { const e = document.querySelector(`.ngc-pg[data-ngc-g="${g}"] .ngc-ic`); return e ? getComputedStyle(e).color : null; }, g);
const openTab = async () => {
  await page.evaluate(() => { location.hash = '#settings'; });
  await until(() => page.evaluate(() => window.__game.S.view === 'settings' && document.getElementById('sg-tab-nav')));
  await page.evaluate(() => document.getElementById('sg-tab-nav').click());
  await until(() => page.evaluate(() => !!document.getElementById('set-nav-colours')));
};

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Colourland');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await sleep(800);
  await page.evaluate(() => document.querySelector('#tut-g [data-act="tut-g-close"]')?.click());
  await openTab();

  /* the card: one row a group, Usual and 14 colours each, Usual chosen; a small menu as the preview */
  const card = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#set-nav-colours .ngc-r')];
    return { groups: rows.map(r => r.dataset.g), opts: rows.map(r => r.querySelectorAll('.ngc-o').length), checked: rows.map(r => r.querySelector('[aria-checked="true"]')?.dataset.c),
      tabbable: rows.map(r => [...r.querySelectorAll('.ngc-o')].filter(b => b.tabIndex === 0).length), radiogroups: document.querySelectorAll('#set-nav-colours [role="radiogroup"]').length,
      prev: [...document.querySelectorAll('#set-nav-colours .ngc-pg')].map(p => p.dataset.ngcG), sideGroups: [...document.querySelectorAll('.side nav.nav .nav-grp[data-g]')].map(g => g.dataset.g) };
  });
  check('Group colours has a row for every group of the menu', card.groups.length >= 6 && card.groups.join() === card.sideGroups.join(), JSON.stringify(card));
  check('each with Usual, 14 colours and Custom, as one set of radio buttons', card.opts.every(n => n === 16) && card.radiogroups === card.groups.length && card.tabbable.every(n => n === 1), JSON.stringify(card));
  check('every group starts on Usual', card.checked.every(c => c === ''), JSON.stringify(card.checked));
  check('the preview shows every group', card.prev.join() === card.groups.join(), JSON.stringify(card));
  check('Usual shows the group’s own tint', (await dot('land', 'usual')) === (await sideIc('map')), `${await dot('land', 'usual')} vs ${await sideIc('map')}`);
  check('and nothing is saved for a player who changes nothing', (await navC()) === '');
  await page.screenshot({ path: path.join(OUT, 'nav-colours-light.png'), fullPage: false });

  /* trying: pointing at Teal on Land and space colours the row, the preview and the side bar, without saving */
  const teal = await dot('land', 'teal'), usualMap = await sideIc('map');
  await page.hover('#nv-col-land-teal'); await sleep(300); /* the row and the preview ease into it */
  check('pointing at a colour tries it on the row', (await rowIc('land')) === teal, `${await rowIc('land')} vs ${teal}`);
  check('in the preview', (await prevIc('land')) === teal);
  check('and in the side bar', (await sideIc('map')) === teal, `${await sideIc('map')} vs ${teal}`);
  check('other groups keep theirs', (await prevIc('abroad')) !== teal);
  check('trying saves nothing', (await navC()) === '');
  await page.mouse.move(5, 890); await sleep(300);
  check('moving away gives the colour back', (await sideIc('map')) === usualMap && (await rowIc('land')) !== teal, `${await sideIc('map')}`);

  /* keeping it */
  await page.click('#nv-col-land-teal');
  await until(async () => (await navC()) === 'land:teal');
  await page.mouse.move(5, 890);
  check('a click keeps it, saved with the nation', (await navC()) === 'land:teal', await navC());
  check('the side bar takes it', (await sideIc('map')) === teal, `${await sideIc('map')} vs ${teal}`);
  check('the row says so and is checked', await page.evaluate(() => document.querySelector('#nv-col-land-teal').getAttribute('aria-checked') === 'true' && document.querySelector('.ngc-r[data-g="land"] .ngc-now').textContent === 'Teal'));
  check('the focus stays on the colour that was pressed', await page.evaluate(() => document.activeElement && document.activeElement.id === 'nv-col-land-teal'));
  check('the open page keeps the accent', await page.evaluate(() => { const on = document.querySelector('.side nav.nav .nav-btn.on .nav-ic'), a = document.createElement('i'); a.style.color = 'var(--accent)'; document.body.appendChild(a); const r = getComputedStyle(on).color === getComputedStyle(a).color; a.remove(); return r; }));

  /* the keys: an arrow moves to the next colour and keeps it, as in any set of radio buttons */
  await page.keyboard.press('ArrowRight');
  await until(async () => (await navC()) === 'land:blue');
  check('the right arrow moves to the next colour and keeps it', (await navC()) === 'land:blue' && await page.evaluate(() => document.activeElement && document.activeElement.id === 'nv-col-land-blue'), await navC());
  await page.keyboard.press('Home');
  await until(async () => (await navC()) === '');
  check('Home goes back to Usual', (await navC()) === '' && await page.evaluate(() => document.activeElement && document.activeElement.id === 'nv-col-land-usual'), await navC());

  /* Custom: the browser's colour picker, tried while it moves, kept when it closes on a new colour */
  const pick = (v, ev) => page.evaluate(([v, ev]) => { const i = document.getElementById('ngc-picker'); if (v) i.value = v; i.dispatchEvent(new Event(ev, { bubbles: true })); }, [v, ev]);
  const L = c => { const m = /oklch\(([\d.]+)/.exec(c || ''); return m ? +m[1] : NaN; };
  await page.click('#nv-col-land-own');
  check('Custom opens the browser’s colour picker', await page.evaluate(() => window.__picks === 1 && document.getElementById('ngc-picker')?.type === 'color'));
  check('starting from the group’s colour', (await page.evaluate(() => document.getElementById('ngc-picker').value)) === '#4d7a2a', await page.evaluate(() => document.getElementById('ngc-picker').value));
  check('opening it saves nothing', (await navC()) === '');
  await pick('#ff8800', 'input'); await sleep(300); /* the row and the preview ease into it */
  const tried = await sideIc('map');
  check('a colour moving in the picker is tried in the side bar and the preview', tried !== usualMap && (await prevIc('land')) === tried, `${tried} / ${await prevIc('land')}`);
  check('and not saved yet', (await navC()) === '');
  await pick('', 'change');
  await until(async () => (await navC()) === 'land:#ff8800');
  check('closing the picker on it keeps it', (await navC()) === 'land:#ff8800', await navC());
  check('Custom is chosen and says so', await page.evaluate(() => { const b = document.getElementById('nv-col-land-own'); return b.getAttribute('aria-checked') === 'true' && b.tabIndex === 0 && b.querySelector('.nvc-u-land') && document.querySelector('.ngc-r[data-g="land"] .ngc-now').textContent === 'Custom'; }));
  check('the menu keeps the colour as it was tried', (await sideIc('map')) === tried, `${await sideIc('map')} vs ${tried}`);
  await page.click('#nv-col-land-own');
  await pick('#00c000', 'input');
  check('a second pick is tried', (await sideIc('map')) !== tried);
  await page.mouse.click(1200, 120);
  check('a picker closed without a new colour gives the kept one back', (await sideIc('map')) === tried && (await navC()) === 'land:#ff8800', `${await sideIc('map')} ${await navC()}`);
  await page.click('#nv-col-land-own'); await pick('#fff2a8', 'change');
  await until(async () => (await navC()) === 'land:#fff2a8');
  check('a pale colour is darkened on the light theme, just enough to read', L(await sideIc('map')) <= 0.581, await sideIc('map'));
  await page.click('#nv-col-land-own'); await pick('#1c1f5a', 'change');
  await until(async () => (await navC()) === 'land:#1c1f5a');
  await page.mouse.move(5, 890); await sleep(300); /* off Custom, whose own colour a pointer resting there tries */
  await page.emulateMedia({ colorScheme: 'dark' }); await sleep(250);
  check('and a deep one lightened on the dark theme', L(await sideIc('map')) >= 0.739, await sideIc('map'));
  await page.emulateMedia({ colorScheme: 'light' }); await sleep(250);
  check('the picked colour reaches the menu through its own style rule', await page.evaluate(() => document.getElementById('ngc-css')?.textContent === '.nvc-u-land{--npc-u:#1c1f5a}'));

  /* two groups, light and dark, and a reload */
  await page.click('#nv-col-nation-gold'); await until(async () => /nation:gold/.test(await navC()));
  await page.click('#nv-col-abroad-rose'); await until(async () => /abroad:rose/.test(await navC()));
  await page.mouse.move(5, 890);
  check('each group keeps its own colour', /nation:gold/.test(await navC()) && /abroad:rose/.test(await navC()), await navC());
  const goldLight = await sideIc('cities');
  await page.emulateMedia({ colorScheme: 'dark' }); await sleep(250);
  const goldDark = await sideIc('cities');
  check('each colour has a shade for the dark theme', goldLight && goldDark && goldLight !== goldDark && goldDark === (await dot('nation', 'gold')), `${goldLight} / ${goldDark}`);
  await page.screenshot({ path: path.join(OUT, 'nav-colours-dark.png'), fullPage: false });
  const card2 = await page.locator('#set-nav-colours').boundingBox();
  if (card2) await page.screenshot({ path: path.join(OUT, 'nav-colours-card.png'), clip: { x: card2.x - 8, y: Math.max(0, card2.y - 8), width: card2.width + 16, height: Math.min(card2.height + 16, 900 - Math.max(0, card2.y - 8)) } });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation);
  await sleep(800);
  check('the colours are there after a reload', /nation:gold/.test(await navC()) && (await sideIc('cities')) === goldLight, `${await navC()} ${await sideIc('cities')}`);

  /* the phone's All pages sheet follows */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { location.hash = '#nation'; }); await until(() => page.evaluate(() => window.__game.S.view === 'nation' && !!document.querySelector('#tab-more')));
  await page.evaluate(() => document.querySelector('#tut-g [data-act="tut-g-close"]')?.click());
  await page.evaluate(() => document.querySelector('#tab-more').click());
  await until(() => page.evaluate(() => !!document.querySelector('#more-sheet .more-b[data-v="region"]')));
  const sheet = await page.evaluate(() => { const e = document.querySelector('#more-sheet .more-b[data-v="region"] .nav-ic'); return e ? getComputedStyle(e).color : null; });
  const rose = await page.evaluate(() => { const i = document.createElement('i'); i.style.color = 'var(--npc-rose)'; document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; });
  check('the phone’s All pages sheet takes the colour', sheet && sheet === rose, `${sheet} vs ${rose}`);
  await page.screenshot({ path: path.join(OUT, 'nav-colours-phone.png') });
  await page.evaluate(() => document.querySelector('#more-sheet [data-act="nav-more-x"]')?.click());
  await page.setViewportSize({ width: 1280, height: 900 });

  /* both ways back: the card's own button, and Reset navigation */
  await openTab();
  await page.click('#nv-col-reset'); await until(async () => (await navC()) === '');
  check('Usual colours for every group clears them', (await navC()) === '' && await page.evaluate(() => !(window.__game.S.nation.nav)), await navC());
  check('and the button rests until a colour is chosen again', await page.evaluate(() => document.getElementById('nv-col-reset').disabled));
  await page.click('#nv-col-coll-teal'); await until(async () => (await navC()) === 'coll:teal');
  check('Reset navigation is offered once a colour is chosen', await page.evaluate(() => !document.getElementById('nv-reset').disabled && /usual colours/.test(document.querySelector('#set-nav-reset').textContent)));
  await page.click('#nv-reset'); await until(async () => (await navC()) === '');
  check('and puts the usual colours back', (await navC()) === '');

  /* what is kept of a saved choice, read back as the game loads it; a group of the player's own */
  await edit(n => { n.nav = { o: JSON.stringify([['nation', '', ['nation', 'issues']], ['c3', 'Mine', ['map']]]), c: 'c3:teal,land:gold,bad key:teal,news:pink' }; });
  await sleep(400);
  await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation); await sleep(800);
  check('a saved colour for an unsound group or an unknown colour is not kept', (await navC()) === 'c3:teal,land:gold', await navC());
  check('a group of the player’s own takes its colour', (await sideIc('map')) === await page.evaluate(() => { const i = document.createElement('i'); i.style.color = 'var(--npc-teal)'; document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; }), `${await sideIc('map')}`);

  check('no errors in the page', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL ' + (e && e.stack || e)); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
