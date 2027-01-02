// The Shop's pages (22 Dec 2026, docs/shop.md › The page), in a browser: the front with a picture card for every pack on
// sale, the places it can be filtered by, every pack's own page with a picture and a line for each piece, the basket, the
// Club and Mine; on a phone the pack's page fills the screen. Then the pieces for the newer parts of the game, where they
// show: the nameplate in the chat (readable in light and dark), the dome beside a colony on the Moon, the card back, the
// markers drawn again.
//   python3 build.py
//   node test/shop-pages.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators); the Shop's server answers are stood in for
// through the test probe. Screenshots go to test/out/ (shop-pages-*.png).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'functions', 'shop-catalogue.json'), 'utf8')).products;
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
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }
/* 22 December 2026, 14:00 UTC: the Founder's Package at half price, the Winter Pack in its last days */
const NOW = Date.UTC(2026, 11, 22, 14);
/* on sale that day; the Black Friday Pack is over and the Valentine's not yet */
const SOLD = ['founder', 'winterpack', 'sparpack', 'beastpack', 'sailpack', 'afripack', 'mayapack', 'idpack', 'orpack', 'tulippack', 'cartopack', 'cbpack', 'embpack'];

async function start(viewport, theme) {
  const phone = viewport.width < 700, ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone }), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Eternia');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(500);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  await page.evaluate(sold => {
    const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n);
    const H = window.H = window.EDICTUM_PROBE.wp.shop();
    G.S.mode = 'world'; G.S.google = 1;
    H.cfg = { on: true, env: 'live', now: Date.now(), prices: Object.fromEntries([...sold, 'giftvip', 'vip', 'vipyear'].map(p => [p, 'pri_' + p])) }; H.doc = {}; H.statusAt = Date.now() + 1e9;
    location.hash = '#shop';
  }, SOLD);
  await page.waitForSelector('.shp .shop-cd');
  await until(() => page.evaluate(() => { const i = [...document.querySelectorAll('.shp .shp-bg')]; return i.length > 5 && i.every(x => x.complete && x.naturalWidth > 0); }));
  const set = o => page.evaluate(o => { Object.assign(window.H, o); window.__game.render(); }, o);
  return { ctx, page, errors, set, phone };
}
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/* what has the focus in the pack's window: a piece or place by its id, any other button by what it does; '' when nothing in it has */
const inDr = p => p.evaluate(() => { const a = document.activeElement; return a && a.closest('.shop-dr') ? a.dataset.id || a.dataset.act || a.id : ''; });
/* what lies right under the heart and the close (or back) button while the pack's details scroll from top to bottom: only the bar they stand in */
const underTop = p => p.evaluate(() => {
  const d = document.querySelector('.shop-dr'), sc = [d.querySelector('.shp-bd'), d.querySelector('.shp-sc')].find(e => getComputedStyle(e).display !== 'contents' && getComputedStyle(e).overflowY === 'auto'), seen = new Set(), max = sc.scrollHeight - sc.clientHeight, was = sc.scrollTop;
  const clear = e => { const c = getComputedStyle(e); return e.matches('.shop-dr-top') && c.position === 'absolute' && c.backgroundColor === 'rgba(0, 0, 0, 0)'; };
  for (let y = 0; y < max + 24; y += 24) { sc.scrollTop = y;
    for (const b of d.querySelectorAll('.shop-dr-top>button')) { const r = b.getBoundingClientRect(); if (r.width) for (const x of [.1, .5, .9]) for (const z of [.1, .5, .9]) { const e = document.elementsFromPoint(r.left + r.width * x, r.top + r.height * z).find(e => !e.closest('.shop-dr-top button') && !clear(e)); seen.add(e.id === 'shp-h' || e.matches('.shop-dr-top') ? 'bar' : e.tagName + '.' + (e.getAttribute('class') || '')); } } }
  sc.scrollTop = was; return { max, seen: [...seen] };
});
const act = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel); if (!b) throw new Error('no ' + sel); b.click(); }, sel);

