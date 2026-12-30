// The Cities page, redesigned (game/edictum.html, "the Cities page, redesigned", 30 November 2026), driven in a browser:
// every city as cards with one "Needs you" line, a slim stockpile and the construction queue folded to one line; one
// city with its list beside it, its scene, a name bar that stays with a switcher and four tabs, a strip at a glance and
// its buildings as tiles; a building's panel and the plans in drawers (Best here first, sorted as asked); the Upgrades
// page behind the gold ↑ block (one by one, chosen together, or the cheapest in each city); "Let the councils decide
// all"; the keys; the view kept across a reload; and the phone. The owner asked for it with nineteen cities in mind.
//   python3 build.py
//   node test/cities-redesign-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the test
// probe. Screenshots go to test/out/.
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
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const txt = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const S = () => page.evaluate(() => { const s = window.__game.S; return { v: s.cxvNow, sel: s.cxSel, tab: s.cxTab, open: s.cityOpen, bp: s.cxBp }; });
const nat = () => page.evaluate(() => window.__game.S.nation);
const D = 864e5, H = 36e5;

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Tilemark');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* seven cities on land around the capital: buildings at several colours, one going up, a Market Hall at gold */
  await edit((n, now, G) => {
    const M = G.MAP, cap = n.cities[0].c, T = G.XP().territory(), mi = T.list.findIndex(x => x.me), d = 864e5, dist = new Map([[cap, 0]]), q = [cap];
    while (q.length) { const c = q.shift(), k = dist.get(c); if (k >= 9) continue; for (let i = 0; i < 6; i++) { const nb = M.nbr[c * 6 + i]; if (nb < 0 || dist.has(nb) || M.T[nb] < 2) continue; if (T.owner[nb] >= 0 && T.owner[nb] !== mi) continue; dist.set(nb, k + 1); q.push(nb); } }
    const have = new Set((n.claims || []).map(e => e.c));
    n.claims = (n.claims || []).concat([...dist.keys()].filter(c => !have.has(c) && c !== cap).map((c, i) => ({ c, t: now - d + i })));
    const picks = []; for (const [c, k] of [...dist.entries()].sort((x, y) => y[1] - x[1])) { if (k < 3) continue; if (picks.every(p => { let s = new Set([p]), f = [p]; for (let j = 0; j < 3; j++) { const nx = []; for (const y of f) for (let i = 0; i < 6; i++) { const nb = M.nbr[y * 6 + i]; if (nb >= 0 && !s.has(nb)) { s.add(nb); nx.push(nb); } } f = nx; } return !s.has(c); })) picks.push(c); if (picks.length >= 6) break; }
    const nm = ['Fenwick', 'Ashmere', 'Brightwater', 'Saltmere', 'Kestrel Ford', 'Hollowgate'];
    n.cities[0].b = [{ k: 'farm', s: now - 9 * d, d: now - 8 * d, a: 1, ug: 3 }, { k: 'sawmill', s: now - 9 * d, d: now - 8 * d, a: 1, ug: 1 }, { k: 'market', s: now - 9 * d, d: now - 8 * d, a: 1, ug: 5 }, { k: 'harbour', s: now - 3600e3, d: now + 5 * 3600e3, a: 1 }];
    picks.forEach((c, i) => n.cities.push({ id: 'c' + (i + 1), c, nm: nm[i], t: now - 6 * d, b: [{ k: 'farm', s: now - 5 * d, d: now - 4 * d, a: 1, ug: i % 5 }].concat(i % 2 ? [{ k: 'sawmill', s: now - 5 * d, d: now - 4 * d, a: 1 }] : []) }));
    n.cities[1].my = { nm: 'Juno Wendlecott', tr: 'steward', t: now - 3 * d };
    n.pop = Math.max(n.pop || 0, 80); n.popAt = now; n.stock = { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 }; n.stockAt = now; n._stockSet = true;
  });
  await go('cities');
  const N = (await nat()).cities.length;
  check('the test nation holds several cities', N >= 5, N);

  /* every city: one line of what needs you, a slim stockpile, the queue folded, the totals and the cards */
  check('Cities opens on every city', (await S()).v === 'all' && /All cities/.test(await txt('.cx-vh .eyebrow')));
  check('one "Needs you" line, with idle builders, empty blocks and cities with no mayor', /Needs you/.test(await txt('.cx-needs')) && await page.locator('.cx-needs [data-act="cx-cf"][data-v="idle"]').count() === 1 && await page.locator('.cx-needs [data-act="cx-cf"][data-v="mayor"]').count() === 1, await txt('.cx-needs'));
  check('the stockpile is one slim line of five, each opening where it comes from, and gold’s square', await page.locator('.cx-ss .cx-ss-r[data-act="res-bd"]:not(.cx-ss-sq)').count() === 5 && await page.locator('.cx-ss .cx-ss-sq[data-act="res-bd"][data-r="gold"]').count() === 1);
  check('the construction queue is folded to one line', /Construction Queue · 0 \/ 5/.test(await txt('.cx-ql-b') || '') && await page.locator('#bq').count() === 0, await txt('.cx-ql-b'));
  await page.click('.cx-ql-b'); await sleep(300);
  check('and opens on a click, its button saying so', await page.locator('.cx-ql #bq').count() === 1 && (await page.getAttribute('.cx-ql-b', 'aria-expanded')) === 'true');
  await page.click('.cx-ql-b'); await sleep(300);
  check('the totals: buildings, upgrades fitted and what buildings make a day', /buildings/.test(await txt('.cx-tots')) && /upgrades fitted/.test(await txt('.cx-tots')) && /food a day from buildings/.test(await txt('.cx-tots')), await txt('.cx-tots'));
  const cards = await page.locator('.cx-cards .cx-card:not(.cx-card-add)').count();
  check('a card for every city, each with its scene, its blocks and its three crews', cards === N && await page.locator('.cx-card canvas[data-cx-sky]').count() === N && await page.locator('.cx-card .cx-crews .cx-crew').count() === 3 * N, `${cards} of ${N}`);
  check('the scenes on the cards are drawn', await until(() => page.evaluate(() => [...document.querySelectorAll('.cx-card canvas[data-cx-sky]')].every(c => c.width > 50))));
  /* a redraw of the page keeps the pictures, and only the one whose city changed is drawn again (30 December 2026) */
  const pics = () => page.evaluate(() => [...document.querySelectorAll('.cx-card canvas[data-cx-sky]')].map(c => [c.dataset.cxSky.split('|')[1], c.__kept === 1, c.toDataURL()]));
  await page.evaluate(() => { document.querySelectorAll('.cx-card canvas[data-cx-sky]').forEach(c => { c.__kept = 1; }); }); const line = await txt('.cx-ss');
  await edit((n, now) => { n.stock = { ...n.stock, food: 210 }; n.stockAt = now; n._stockSet = true; }); const p0 = await pics();
  check('a redraw for something else, here less food, leaves the scenes where they are', await txt('.cx-ss') !== line && p0.length === N && p0.every(p => p[1]), p0.filter(p => !p[1]).length + ' replaced');
  const wall = (await nat()).cities[1].id; await page.evaluate(id => { const G = window.__game, n = G.clone(G.S.nation), c = n.cities.find(c => c.id === id); window.__wl = c.wl; c.wl = 2; G.commit(n); G.render(); }, wall); const p1 = await pics();
  check('a city with new walls has its scene drawn again, the others as they were', p1.length === N && p1.every((p, i) => p[0] === p0[i][0] && (p[2] !== p0[i][2]) === (p[0] === wall)), p1.filter((p, i) => p[2] !== p0[i][2]).map(p => p[0]).join() + ' for ' + wall);
  await page.evaluate(id => { const G = window.__game, n = G.clone(G.S.nation), c = n.cities.find(c => c.id === id); if (window.__wl) c.wl = window.__wl; else delete c.wl; G.commit(n); G.render(); }, wall);
  check('and with the walls gone, the picture it had', (await pics()).every((p, i) => p[2] === p0[i][2])); await edit((n, now) => { n.stock = { ...n.stock, food: 390 }; n.stockAt = now; n._stockSet = true; });
  await page.click('.cx-needs [data-act="cx-cf"][data-v="mayor"]'); await sleep(300);
  const noMy = await page.locator('.cx-cards .cx-card:not(.cx-card-add)').count();
  check('a chip filters the cards: no mayor leaves out the city that has one', noMy === N - 1 && (await page.getAttribute('.cx-needs [data-act="cx-cf"][data-v="mayor"]', 'aria-pressed')) === 'true', noMy);
  await page.click('.cx-filt [data-act="cx-cf"][data-v="all"]'); await sleep(200);
  await page.selectOption('#cx-csort', 'name'); await sleep(300);
  const byName = await page.evaluate(() => [...document.querySelectorAll('.cx-card:not(.cx-card-add) .cx-card-t b')].map(b => b.textContent));
  check('and sorts them, here by name', byName.join('|') === byName.slice().sort((a, b) => a.localeCompare(b)).join('|'), byName.join(', '));
  await page.click('[data-act="cx-cards"][data-v="table"]'); await sleep(300);
  check('Table shows every city in a sortable table', await page.locator('#cx-ovw tbody tr').count() === N);
  await page.click('[data-act="cx-cards"][data-v="cards"]'); await sleep(200);
  await page.screenshot({ path: path.join(OUT, 'cities-redesign-overview.png'), fullPage: true });
  const overH = await page.evaluate(() => document.documentElement.scrollHeight);
  check('every city fits on a short page', overH < 2600, overH);

  /* city titles, Village to World City (11 December 2026): a border in the title's colour, its chip, the sort by title
     and the table's Title column; the titles are taken off again afterwards. The capital stays untitled. */
  const TL = [0, 8, 1, 7, 2, 4, 3];
  await edit((n, now, G, tl = [0, 8, 1, 7, 2, 4, 3]) => { n.cities.forEach((c, i) => { if (tl[i % 7]) c.tl = tl[i % 7]; }); });
  await sleep(400);
  const tiCard = () => page.evaluate(() => [...document.querySelectorAll('.cx-cards .cx-card:not(.cx-card-add)')].map(c => ({ id: c.dataset.id,
    col: ([...c.classList].find(k => /^ti-/.test(k)) || '').slice(3), chip: (c.querySelector('.cx-card-t .blk-ti') || {}).textContent || '', bc: getComputedStyle(c).borderTopColor })));
  const want = (await nat()).cities.map((c, i) => [c.id, TL[i % 7]]);
  const NAMES = ['', 'Village', 'Small Town', 'Town', 'City', 'Great City', 'Metropolis', 'Megalopolis', 'World City'], COLS = ['', 'white', 'grey', 'bronze', 'green', 'teal', 'cyan', 'blue', 'purple'];
  const RGB = { white: 'rgb(255, 255, 255)', grey: 'rgb(138, 150, 147)', bronze: 'rgb(168, 104, 46)', green: 'rgb(46, 154, 82)', blue: 'rgb(47, 111, 208)', purple: 'rgb(138, 76, 208)' };
  const got = await tiCard();
  const bad = want.filter(([id, l]) => { const c = got.find(x => x.id === id); return !c || c.col !== COLS[l] || c.chip !== NAMES[l] || (RGB[COLS[l]] && c.bc !== RGB[COLS[l]]); });
  check('each city’s card has its title’s border colour and chip (white Village, grey Small Town, green City, blue Megalopolis, purple World City)', !bad.length, JSON.stringify(got));
  await page.selectOption('#cx-csort', 'ti'); await sleep(300);
  const hi = (await tiCard()).map(c => c.chip);
  check('Title, biggest first puts the World City first and the untitled capital last', hi[0] === 'World City' && hi[1] === 'Megalopolis' && hi[hi.length - 1] === '', hi.join(','));
  await page.selectOption('#cx-csort', 'til'); await sleep(300);
  const lo = (await tiCard()).map(c => c.chip);
  check('Title, smallest first the other way', lo[0] === '' && lo[lo.length - 1] === 'World City', lo.join(','));
  await page.screenshot({ path: path.join(OUT, 'cities-titles.png'), fullPage: true });
  const darkPrev = await page.evaluate(() => { const r = document.documentElement, v = r.getAttribute('data-theme'); r.setAttribute('data-theme', 'dark'); return v; });
  await sleep(200);
  const darkBc = (await tiCard()).map(c => c.bc);
  check('in the dark each title keeps a colour of its own', new Set(darkBc.slice(1)).size === darkBc.length - 1, darkBc.join(' | '));
  await page.screenshot({ path: path.join(OUT, 'cities-titles-dark.png'), fullPage: true });
  await page.evaluate(v => { const r = document.documentElement; if (v == null) r.removeAttribute('data-theme'); else r.setAttribute('data-theme', v); }, darkPrev);
  await page.click('[data-act="cx-cards"][data-v="table"]'); await sleep(300);
  check('the table has a Title column, each titled city’s chip in it', /Title/.test(await txt('#cx-ovw thead th.cx-ov-ti') || '') && await page.locator('#cx-ovw tbody td.cx-ov-ti .blk-ti').count() === want.filter(([, l]) => l).length);
  await page.click('[data-act="cx-cards"][data-v="cards"]'); await sleep(200);
  await page.selectOption('#cx-csort', 'name');
  await edit(n => { n.cities.forEach(c => { delete c.tl; delete c.ti; }); });
  await sleep(300);

  /* one city: its scene, the name bar that stays, the switcher, four tabs, the glance, the tiles */
  const cid = (await nat()).cities[0].id;
  await page.click(`.cx-card[data-id="${cid}"]`); await sleep(400);
  check('a card opens its city', (await S()).v === 'city' && (await S()).sel === cid && await page.locator(`#city-${cid}.cx-detail`).count() === 1);
  check('the city keeps the game’s own scene, drawn full width', await until(() => page.evaluate(id => { const c = document.querySelector(`#city-${id} .cx-sky canvas`); return !!c && c.width > 300; }, cid)));
  check('four tabs: Buildings, People, Defence, More', (await page.locator(`#city-${cid} .cx-tabs .stab`).allTextContents()).map(t => t.replace(/\d|!/g, '').trim()).join() === 'Buildings,People,Defence,More');
  check('the list of cities sits beside it, with a way back to all of them', await page.locator('.cx-v-city .cx-list .cx-item:not(.cx-add)').count() === N && await page.locator('.cx-rh [data-act="cx-view"][data-v="all"]').isVisible());
  check('the glance: what it makes, its blocks, its three crews and its matter', /Makes a day/i.test(await txt(`#city-${cid} .cx-gl`)) && /Builders/.test(await txt(`#city-${cid} .cx-gl`)) && /Upgrade crew/.test(await txt(`#city-${cid} .cx-gl`)) && /Masons/.test(await txt(`#city-${cid} .cx-gl`)));
  check('its buildings are tiles: the farm at blue offers purple', await page.locator(`#bld-${cid}-farm.cx-tile .ugb i.on`).count() === 3 && /Next: purple/.test(await txt(`#bld-${cid}-farm .cx-ts`)) && await page.locator(`#bld-${cid}-farm [data-act="cx-up"]`).count() === 1);
  check('the harbour going up shows its time', /Going up/.test(await txt(`#bld-${cid}-harbour`) || ''));
  check('the Market Hall at gold says so', /All five upgrades/.test(await txt(`#bld-${cid}-market .cx-ts`) || ''), await txt(`#bld-${cid}-market .cx-ts`));
  /* room below the page, so how far it happens to scroll is not what decides this: without it the bar's own place in
     the document is the furthest the page goes, and a few pixels either way settle the check */
  await page.evaluate(() => { document.body.style.paddingBottom = '1400px'; });
  await page.evaluate(() => window.scrollTo(0, 700)); await sleep(300);
  const bar = await page.evaluate(id => { const b = document.querySelector(`#city-${id} .cx-bar`), r = b.getBoundingClientRect(); return { top: Math.round(r.top), pos: getComputedStyle(b).position, y: Math.round(window.scrollY) }; }, cid);
  check('scrolling down, the name bar and tabs stay at the top', bar.pos === 'sticky' && bar.y >= 700 && bar.top >= -1 && bar.top <= 2, JSON.stringify(bar));
  await page.evaluate(() => { document.body.style.paddingBottom = ''; });
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
  await page.screenshot({ path: path.join(OUT, 'cities-redesign-city.png') });

  /* the tile's one action: the upgrade starts from the tile */
  const sum = st => Object.values(st).reduce((x, y) => x + y, 0), tb0 = sum((await nat()).stock);
  await page.click(`#bld-${cid}-sawmill [data-act="cx-up"]`); await sleep(400);
  const saw = (await nat()).cities[0].b.find(b => b.k === 'sawmill');
  check('↑ Upgrade on a tile starts that upgrade', !!saw.uu && saw.uu.u === 2 && sum((await nat()).stock) < tb0, JSON.stringify(saw.uu));
  check('and the farm’s tile now offers the queue instead', await page.locator(`#bld-${cid}-farm [data-act="bq-up-add"]`).count() === 1 && /\+ Queue/.test(await txt(`#bld-${cid}-farm .cx-ta`)));

  /* a building's panel and the plans, in drawers */
  await page.click(`#bld-${cid}-farm [data-act="cx-bp"]`); await sleep(300);
  check('a tile opens its building’s panel: the row with its upgrades, Details and ⋯', await page.locator(`#cx-drw.cx-drw-bp #bp-${cid}-farm`).count() === 1 && await page.locator(`#cx-drw [data-act="cx-menu"][data-k="farm"]`).count() === 1 && await page.locator('#cx-drw details.bld-more').count() === 1);
  await page.click('#cx-drw .cx-drw-x'); await sleep(250);
  check('× closes it, the focus back on the tile', await page.locator('#cx-drw').count() === 0 && await page.evaluate(() => document.activeElement?.dataset.act === 'cx-bp'));
  await page.click('#cx-build-b'); await sleep(300);
  check('Build… opens the plans in a drawer, focused on its title', await page.locator('#cx-drw.cx-drw-pick .cat-wrap').count() === 1 && await page.evaluate(() => document.activeElement?.id === 'cx-drw-h'));
  const best = await page.evaluate(() => [...document.querySelectorAll('.cx-best-l li')].map(li => li.querySelector('b').textContent));
  check('Best here comes first: up to three that make the most here, with their cost and time', best.length >= 1 && best.length <= 3 && await page.locator('.cx-best [data-act="cx-best"]').count() === best.length, JSON.stringify(best));
  await page.selectOption('#cx-ps', 'time'); await sleep(300);
  const times = await page.evaluate(() => [...document.querySelectorAll('#cat-ready ~ .opts .opt-t')].map(e => parseFloat(e.textContent)));
  check('the plans sort as asked, here the quickest first', times.length > 2 && times.every((t, i) => i === 0 || t >= times[i - 1] - 1e-9), times.slice(0, 6).join(', '));
  await page.selectOption('#cx-ps', ''); await sleep(200);
  await page.screenshot({ path: path.join(OUT, 'cities-redesign-plans.png') });
  const b0 = (await nat()).cities[0].b.length;
  await page.click('.cx-best [data-act="cx-best"]'); await sleep(400);
  check('Build from Best here orders it', (await nat()).cities[0].b.length === b0 + 1);
  await page.keyboard.press('Escape'); await sleep(250);
  check('Escape closes the plans, the focus back on Build…', await page.locator('#cx-drw').count() === 0 && await page.evaluate(() => document.activeElement?.id === 'cx-build-b'));

  /* the keys */
  await page.keyboard.press('2'); await sleep(250);
  check('2 opens People', (await S()).tab === 'ppl');
  await page.keyboard.press(']'); await sleep(300);
  const s1 = await S();
  check('] opens the next city, on the same tab', s1.sel !== cid && s1.tab === 'ppl', JSON.stringify(s1));
  await page.keyboard.press('['); await sleep(300);
  check('[ goes back', (await S()).sel === cid);
  await page.keyboard.press('1'); await sleep(200);
  await page.keyboard.press('b'); await sleep(300);
  check('B opens the plans', (await S()).open === cid);
  await page.keyboard.press('Escape'); await sleep(200);
  await page.keyboard.press('f'); await sleep(300);
  check('F goes to the search in the head, which opens under it', await page.evaluate(() => document.activeElement?.id === 'cxf-q') && !(await page.locator('#cxf-pop').getAttribute('hidden') !== null));
  await page.keyboard.type('farm'); await sleep(400);
  check('the search lists every farm', await page.locator('#cxf-out .cxf-r').count() === N, await page.locator('#cxf-out .cxf-r').count());
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await sleep(250);
  check('Escape clears it, then closes it', await page.evaluate(() => !window.__game.S.cxQ && !window.__game.S.cxfOpen) && (await page.locator('#cxf-pop').getAttribute('hidden')) !== null);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());

  /* the ↑ block: every city's upgrades on one page */
  const badge = await txt('.cx-upb-n');
  check('the gold ↑ block on the right of the search counts the upgrades that can start now', /^\d+$/.test(badge || '') && +badge > 0, badge);
  await page.keyboard.press('u'); await sleep(400);
  check('U opens the Upgrades page', (await S()).v === 'up' && await page.locator('.cx-up .cx-ur').count() > 3 && (await page.getAttribute('.cx-upb', 'aria-pressed')) === 'true');
  check('a retool is listed for the Market Hall at gold', await page.locator('.cx-ur:has([data-act="tier-pick"][data-k="market"])').count() + await page.locator('.cx-ur .tier-b').count() >= 1);
  check('the sawmill being upgraded waits its turn: its next is to be queued', /Queue green|Queue/.test(await txt(`.cx-ur:has([data-id="${cid}"][data-k="sawmill"])`) || ''), await txt(`.cx-ur:has([data-id="${cid}"][data-k="sawmill"])`));
  await page.selectOption('#cx-uc', 'c1'); await sleep(300);
  const onlyC1 = await page.evaluate(() => [...document.querySelectorAll('.cx-ur [data-act="cx-bpgo"]')].map(b => b.dataset.id));
  check('the city filter shows one city’s', onlyC1.length >= 1 && onlyC1.every(id => id === 'c1'), onlyC1.join(','));
  await page.selectOption('#cx-uc', 'all'); await sleep(200);
  await page.selectOption('#cx-us', 'city'); await sleep(300);
  check('By city groups them under each city', await page.locator('.cx-upl .cx-ug').count() >= 3);
  await page.screenshot({ path: path.join(OUT, 'cities-redesign-upgrades.png'), fullPage: true });
  /* more orders (the owner, 11 December 2026): every shown row looked up in cxUpRows */
  const upOpts = await page.evaluate(() => [...document.querySelectorAll('#cx-us option')].map(o => o.value + '=' + o.textContent));
  check('the sort offers cheapest, most expensive, quickest, both colour orders and by city, and no filters', upOpts.join('|') === 'cheap=Cheapest first|dear=Most expensive first|quick=Quickest first|colour=Lowest colour first|high=Highest colour first|city=By city', upOpts.join(' | '));
  const shown = () => page.evaluate(() => { const R = window.EDICTUM_PROBE.CXV().cxUpRows(window.__game.S.nation, Date.now());
    return [...document.querySelectorAll('.cx-upl .cx-ur [data-act="cx-bpgo"]')].map(b => { const r = R.find(x => x.ct.id === b.dataset.id && x.k === b.dataset.k); return r ? { id: r.id, k: r.k, kind: r.kind, u: r.u || 9, tot: r.tot, t: r.tq.t, h: r.h, why: r.why, wait: !!r.wait } : null; }); });
  const all = (await shown()).length, chip = (f, v) => page.click(`#cx-uf-${f}-${v}`).then(() => sleep(250));
  await page.selectOption('#cx-us', 'dear'); await sleep(300);
  const dear = await shown();
  check('Most expensive first puts the dearest on top', dear.length === all && dear.every(r => r) && dear.every((r, i) => !i || dear[i - 1].tot >= r.tot), dear.map(r => r && r.tot).join(','));
  await page.selectOption('#cx-us', 'high'); await sleep(300);
  const high = await shown();
  check('Highest colour first puts the retools, then gold, on top', high.length === all && high.every(r => r) && high.every((r, i) => !i || high[i - 1].u >= r.u), high.map(r => r && r.u).join(','));
  await page.selectOption('#cx-us', 'cheap'); await sleep(300);
  /* the colours as chips, one or several at a time, in any order */
  let parts = 0; const colN = [];
  for (let lv = 1; lv <= 5; lv++) {
    await chip('col', lv);
    const only = await shown(); parts += only.length; colN.push(only.length);
    check(`the ${['grey', 'green', 'blue', 'purple', 'gold'][lv - 1]} chip shows that colour alone${lv === 5 ? ', with the retools' : ''}`, only.every(r => r && (r.kind === 'up' ? r.u === lv : lv === 5)) && only.every((r, i) => !i || only[i - 1].tot <= r.tot), only.map(r => r && r.kind + r.u).join(','));
    await chip('col', lv);
  }
  check('the five colours together are every row', all > 0 && parts === all, `${parts} of ${all}`);
  await chip('col', 1); await chip('col', 2);
  check('two colours show both', (await shown()).length === colN[0] + colN[1], `${(await shown()).length} of ${colN[0]} + ${colN[1]}`);
  check('a chip keeps the focus after a click', await page.evaluate(() => document.activeElement?.id === 'cx-uf-col-2'), await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName));
  await page.click('.cx-usort [data-f="x"]'); await sleep(250);
  check('Clear filters shows every row again, and goes away', (await shown()).length === all && await page.locator('.cx-usort [data-f="x"]').count() === 0);
  /* what can be ordered now (a player, 30 December 2026): two works too many for the stores, one city's crew busy */
  await edit(n => { n.stock = { food: 60, timber: 60, iron: 60, oil: 60, goods: 60 }; n.stockAt = Date.now(); n._stockSet = true; }); await sleep(300);
  const st = {}; const cnt = v => page.evaluate(v => +document.querySelector('#cx-uf-st-' + v + ' .cx-ust-n').textContent, v);
  for (const v of ['all', 'ok', 'now', 'q', 'no']) { await chip('st', v); st[v] = await shown(); check(`the chip ${v} counts the rows it shows`, await cnt(v) === st[v].length, `${await cnt(v)}, shows ${st[v].length}`);
    if (v === 'ok') { check('Available now shows no grey button and no reason why not', await page.locator('.cx-upl button[disabled], .cx-upl .cx-ur.off, .cx-upl .cx-ur-why, .cx-upl .tier-why').count() === 0); await page.screenshot({ path: path.join(OUT, 'cities-upgrades-available.png'), fullPage: true }); } }
  check('this nation has some of each: to start, to queue and neither', st.now.length > 0 && st.q.length > 0 && st.no.length > 0, `${st.now.length}, ${st.q.length}, ${st.no.length}`);
  check('Available now is what can start and what can be queued', st.ok.every(r => !r.why) && st.ok.length === st.now.length + st.q.length && st.now.every(r => !r.wait) && st.q.every(r => r.wait));
  check('and Not available is the rest', st.no.every(r => r.why) && st.ok.length + st.no.length === st.all.length);
  /* a city raising an economy level: its button refuses, so it is grey */
  await chip('st', 'now'); const free = (await shown()).find(r => r.kind === 'up' && r.id !== `${cid}:farm`).id, fc = free.split(':')[0];
  const lvl = on => page.evaluate(([fc, on]) => { const G = window.__game, n = G.clone(G.S.nation), c = n.cities.find(x => x.id === fc), now = Date.now(); if (on) c.b.push({ k: 'market', s: now - 5 * 864e5, d: now - 4 * 864e5, a: 1, ug: 5, eu: { l: 1, s: now - 1000, d: now + 36e5, p: { goods: 1 } } }); else c.b = c.b.filter(b => b.k !== 'market'); G.commit(n); G.render(); }, [fc, on]);
  await lvl(true); await sleep(300); await chip('st', 'no');
  const held = (await shown()).find(r => r.id === free); check('an upgrade is not available while its city raises an economy level', !!held && /raising the Market Hall first/.test(held.why), JSON.stringify(held));
  await lvl(false); await sleep(300);
  /* a building, a group of buildings, a tier, the work time */
  await chip('st', 'all'); await page.selectOption('#cx-ub', 'sawmill'); await sleep(250);
  const sawR = await shown(); check('one building shows it in every city', sawR.length > 0 && sawR.every(r => r.k === 'sawmill') && await cnt('all') === sawR.length, sawR.map(r => r.k).join(','));
  await page.selectOption('#cx-ub', 'g:prod'); await sleep(250);
  const prod = await shown(); check('a group shows its buildings', prod.length > sawR.length && await page.evaluate(ks => { const g = [...document.querySelector('#cx-ub option[value="g:prod"]').parentElement.children].map(o => o.value); return ks.every(k => g.includes(k)) && !ks.includes('market'); }, prod.map(r => r.k)), prod.map(r => r.k).join(','));
  await page.selectOption('#cx-ub', 'all'); const hs = st.all.map(r => r.h).sort((x, y) => x - y), hLim = [4, 8, 12, 24, 48].find(h => h >= hs[0]) || 48;
  await page.selectOption('#cx-uh', String(hLim)); await sleep(250);
  const fast = await shown(); check('Work time keeps the ones that take no longer', fast.length === hs.filter(h => h <= hLim).length && fast.every(r => r.h <= hLim), `${hLim} h: ${fast.map(r => r.h).join(',')} of ${hs.join(',')}`);
  /* a chosen one that a filter hides is not ordered with the rest */
  await page.selectOption('#cx-uh', '0'); await page.selectOption('#cx-uc', 'all'); await sleep(250);
  await edit(n => { n.stock = { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 }; n.stockAt = Date.now(); n._stockSet = true; }); await sleep(300);
  const hid = await page.evaluate(() => { const x = document.querySelector('.cx-ur-x:not([disabled])[data-id$=":farm"]'); return x && x.dataset.id; });
  await page.click(`.cx-ur-x[data-id="${hid}"]`); await page.selectOption('#cx-ub', 'sawmill'); await sleep(250);
  check('a chosen one that a filter hides does not count on the button', /\(0\)/.test(await txt('[data-act="cx-up-go"]')) && await page.locator('[data-act="cx-up-go"][disabled]').count() === 1, await txt('[data-act="cx-up-go"]'));
  await page.click('.cx-usort [data-f="x"]'); await sleep(250); await page.click(`.cx-ur-x[data-id="${hid}"]`); await sleep(200);
  /* kept in this browser, but not the city or the building */
  await chip('st', 'ok'); await chip('col', 3); await page.selectOption('#cx-uc', 'c1'); await sleep(250);
  const kept = await page.evaluate(() => { const S = window.__game.S; S.cxUpF = null; const F = window.EDICTUM_PROBE.CXV().cxUpFilt(); window.__game.render(); return { st: F.st, col: F.col.join(), c: F.c, b: F.b }; });
  check('the filters come back on the next visit, without the city', JSON.stringify(kept) === JSON.stringify({ st: 'ok', col: '3', c: 'all', b: 'all' }), JSON.stringify(kept));
  await page.click('.cx-usort [data-f="x"]'); await sleep(200);
  await page.selectOption('#cx-us', 'city'); await sleep(300);
  /* two chosen, ordered together */
  const pick = await page.evaluate(() => [...document.querySelectorAll('.cx-ur-x:not([disabled])')].slice(0, 2).map(x => x.dataset.id));
  for (const id of pick) await page.click(`.cx-ur-x[data-id="${id}"]`);
  await sleep(200);
  check('choosing two names them on the button with their cost', /\(2\)/.test(await txt('[data-act="cx-up-go"]')) && await page.locator('.cx-uroom .cx-cost').count() === 1);
  const before = JSON.stringify((await nat()).cities.map(c => c.b.map(b => [b.k, b.uu ? b.uu.u : 0, (b.uq || []).length])));
  await page.click('[data-act="cx-up-go"]'); await sleep(500);
  const after = JSON.stringify((await nat()).cities.map(c => c.b.map(b => [b.k, b.uu ? b.uu.u : 0, (b.uq || []).length])));
  check('Upgrade or queue the chosen changes the cities’ records', before !== after, pick.join(', '));
  const ordered = await page.evaluate(ids => ids.map(id => { const [c, k] = id.split(':'), b = window.__game.S.nation.cities.find(x => x.id === c).b.find(x => x.k === k); return !!(b.uu && b.uu.d > Date.now() || (b.uq || []).length); }), pick);
  check('each of the two is under way or waiting', ordered.every(Boolean), JSON.stringify(ordered));
  const w0 = await page.evaluate(() => window.EDICTUM_PROBE.BQ().bqWaiting(window.__game.S.nation, Date.now()).length);
  await page.click('[data-act="cx-up-fill"]'); await sleep(600);
  const w1 = await page.evaluate(() => window.EDICTUM_PROBE.BQ().bqWaiting(window.__game.S.nation, Date.now()).length);
  check('Fill the queue orders the cheapest in each city, never past the ledger’s room', w1 >= w0 && w1 <= 5, `${w0} → ${w1}`);
  /* choose all shown, and order them in one go (a player with 40 cities, 30 December 2026) */
  const was = await page.evaluate(() => JSON.stringify({ c: window.__game.S.nation.cities, st: window.__game.S.nation.stock }));
  await edit((n, now) => { for (const c of n.cities) for (const b of c.b) { delete b.uu; delete b.uq; } n.stock = { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 }; n.stockAt = now; n._stockSet = true; }); await sleep(300);
  await chip('st', 'ok'); const ups = (await shown()).filter(r => r.kind === 'up').length, ticks = () => page.locator('.cx-ur-x:checked').count(), goN = async () => +(await txt('[data-act="cx-up-go"]')).match(/\((\d+)\)/)[1];
  await page.click('#cx-up-all'); await sleep(250);
  check('Choose all shown ticks every upgrade shown, and keeps the focus', ups > 5 && await ticks() === ups && await goN() === ups && await page.evaluate(() => document.activeElement?.id === 'cx-up-all'), `${await ticks()} of ${ups}`);
  check('it then says Choose none, which unticks them', /Choose none/.test(await txt('#cx-up-all')) && await page.click('#cx-up-all').then(() => sleep(250)).then(ticks) === 0 && /Choose all shown/.test(await txt('#cx-up-all')));
  await chip('col', 1); const greys = (await shown()).filter(r => r.kind === 'up').length; await page.click('#cx-up-all'); await sleep(250);
  check('with a filter on it ticks only what that leaves', greys > 0 && greys < ups && await ticks() === greys && await page.evaluate(() => Object.keys(window.__game.S.cxUpSel).length) === greys, `${greys} of ${ups}`);
  /* each of them affordable, not all of them together */
  await chip('col', 1); await edit((n, now) => { n.stock = { food: 60, timber: 60, iron: 60, oil: 60, goods: 60 }; n.stockAt = now; n._stockSet = true; }); await page.evaluate(() => { window.__game.S.cxUpSel = {}; window.__game.render(); }); await sleep(250);
  const few = (await shown()).filter(r => r.kind === 'up').length, wait0 = await page.evaluate(() => window.EDICTUM_PROBE.BQ().bqWaiting(window.__game.S.nation, Date.now()).length);
  await page.click('#cx-up-all'); await sleep(250);
  const part = await txt('.cx-up-part'), said = part && part.match(/^(\d+) of the (\d+) chosen can go ahead now; for the others (.+)\.$/);
  check('more chosen than can go: a line says how many can, and why not the others', !!said && +said[2] === few && +said[1] > 0 && +said[1] < few && /queue is full|materials run short/.test(said[3]), `${few} chosen: ${part}`);
  await page.screenshot({ path: path.join(OUT, 'cities-upgrades-choose-all.png') });
  const cost = await page.evaluate(() => document.querySelector('.cx-uroom .cx-cost .u-sr').textContent), st0 = (await nat()).stock;
  await page.evaluate(() => { const S = window.__game.S; let n = S.nation; window.__saves = 0; Object.defineProperty(S, 'nation', { configurable: true, enumerable: true, get: () => n, set: v => { if (v !== n) window.__saves++; n = v; } }); });
  await page.click('[data-act="cx-up-go"]'); await sleep(600);
  const did = await page.evaluate(() => { const S = window.__game.S, n = S.nation, now = Date.now(), saves = window.__saves; Object.defineProperty(S, 'nation', { configurable: true, enumerable: true, writable: true, value: n });
    const on = n.cities.filter(c => c.b.some(b => b.uu && b.uu.d > now && b.uu.s <= now)).length, q = window.EDICTUM_PROBE.BQ().bqWaiting(n, now).length; return { saves, on, q, st: n.stock, toast: document.querySelector('#toast')?.textContent || '' }; });
  check('ordering them starts and queues as many as it said', !!said && did.on + did.q - wait0 === +said[1] && did.q <= 5, `${wait0} waited before; ${JSON.stringify(did)}`);
  check('all in one save', did.saves === 1, did.saves);
  check('and takes the price shown, never more than there is', Object.values(did.st).every(v => v >= 0) && Object.keys(did.st).every(r => { const m = cost.match(new RegExp('(\\d+) ' + r)); return Math.abs(st0[r] - did.st[r] - (m ? +m[1] : 0)) < 3; }), `${cost}: ${JSON.stringify(st0)} → ${JSON.stringify(did.st)}`);
  check('one message says what began, what waits and what could not', /upgrades? ordered: \d+ begins? now/.test(did.toast) && new RegExp(`${few - +(said || [])[1]} could not: `).test(did.toast), did.toast);
  check('nothing is left ticked', await ticks() === 0 && await goN() === 0);
  await page.evaluate(w => { const G = window.__game, n = G.clone(G.S.nation), o = JSON.parse(w); n.cities = o.c; n.stock = o.st; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.render(); }, was); await page.click('.cx-usort [data-f="x"]'); await sleep(300);
  await page.click('.cx-up [data-act="cx-view"][data-v="all"]'); await sleep(300);
  check('← All cities goes back', (await S()).v === 'all');

  /* matters: the councils decide all, after asking */
  await edit((n, now) => { for (const c of n.cities) { c.ne = now - 3600e3; c.en = 1; } });
  await sleep(300);
  check('the matters waiting show on the Needs-you line', /Matters?\s*\d+/.test(await txt('.cx-needs') || ''), await txt('.cx-needs'));
  await page.click('.cx-needs [data-act="cx-mt"]'); await sleep(300);
  check('which opens them', await page.evaluate(() => document.getElementById('cx-inbox')?.open === true));
  await page.click('[data-act="cx-council"]'); await sleep(250);
  check('Let the councils decide all asks first, saying what it does', /costs nothing/.test(await txt('.cx-council') || '') && await page.evaluate(() => document.activeElement?.dataset.act === 'cx-council-yes'));
  await page.click('[data-act="cx-council-no"]'); await sleep(200);
  check('Not now leaves them waiting', await page.locator('[data-act="cx-council"]').count() === 1);
  await page.click('[data-act="cx-council"]'); await sleep(200); await page.click('[data-act="cx-council-yes"]'); await sleep(500);
  const decided = await page.evaluate(() => window.__game.S.nation.cities.reduce((k, c) => k + (c.ch || []).filter(e => e.w === 1 && e.t > Date.now() - 60000).length, 0));
  check('the councils answer them all, written down as theirs', decided >= 1 && await page.locator('#cx-inbox').count() === 0, decided);

  /* matters at a pace: seven cities stretch each city's gap by 7/5 from now */
  const cxp = (await nat()).cxp;
  check('with more than five cities, the save writes down the slower pace', Array.isArray(cxp) && cxp.length === 1 && Math.abs(cxp[0].k - N / 5) < 0.01, JSON.stringify(cxp));

  /* the view, the city and the tab come back after a reload */
  await page.click(`.cx-card[data-id="c1"]`); await sleep(300);
  await page.click('.cx-tabs [data-act="cx-tab"][data-k="def"]'); await sleep(300);
  await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await go('cities');
  const back = await S();
  check('a reload opens the same city on the same tab', back.v === 'city' && back.sel === 'c1' && back.tab === 'def', JSON.stringify(back));

  /* a link from elsewhere to one building lands on its tile. The light is noted as it comes on: a redraw in the next
     moment (the almanac's first reminder, a few seconds after a page is loaded) takes it off again */
  await page.evaluate(() => { const S = window.__game.S; S.cxv = 'all'; window.__game.render(); });
  await go('nation');
  await page.evaluate(id => { const d = document.createElement('div'); d.innerHTML = `<button data-act="go" data-v="cities" data-dl="bld:${id}:farm">Open</button>`; document.querySelector('#main').prepend(d); new MutationObserver(L => { if (L.some(m => m.target.id === `bld-${id}-farm` && m.target.classList.contains('ca-flash'))) window.__lit = true; }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] }); d.querySelector('button').click(); }, cid); await sleep(800);
  check('a link to a building opens its city, on its tile, lit', (await S()).v === 'city' && (await S()).sel === cid && await until(() => page.evaluate(() => window.__lit === true), 3000));

  /* the phone: the switcher, the sheets, nothing sideways */
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(500);
  check('on a phone the list of cities gives way to the switcher', !(await page.locator('.cx-list').isVisible()) && await page.locator('#cx-sw-s').isVisible());
  check('the tiles sit two to a row', await page.evaluate(() => getComputedStyle(document.querySelector('.cx-tiles')).gridTemplateColumns.split(' ').length === 2));
  await page.click(`#bld-${cid}-farm [data-act="cx-bp"]`); await sleep(300);
  check('a building’s panel is a sheet from the bottom', await page.evaluate(() => { const d = document.getElementById('cx-drw'), r = d && d.getBoundingClientRect(); return !!r && Math.abs(r.bottom - innerHeight) < 2 && r.top > 40; }));
  await page.keyboard.press('Escape'); await sleep(200);
  await page.click('#cx-build-b'); await sleep(300);
  const catBar = await page.evaluate(() => { const d = document.querySelector('#cx-drw .cx-drw-b'), c = d && d.querySelector('.cx-cats'); if (!c) return null; d.scrollTop = 900; const r = c.getBoundingClientRect(), b = d.getBoundingClientRect(); return { pos: getComputedStyle(c).position, off: Math.round(r.top - b.top) }; });
  check('on a phone the plans’ filter bar sticks to the top of the sheet', !!catBar && catBar.pos === 'sticky' && Math.abs(catBar.off) <= 2, JSON.stringify(catBar));
  await page.keyboard.press('Escape'); await sleep(200);
  check('without the page scrolling sideways', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.click('.cx-upb'); await sleep(300);
  check('the Upgrades page fits a phone too', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1) && await page.locator('.cx-ur').count() > 0);
  check('and its list shows on a phone, not hidden by an older rule', await page.locator('.cx-upl').isVisible() && await page.locator('.cx-upl .cx-ur').first().isVisible() && await page.locator('.cx-upl [data-act="cx-up"], .cx-upl [data-act="bq-up-add"], .cx-upl [data-act="tier-pick"]').first().isVisible());
  check('on a phone the other filters wait behind More filters', !(await page.locator('#cx-ufs').isVisible()) && await page.locator('#cx-uf-st-ok').isVisible());
  await page.click('#cx-uf-more'); await sleep(250);
  check('which opens them, without the page scrolling sideways', await page.locator('#cx-ub').isVisible() && await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.screenshot({ path: path.join(OUT, 'cities-upgrades-phone-filters.png') });
  await page.click('#cx-uf-more'); await sleep(200);
  await page.screenshot({ path: path.join(OUT, 'cities-redesign-phone.png'), fullPage: true });

  check('no page errors', errors.length === 0, JSON.stringify(errors.slice(0, 3)));
} catch (e) { console.log('FAIL', e.stack || e.message); failed++; await page.screenshot({ path: path.join(OUT, 'cities-redesign-error.png'), fullPage: true }).catch(() => {}); }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