for (const [tag, vp, theme] of [['desktop', { width: 1280, height: 860 }, 'dark'], ['phone', { width: 390, height: 844 }, 'light']]) {
  const t = await start(vp, theme), p = t.page;

  /* ── the front ── */
  const front = await p.evaluate(() => ({ cards: [...document.querySelectorAll('.shp .shop-cd')].map(c => c.dataset.p), tabs: [...document.querySelectorAll('.shp-tabs [role="tab"]')].map(b => b.textContent + (b.getAttribute('aria-selected') === 'true' ? '*' : '')),
    pics: [...document.querySelectorAll('.shop-cd:not(.gift)')].filter(c => { const i = c.querySelector('.shp-bg'); return i && i.naturalWidth > 0 && c.querySelectorAll('.shp-a').length === 3 && [...c.querySelectorAll('.shp-a')].every(a => a.children.length); }).length,
    tag: document.querySelector('.shop-cd[data-p="founder"] .shp-tag')?.textContent, price: document.querySelector('#shop-founder-tag')?.textContent, end: document.querySelector('.shop-cd[data-p="winterpack"] .shp-tag')?.textContent,
    offer: document.querySelector('.shp-strip.offer')?.textContent, buys: document.querySelectorAll('[data-act="shop-buy"]').length, add: [...document.querySelectorAll('.shp-add')].every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44),
    cols: getComputedStyle(document.querySelector('.shop-grid')).gridTemplateColumns.split(' ').length, club: [...document.querySelectorAll('.shp-strip.club')].filter(e => e.getClientRects().length).length }));
  check(`${tag}: a picture card for every pack on sale, the gift last`, JSON.stringify(front.cards) === JSON.stringify([...SOLD, 'giftvip']) && front.pics === SOLD.length, front);
  check(`${tag}: three tabs, the packs first`, front.tabs.join() === 'Packs*,Club,Mine', front.tabs);
  check(`${tag}: the sale and the Winter Pack’s last days on their cards, and one offer over them`, front.tag === 'Half price' && /€9\.99.*€5/.test(front.price) && front.end === '8 days left' && /Founder’s Package, half price until 26 December/.test(front.offer), front);
  check(`${tag}: ${t.phone ? 'two' : 'four'} to a row, the plus large enough to press, the Club once, and no way to pay from a card`, front.cols === (t.phone ? 2 : 4) && front.add && front.club === 1 && front.buys === 0, front);
  check(`${tag}: nothing wider than the screen`, await wide(p) <= 0, await wide(p));
  await p.screenshot({ path: path.join(OUT, `shop-pages-${tag}-front.png`), fullPage: !t.phone });

  /* ── by what a pack changes ── */
  await act(p, '[data-act="shop-pl"][data-v="moon"]'); await until(() => p.evaluate(() => document.activeElement?.dataset.v === 'moon'));
  const moon = await p.evaluate(() => ({ h: document.querySelector('.shp-h h2').textContent, n: document.querySelectorAll('.shop-cd').length, ids: [...document.querySelectorAll('.shop-cd-open[data-id]')].map(b => b.dataset.id), on: document.querySelector('.shp-chip[aria-pressed="true"]').dataset.v, focus: document.activeElement?.dataset.v,
    seen: (b => { const c = document.querySelector('.shp-chips').getBoundingClientRect(), r = b.getBoundingClientRect(); return r.left >= c.left - 1 && r.right <= c.right + 1; })(document.querySelector('.shp-chip[aria-pressed="true"]')) }));
  check(`${tag}: “Moon” leaves every pack with its dome, the chosen place in sight and in focus`, moon.n === SOLD.length && moon.ids.every(i => /^mo-/.test(i)) && moon.on === 'moon' && moon.focus === 'moon' && moon.seen, moon);
  await act(p, '.shop-cd-open[data-p="tulippack"]'); await p.waitForSelector('.shop-dr .shop-tulippack'); await until(() => p.evaluate(() => document.querySelector('.shop-dr').contains(document.activeElement) && !document.querySelector('.shop-dr').getAnimations().some(a => a.playState === 'running')));
  const piece = await p.evaluate(() => ({ cur: document.querySelector('.shop-dr .shp-tile[aria-pressed="true"]')?.dataset.id, cap: document.querySelector('.shp-cap')?.textContent, buy: document.querySelectorAll('.shop-dr [data-act="shop-buy"][data-p="tulippack"]').length, focus: document.querySelector('.shop-dr').contains(document.activeElement),
    r: (r => [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom].map(Math.round))(document.querySelector('.shop-dr').getBoundingClientRect()) }));
  check(`${tag}: the pack opens on that piece, with one way to buy it`, piece.cur === 'mo-windmill' && /The Windmill/.test(piece.cap) && piece.buy === 1 && piece.focus, piece);
  if (t.phone) check('phone: a pack’s page fills the screen', piece.r.every(v => v === 0), piece.r);
  await p.screenshot({ path: path.join(OUT, `shop-pages-${tag}-pack.png`) });
  await act(p, '.shop-dr .shp-tile[data-id="sh-gable"]'); await until(() => p.evaluate(() => document.activeElement?.dataset.id === 'sh-gable'));
  check(`${tag}: another piece takes its place in the picture, the focus staying on it`, await p.evaluate(() => /Stepped Gable/.test(document.querySelector('.shp-cap').textContent) && !!document.querySelector('.shp-pv .shp-a[data-k="shield"] svg') && document.activeElement?.dataset.id === 'sh-gable'), await inDr(p));
  /* with the keyboard: every press draws the page again, and the focus stays on the button pressed, not only the first time */
  const kept = [];
  for (const sel of ['.shp-tile[data-id="mo-windmill"]', '.shp-tile[data-id="sh-gable"]', '.shp-chip[aria-pressed="false"]', '.shop-heart', '.shop-heart']) {
    await p.focus('.shop-dr ' + sel); await p.evaluate(() => { window.__was = document.activeElement; }); await p.keyboard.press('Enter');
    const want = await p.evaluate(() => window.__was.dataset.id || window.__was.dataset.act);
    await until(async () => await inDr(p) === want, 2000); kept.push([want, await inDr(p)]);
  }
  check(`${tag}: every press after it keeps the focus in the pack’s window too`, kept.every(([a, b]) => a === b), kept);
  /* a redraw nobody asked for (the clock, a save from the region) while the reader has moved to a piece */
  await p.keyboard.press('Escape'); await until(() => p.evaluate(() => !document.querySelector('.shop-dr')));
  await act(p, '.shop-cd-open[data-p="tulippack"]'); await p.waitForSelector('.shop-dr .shop-tulippack'); await until(() => p.evaluate(() => !document.querySelector('.shop-dr.in')));
  await p.focus('.shop-dr .shp-tile[data-id="sh-gable"]'); await p.evaluate(() => { window.__dr = document.querySelector('.shop-dr'); window.__game.render(); }); await sleep(100);
  const redrawn = await p.evaluate(() => ({ same: window.__dr === document.querySelector('.shop-dr') })); redrawn.at = await inDr(p);
  check(`${tag}: and a redraw while the pack is open leaves its window and the focus alone`, redrawn.same && redrawn.at === 'sh-gable', redrawn);
  if (t.phone) check('phone: the picture stays in sight while the pieces below it are chosen', await p.evaluate(async () => { const s = document.querySelector('.shp-sc'); s.scrollTop = 400; await new Promise(r => setTimeout(r, 100)); const l = document.querySelector('.shp-l').getBoundingClientRect(); return s.scrollTop > 100 && l.top >= s.getBoundingClientRect().top - 1; }));

  /* ── every pack's page: a picture and a line for each piece ── */
  const all = [];
  for (const id of SOLD) {
    await t.set({ dr: id, pc: '' });
    all.push(await p.evaluate(id => { const d = document.querySelector('.shop-dr'), tiles = [...d.querySelectorAll('.shp-tile')], bad = tiles.filter(x => { const a = x.querySelector('.shp-a'); return !a || !a.children.length || /undefined|NaN/.test(a.innerHTML); }).map(x => x.dataset.id);
      const small = tiles.filter(x => { const r = x.querySelector('.shp-a').firstElementChild?.getBoundingClientRect(), b = x.getBoundingClientRect(); return !r || r.width < 14 || r.height < 6 || r.right > b.right + 3 || r.left < b.left - 3; }).map(x => x.dataset.id);
      return { id, n: tiles.length, names: new Set(tiles.map(x => x.title)).size, words: [...d.querySelectorAll('.shp-words li')].filter(l => /: .{8,}\.$/.test(l.textContent)).length, bad, small, cut: d.scrollWidth - d.clientWidth }; }, id));
  }
  /* the Founder's page shows its own sixteen and names the Card Pack that comes with it */
  const want = id => CAT[id].grants.length - (id === 'founder' ? CAT.idpack.grants.length : 0);
  check(`${tag}: on every pack’s page each piece has its picture, its name and its line`, all.every(x => x.n === want(x.id) && x.names === x.n && x.words === x.n && !x.bad.length), all.filter(x => x.n !== want(x.id) || x.names !== x.n || x.words !== x.n || x.bad.length));
  check(`${tag}: and every picture fits its tile`, all.every(x => !x.small.length && x.cut <= 0), all.filter(x => x.small.length || x.cut > 0));
  /* the heart and the close button never float over what scrolls, whether the pack's name takes one line or two; nor over a notice */
  const over = {};
  for (const id of ['tulippack', 'idpack']) { await t.set({ dr: id, pc: '', words: true }); over[id] = await underTop(p); }
  check(`${tag}: what scrolls on a pack’s page passes under a bar, never under the heart and the close button`, Object.values(over).every(o => o.max > 300 && o.seen.join() === 'bar'), over);
  await t.set({ dr: 'tulippack', words: false, err: 'The payment window did not open.' });
  const note = await p.evaluate(() => { const d = document.querySelector('.shop-dr'), a = d.querySelector('.shop-err').getBoundingClientRect(); return { top: a.top, h: d.querySelector('#shp-h').getBoundingClientRect().bottom, btn: Math.max(...[...d.querySelectorAll('.shop-dr-top>button')].map(b => b.getBoundingClientRect().bottom)) }; });
  check(`${tag}: a notice stands below the pack’s name and the buttons`, note.top >= note.h && note.top >= note.btn, note);
  await p.screenshot({ path: path.join(OUT, `shop-pages-${tag}-notice.png`) }); await t.set({ err: '' });
  await p.keyboard.press('Escape'); await sleep(150);
  check(`${tag}: Escape closes it`, await p.evaluate(() => !document.querySelector('.shop-dr')));

  /* ── the basket ── */
  await t.set({ dr: '', at: 'all', bag: [] });
  await act(p, '.shop-cd [data-act="shop-bag"][data-p="sailpack"]'); await act(p, '.shop-cd [data-act="shop-bag"][data-p="tulippack"]'); await sleep(150);
  const bar = await p.evaluate(() => ({ bar: document.querySelector('.shop-bagbar')?.textContent, badge: document.querySelector('.shp-bagb b')?.textContent }));
  check(`${tag}: two packs in the basket, said at the foot and on the basket itself`, /2 packs in your basket.*15% off both packs/.test(bar.bar) && /€4\.23/.test(bar.bar) && bar.badge === '2', bar);
  await act(p, '.shop-bagbar [data-act="shop-open"]'); await p.waitForSelector('.shop-dr .shop-bag'); await sleep(250);
  const bag = await p.evaluate(() => ({ rows: document.querySelectorAll('.shop-bag-r').length, here: document.querySelector('.shop-tiers [aria-current]')?.textContent, pay: [...document.querySelectorAll('[data-act="shop-buy"][data-p="bag"]')].map(b => b.textContent.trim()), t: document.querySelector('.shp-pay').textContent }));
  check(`${tag}: the basket: its lines, the step reached, what it saves, and one button that pays`, bag.rows === 2 && /15% off/.test(bag.here) && bag.pay.join() === 'Pay €4.23' && /You save €0\.75/.test(bag.t), bag);
  await p.screenshot({ path: path.join(OUT, `shop-pages-${tag}-basket.png`) });

  /* ── the Club, and what the player has ── */
  await t.set({ dr: '', bag: [], tab: 'club' });
  /* its first part is a lazy page of its own (game/lazy/ppclub.js; test/par-pari-club-e2e.mjs looks at it closely) */
  await until(() => p.evaluate(() => !!document.querySelector('.crm-page')));
  const club = await p.evaluate(() => ({ t: document.querySelector('.shp-club').textContent, buy: document.querySelector('[data-act="shop-buy"]')?.textContent.trim(), plans: document.querySelectorAll('[data-act="shop-plan"]').length }));
  check(`${tag}: the Club: ten edicts, five presets, a piece a month, and the plans sold`, /10edicts can wait/.test(club.t) && /5design presets: save whole looks/.test(club.t) && !/works in the construction queue/.test(club.t) && club.buy === 'Join the Club' && /€4\.99 today, then every month until you cancel/.test(club.t) && club.plans === 2, club);
  await act(p, '[data-act="shop-plan"][data-v="year"]'); await sleep(150);
  check(`${tag}: and its button follows the plan`, /€49\.99 today, then every year/.test(await p.evaluate(() => document.querySelector('[data-act="shop-buy"][data-p="vipyear"]')?.parentNode.textContent)));
  await t.set({ tab: 'mine', doc: { owns: { orpack: NOW - 9e8 } } }); await p.evaluate(() => { window.H.wish = new Set(['winterpack']); window.EDICTUM_PROBE.wp.enumShop(); window.__game.render(); });
  const mine = await p.evaluate(() => [...document.querySelectorAll('.shp-row')].map(r => r.textContent.replace(/\s+/g, ' ')));
  check(`${tag}: Mine: the pack owned, with Wear it all, and the one saved for later with its price`, mine.length === 2 && /Old Republic Pack.*Wear it all/.test(mine[0]) && /Winter Pack.*€1\.99/.test(mine[1]), mine);

  /* ── the pieces for the newer parts, where they show ── */
  if (!t.phone) {
    const line = await p.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); window.H.doc = { owns: { beastpack: 1 } }; window.EDICTUM_PROBE.wp.enumShop(); n.cz = Object.assign({}, n.cz, { np: 'np-scales', mo: 'mo-dragon' }); G.commit(n); G.render();
      return { kept: G.S.nation.cz.np + ' ' + G.S.nation.cz.mo, line: window.EDICTUM_PROBE.pk.line({ i: 'x', a: 'me', n: 'Eternia', b: 'Good morning', t: Date.now() }, new Map([['me', { n: G.S.nation, me: true }]])) }; });
    check('desktop: the nameplate behind the name in the chat', line.kept === 'np-scales mo-dragon' && /class="(linkish )?rgc-nm npl np-scales/.test(line.line), { kept: line.kept, line: line.line.slice(0, 400) });
    /* the Saga, the Retro, the Medieval, the Floating World, the State Banquet, the Stained Glass and the Once Upon a Nation Pack's are lazy pages of their own (game/lazy/sagaart.js, retroart.js, medart.js, fwart.js, sqart.js, vtart.js, ouart.js; test/saga-pack.mjs, retro-pack.mjs, medieval-pack.mjs, floating-world.mjs, state-banquet.mjs, stained-glass.mjs); the Signature Set's in sigart.js (signature-set.mjs) */
    const { sagapack, retropack, medpack, floatpack, banqpack, glasspack, talepack, signpack, ...PACKS } = CAT;
    const pk = await p.evaluate(cat => { const K = window.EDICTUM_PROBE.pk, m = K.art(), bad = s => !s || /undefined|NaN/.test(s), out = {};
      const of = k => [...new Set(Object.values(cat).flatMap(P => (P.grants || []).filter(id => id.startsWith(k))))];
      out.domes = of('mo-').filter(id => bad(m.dome(id))); out.n = of('mo-').length; out.scenes = Object.keys(cat).filter(p => (cat[p].grants || []).some(id => id.startsWith('mo-')) && bad(m.scene(p))); return out; }, PACKS);
    check('desktop: a dome and a scene for all fifteen packs', pk.n === 15 && !pk.domes.length && !pk.scenes.length, pk);
    /* the same page beside the map */
    await p.evaluate(() => { location.hash = '#map'; }); await p.waitForFunction(() => window.__game.S.view === 'map'); await t.set({ dr: 'cartopack', pc: '', words: true }); await p.waitForSelector('.shop-dr.mlk-dr .shp-tile');
    const beside = await underTop(p); check('desktop: beside the map too, the heart and the close button stand in a bar of their own', beside.max > 300 && beside.seen.join() === 'bar', beside);
    await p.screenshot({ path: path.join(OUT, 'shop-pages-desktop-map.png') }); await t.set({ dr: '', words: false });
  }
  /* worn and taken off in Customise: the nameplate with what stands beside the nation's name, the landmark with the land */
  await p.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); window.H.dr = ''; window.H.doc = { owns: { beastpack: 1 } }; window.EDICTUM_PROBE.wp.enumShop(); n.cz = Object.assign({}, n.cz); delete n.cz.np; delete n.cz.mo; G.commit(n); location.hash = '#customise'; });
  await p.waitForFunction(() => window.__game.S.view === 'customise' && document.querySelector('[data-act="cz-sec"][data-v="t"]'));
  const cus = {};
  for (const [sec, k, id] of [['t', 'np', 'np-scales'], ['g', 'mo', 'mo-dragon']]) {
    await act(p, `[data-act="cz-sec"][data-v="${sec}"]`); await until(() => p.evaluate(k => !!document.getElementById('cz-kr-' + k), k)); await act(p, '#cz-kr-' + k); const at = `#cz-pk #cz-${k}-${id}`, there = await until(() => p.evaluate(q => !!document.querySelector(q)?.offsetParent, at));
    if (there) { await p.evaluate(q => document.querySelector(q).scrollIntoView({ block: 'center' }), at); await sleep(150); await p.screenshot({ path: path.join(OUT, `shop-pages-${tag}-customise-${k}.png`) }); await act(p, at); await sleep(200); }
    cus[k] = { there: !!there, of: await p.evaluate(() => +/of (\d+) held/.exec(document.querySelector('.cz-pk-hd .hint').textContent)[1]), worn: await p.evaluate(k => (window.__game.S.nation.cz || {})[k] || '', k) };
    await act(p, '[data-act="cz-pk-x"]');
  }
  check(`${tag}: Customise has a row of nameplates and one of landmarks, and wears the one chosen`, cus.np.there && cus.mo.there && cus.np.worn === 'np-scales' && cus.mo.worn === 'mo-dragon' && cus.np.of >= 16 && cus.mo.of >= 16, cus);
  /* every nameplate is readable: its ink against what is behind it, measured on the picture */
  await p.evaluate(ids => { const d = document.createElement('div'); d.id = 'np-t'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;padding:10px;background:var(--sheet);font-size:14px;line-height:2.4'; d.innerHTML = ids.map(id => `<div><span class="rgc-lw"><span class="rgc-nm npl ${id}" data-i="${id}">Eternia Eternia</span></span></div>`).join(''); document.body.append(d); }, [...new Set(Object.values(CAT).flatMap(P => (P.grants || []).filter(id => id.startsWith('np-'))))]);
  await p.locator('#np-t').screenshot({ path: path.join(OUT, `shop-pages-${tag}-nameplates.png`) });
  const inks = await p.evaluate(() => { const o = [...document.querySelectorAll('#np-t .npl')].map(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e), rg = document.createRange(); rg.selectNodeContents(e); const q = rg.getBoundingClientRect(); return { id: e.dataset.i, ink: c.color, x: q.left, y: r.top + r.height / 2 - 5, w: q.width, h: 10 }; }); document.querySelectorAll('#np-t .npl').forEach(e => { e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('text-shadow', 'none', 'important'); }); return o; });
  const png = (await p.screenshot()).toString('base64');
  const cr = await p.evaluate(async ([png, inks]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const k = i.width / innerWidth;
    const L = ([r, G, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(G) + .0722 * f(b); };
    return inks.map(x => { const d = g.getImageData(Math.round(x.x * k), Math.round(x.y * k), Math.round(x.w * k), Math.round(x.h * k)).data, ink = L(x.ink.match(/[\d.]+/g).slice(0, 3).map(Number)), v = []; for (let j = 0; j < d.length; j += 4) { const b = L([d[j], d[j + 1], d[j + 2]]); v.push((Math.max(ink, b) + .05) / (Math.min(ink, b) + .05)); } v.sort((a, b) => a - b); return { id: x.id, mid: +v[v.length >> 1].toFixed(2), low: +v[Math.floor(v.length * .1)].toFixed(2) }; }); }, [png, inks]);
  check(`${tag}: every nameplate reads in ${theme}: 4.5 to 1 over the plate, 3 to 1 over its busiest tenth`, cr.length === 23 && cr.every(x => x.mid >= 4.5 && x.low >= 3), cr.filter(x => x.mid < 4.5 || x.low < 3));
  check(`${tag}: no errors on the page`, !t.errors.length, t.errors.slice(0, 5));
  await t.ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} FAILED` : 'all ok');
process.exit(failed ? 1 : 0);
