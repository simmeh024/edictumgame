// The Moon, round two (20 Dec 2026), in a browser: a colony orders buildings through the queue and calls one off, raises
// a building a level, finds a new site in Space › Colony, packs up and moves there (5 minutes and 10 oil a tile), stands
// still on the road, arrives and unpacks its crates; on a phone the map's panel has Tile · Build · Colony tabs, and a
// convoy can turn back. Since 1 January 2027: a building is demolished, on its tile, in Space › Colony and at the outpost.
//   python3 build.py
//   node test/moon-move.mjs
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

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a founded nation with its capital settled, the Lunar Colony complete, plenty in stock and a colony on the Moon */
async function start(viewport) {
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width < 960 }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) errors.push('console: ' + m.text().slice(0, 400)); });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Nomadia');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0 || !!window.__game.S.nation.loc));
  await edit((n, now) => { delete n.onb; n.stock = { food: 9000, timber: 9000, iron: 9000, oil: 9000, goods: 9000 }; n.stockAt = now; n._stockSet = true; n.mc.p = { o: 0, t: now - 1000 }; n.tut = Object.assign({}, n.tut, { g: ((n.tut && n.tut.g) || '') + 's' }); const c = n.cities[0]; c.b = (c.b || []).concat({ k: 'lunar', s: now - 5 * 864e5, d: now - 864e5 }); });
  const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
  await go('space');
  await page.evaluate(() => { const x = document.querySelector('#tut-g .tut-x'); if (x) x.click(); });
  const sub = s => page.evaluate(s => { const b = document.querySelector(`[data-act="sp-sub"][data-s="${s}"]`); if (b) b.click(); }, s);
  await sub('map'); await sleep(300);
  const landed = await page.evaluate(() => {
    const G = window.__game;
    for (let c = 200 * 640 + 160; c < 200 * 640 + 480; c++) { G.S.spSel = { b: 'moon', c }; G.S.spMsg = ''; G.render(); const b = document.querySelector('#sp-panel [data-act="sp-land"]'); if (b) { b.click(); break; } }
    G.S.spSel = null; G.render();
    return !!(G.S.nation.sp && G.S.nation.sp.moon);
  });
  /* points to claim the land around it */
  if (landed) await edit(n => { n.sp.moon.e = 30; });
  return { ctx, page, errors, edit, go, sub, landed };
}
const moon = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation.sp.moon)));
const stock = (p, r) => p.evaluate(r => window.__game.S.nation.stock[r], r);
/* select tiles near the colony until the panel shows what we are after */
const selectWhere = (p, sel, from, span = 12) => p.evaluate(([sel, from, span]) => {
  const G = window.__game;
  for (let dr = -span; dr <= span; dr++)for (let dq = -span; dq <= span; dq++) { const c = from + dr * 640 + dq; G.S.spSel = { b: 'moon', c }; G.S.spMsg = ''; G.render(); if (document.querySelector('#sp-panel ' + sel)) return c; }
  return -1;
}, [sel, from, span]);
const click = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel); if (!b) return false; b.click(); return true; }, sel);
const shown = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); return !!e && !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length); }, sel);

/* ── a laptop: the queue, a level, Space › Colony, the move, the arrival, the crates ── */
{
  const t = await start({ width: 1280, height: 860 }), p = t.page;
  check('laptop: a colony has landed on the Moon', t.landed);
  if (t.landed) {
    const home = (await moon(p)).c;
    await click(p, '#sp-panel [data-act="sp-auto"]');
    check('laptop: the points claim the land around it', !!(await until(async () => (await moon(p)).k.length > 0)));
    /* three orders: two crews take two, the third waits its turn */
    for (let i = 0; i < 3; i++) { const c = await selectWhere(p, '#sp-build [data-act="sp-build"][data-k="sa"]:not([disabled])', home, 3); if (c < 0) break; await click(p, '#sp-build [data-act="sp-build"][data-k="sa"]'); await sleep(250); }
    const b3 = (await moon(p)).b.split(',').filter(Boolean).length;
    check('laptop: three Solar Arrays ordered', b3 === 3, b3);
    await p.evaluate(() => { const G = window.__game; G.S.spSel = null; G.render(); });
    const q = await p.evaluate(() => { const ul = document.querySelector('#sp-panel .sp-jobs'); const li = ul ? [...ul.children] : [], r = li.map(x => x.getBoundingClientRect()); return ul ? { rows: ul.children.length, stacked: r.every((x, i) => !i || x.top >= r[i - 1].bottom - 1), wide: r.every(x => x.width >= ul.getBoundingClientRect().width - 1), wait: /starts in/.test(ul.textContent), off: ul.querySelectorAll('[data-act="sp-cancel"]').length } : null; });
    check('laptop: the panel lists the work under way, the third order waiting with Call off', !!q && q.rows === 3 && q.wait && q.off === 1, q);
    check('laptop: the orders are rows one under another, each the list\'s full width (not squeezed side by side)', !!q && q.stacked && q.wide, q);
    /* below the warehouse's cap, so the refund fits */
    await t.edit((n, now) => { n.stock.iron = 0; n.stockAt = now; n._stockSet = true; });
    const iron0 = await stock(p, 'iron');
    await click(p, '#sp-panel [data-act="sp-cancel"]'); await sleep(300);
    check('laptop: calling it off gives the iron back and drops the order', (await stock(p, 'iron')) > iron0 && (await moon(p)).b.split(',').length === 2, { iron0, iron: await stock(p, 'iron') });
    /* the two that started, finished (the colony landed two days ago, they took ten hours): one is raised to level II */
    await t.edit((n, now) => { const o = n.sp.moon; o.t -= 2 * 864e5; o.b = o.b.split(',').map(e => e.split('.')[0] + '.0.go').join(','); n.stock.iron = 5000; n.stockAt = now; n._stockSet = true; });
    const up = await selectWhere(p, '[data-act="sp-up"]:not([disabled])', home, 3);
    check('laptop: a finished building offers Raise to II', up >= 0);
    await click(p, '#sp-panel [data-act="sp-up"]'); await sleep(300);
    check('laptop: raising it is saved as an upgrade (u)', !!(await moon(p)).u);
    /* Space › Colony: every building with its level, the queue, the site finder */
    await t.sub('col'); await sleep(400);
    const tab = await p.evaluate(() => ({ rows: document.querySelectorAll('.sp-ctbl tbody tr').length, rising: /rising to II/.test(document.querySelector('.sp-col').textContent), sf: document.querySelectorAll('[data-act="sp-sf"]').length, sfOff: [...document.querySelectorAll('[data-act="sp-sf"]')].every(b => b.disabled) }));
    check('laptop: Space › Colony lists the buildings, the level under way and the site finder', tab.rows === 2 && tab.rising && tab.sf === 3, tab);
    await p.screenshot({ path: path.join(OUT, 'moon-move-colony-tab.png'), fullPage: true });
    /* the work done, the finder suggests a site for Helium-3 and the map shows the move */
    await t.edit(n => { const o = n.sp.moon; if (o.u) o.u = o.u.split(',').map(e => e.split('.')[0] + '.0.go').join(','); });
    await t.sub('col'); await sleep(300);
    const oil0 = await stock(p, 'oil');
    /* growth: the ice at the poles, a long way from the maria the colony stands on */
    await click(p, '[data-act="sp-sf"][data-k="grow"]');
    const box = await until(() => shown(p, '#sp-mv [data-act="sp-mv-go"]'), 12000);
    check('laptop: the finder picks a site and the map shows Move the colony here', !!box);
    if (box) {
      await p.screenshot({ path: path.join(OUT, 'moon-move-site.png') });
      const dest = await p.evaluate(() => +document.querySelector('#sp-mv [data-act="sp-mv-go"]').dataset.c), m0 = await moon(p);
      await click(p, '#sp-mv [data-act="sp-mv-go"]'); await sleep(400);
      const m = await moon(p), oil = await stock(p, 'oil');
      check('laptop: the colony is packed up: the new site, no land, the buildings in crates, the trip noted', m.c === dest && m.k === '' && m.b === '' && /^sa(1|2),sa(1|2)$/.test(m.cr || '') && m.mv && m.mv.f === m0.c && m.mv.n === 1, m);
      const d = m.mv.x, mins = Math.round((m.mv.a - m.mv.t) / 60000);
      check('laptop: 5 minutes and 10 oil a tile', mins === 5 * d && Math.abs((oil0 - oil) - 10 * d) < 2, { d, mins, used: oil0 - oil });
      const tr = await p.evaluate(() => ({ s: !!document.querySelector('#sp-panel .sp-mvs'), back: !!document.querySelector('#sp-panel [data-act="sp-mv-back"]'), auto: !!document.querySelector('#sp-panel [data-act="sp-auto"]') }));
      check('laptop: on the road the panel shows the trip and Turn back, and claims wait', tr.s && tr.back && !tr.auto, tr);
      await p.screenshot({ path: path.join(OUT, 'moon-move-road.png') });
      /* arrived: the crates are unpacked onto the land claimed with the points that came back */
      await t.edit((n, now) => { const v = n.sp.moon.mv, dt = v.a - now + 60000; v.t -= dt; v.a -= dt; v.s -= dt; n.sp.moon.pa = Math.min(n.sp.moon.pa, v.t); });
      await p.evaluate(() => { const G = window.__game; G.S.spSel = null; G.render(); });
      await click(p, '#sp-panel [data-act="sp-auto"]'); await sleep(400);
      const un = await shown(p, '#sp-panel [data-act="sp-unpack-all"]');
      check('laptop: arrived, it claims land again and offers to unpack the crates', un && (await moon(p)).k.length > 0);
      await click(p, '#sp-panel [data-act="sp-unpack-all"]'); await sleep(400);
      const m2 = await moon(p);
      check('laptop: the crates are unpacked, 20 minutes each, with their level', !m2.cr && m2.b.split(',').length === 2 && m2.b.split(',').every(e => e.endsWith('.k')) && !!m2.u, m2);
      await click(p, '[data-act="notif"]'); await sleep(400);
      const bell = await p.evaluate(() => document.body.textContent);
      check('laptop: the bell tells of the arrival', /Your colony has arrived on the Moon/.test(bell));
    }
  }
  check('laptop: no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  check('laptop: no page errors', !t.errors.length, t.errors);
  await t.ctx.close();
}

/* ── a phone: the panel's tabs, and a convoy that turns back ── */
{
  const t = await start({ width: 375, height: 812 }), p = t.page;
  check('phone: a colony has landed on the Moon', t.landed);
  if (t.landed) {
    const home = (await moon(p)).c;
    await p.evaluate(h => { const G = window.__game; G.S.spSel = { b: 'moon', c: h }; G.render(); }, home);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('#sp-panel .sp-ptab')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')));
    check('phone: the panel has Tile · Build · Colony, the tile first', tabs.join(' ') === 'Tile* Build Colony', tabs);
    check('phone: only the tile shows', (await shown(p, '#sp-tile')) && !(await shown(p, '#sp-build')) && !(await shown(p, '#sp-panel .sp-stats')));
    await click(p, '#sp-panel [data-act="sp-pt"][data-t="build"]'); await sleep(200);
    check('phone: Build shows what can go up here', (await shown(p, '#sp-build [data-act="sp-build"]')) && !(await shown(p, '#sp-tile')));
    await click(p, '#sp-panel [data-act="sp-pt"][data-t="col"]'); await sleep(200);
    check('phone: Colony shows the colony', (await shown(p, '#sp-panel .sp-stats')) && !(await shown(p, '#sp-build')));
    await p.evaluate(() => document.getElementById('sp-panel').scrollIntoView({ block: 'start' }));await sleep(200);
    await p.screenshot({ path: path.join(OUT, 'moon-move-phone-tabs.png') });
    /* a free tile a dozen or more away: Tile shows the move */
    await click(p, '#sp-panel [data-act="sp-pt"][data-t="tile"]');
    const far = await p.evaluate(h => { const G = window.__game; for (let d = 14; d < 80; d++) { G.S.spSel = { b: 'moon', c: h + d }; G.render(); if (document.querySelector('#sp-mv [data-act="sp-mv-go"]')) return h + d; } return -1; }, home);
    check('phone: a free tile further off offers Move the colony here', far >= 0 && (await shown(p, '#sp-mv [data-act="sp-mv-go"]')));
    if (far >= 0) {
      await click(p, '#sp-mv [data-act="sp-mv-go"]'); await sleep(400);
      const m = await moon(p);
      check('phone: on its way', m.c === far && !!m.mv);
      await sleep(1500);
      await click(p, '#sp-panel [data-act="sp-mv-back"]'); await sleep(400);
      const b = await moon(p);
      check('phone: it turns back home, as long again as the road so far, burning nothing', b.c === home && b.mv.r === 1 && b.mv.a - b.mv.t < 60000 && b.mv.s === m.mv.s, b.mv);
      await t.sub('col'); await sleep(300);
      check('phone: Space › Colony fits the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await p.screenshot({ path: path.join(OUT, 'moon-move-phone-colony.png'), fullPage: true });
    }
    /* VIT-LPG31: a building only a newer build knows is shown as such, on the map and in Space › Colony, and stays */
    const zz = ',zz' + home.toString(36) + '.1.go';
    await t.edit(`(n => { n.sp.moon.b = (n.sp.moon.b || 'sa' + (n.sp.moon.c + 1).toString(36) + '.1.1') + '${zz}'; })`);
    await t.sub('map'); await sleep(300); await p.evaluate(h => { const G = window.__game; G.S.spSel = { b: 'moon', c: h }; G.render(); }, home); await sleep(300);
    await t.sub('col'); await sleep(300);
    check('phone: a building from a newer version shows as one', await p.evaluate(() => /Building from a newer version/.test(document.querySelector('.sp-ctbl')?.textContent || '')));
    const was = await moon(p);
    check('phone: and the colony keeps it at a save', was.b.endsWith(zz), was.b);
    /* a tab on an older build saved the nation without its colony: the server kept it, and its answer brings it back */
    await p.evaluate(sp => { const G = window.__game, n = G.clone(G.S.nation); delete n.sp; G.commit(n); G.render(); window.__gone = !(G.S.nation.sp && G.S.nation.sp.moon); window.dispatchEvent(new CustomEvent('edictum:saved', { detail: { rev: 1, sp: { moon: sp } } })); }, was);
    await sleep(300);
    const back = await p.evaluate(() => window.__gone && window.__game.S.nation.sp && window.__game.S.nation.sp.moon);
    check('phone: a colony the server kept is back, on its tile, with its buildings', !!back && back.t === was.t && back.c === was.c && back.b === was.b, back);
  }
  check('phone: no page errors', !t.errors.length, t.errors);
  await t.ctx.close();
}
/* ── demolishing (1 Jan 2027): it asks first, comes down at once, and gives a share back by its age; on a phone; the outpost's ── */
{
  const t = await start({ width: 1280, height: 860 }), p = t.page, H = 3600e3;
  check('demolish: a colony has landed on the Moon', t.landed);
  if (t.landed) {
    const home = (await moon(p)).c;
    await click(p, '#sp-panel [data-act="sp-auto"]'); await until(async () => (await moon(p)).k.length > 0);
    /* a Solar Array a day old with level II just begun, a Habitat Dome of four days, and room in the stores */
    const mine = await p.evaluate(h => { const G = window.__game, out = []; for (let dr = -4; dr <= 4; dr++)for (let dq = -4; dq <= 4; dq++) { const c = h + dr * 640 + dq; G.S.spSel = { b: 'moon', c }; G.S.spMsg = ''; G.render(); if (document.querySelector('#sp-build [data-act="sp-build"]')) out.push(c); } return out; }, home);
    const [A, D] = mine.filter(c => c !== home);
    await t.edit(`((n, now) => { const o = n.sp.moon, m = h => Math.round((now - h * ${H} - o.t) / 60000).toString(36); o.t -= 9 * 864e5; o.pa = now; o.b = 'sa${A.toString(36)}.' + m(34) + '.go,hd${D.toString(36)}.' + m(106) + '.go'; n.stock = { food: 100, timber: 100, iron: 100, oil: 100, goods: 100 }; n.stockAt = now; n._stockSet = true; })`);
    const pick = c => p.evaluate(c => { const G = window.__game; G.S.spSel = { b: 'moon', c }; G.S.spPt = 'tile'; G.S.spMsg = ''; G.render(); }, c);
    await pick(A);
    check('demolish: a building on its tile has Demolish under it, and no question yet', (await shown(p, '#sp-tile [data-act="sp-dm"]')) && !(await shown(p, '#sp-tile .sp-dm')));
    await click(p, '#sp-tile [data-act="sp-dm"]'); await sleep(200);
    const q = await p.evaluate(() => (document.querySelector('#sp-tile .sp-dm') || {}).textContent || '');
    check('demolish: it says what comes back, a day after it was finished an eighth of the price', /Demolish the Solar Array\?/.test(q) && /You get back 9\d iron|You get back 100 iron/.test(q) && /nothing in 2[34] h/.test(q), q);
    await p.evaluate(() => document.getElementById('sp-tile').scrollIntoView({ block: 'center' })); await sleep(200);
    await p.screenshot({ path: path.join(OUT, 'moon-demolish-tile.png') });
    await click(p, '#sp-tile [data-act="sp-dm-no"]'); await sleep(200);
    check('demolish: Keep leaves it standing', !(await shown(p, '#sp-tile .sp-dm')) && (await moon(p)).b.split(',').length === 2);
    const was = await p.evaluate(() => ({ ...window.__game.S.nation.stock }));
    await click(p, '#sp-tile [data-act="sp-dm"]'); await sleep(150); await click(p, '#sp-tile [data-act="sp-dm-go"]'); await sleep(300);
    const m1 = await moon(p), now1 = await p.evaluate(() => ({ ...window.__game.S.nation.stock }));
    check('demolish: it is gone at once, and the iron is in the stockpile', m1.b.split(',').length === 1 && m1.b.startsWith('hd') && now1.iron - was.iron >= 98 && now1.iron - was.iron <= 102, { b: m1.b, was, now1 });
    check('demolish: the tile is free to build on again', await shown(p, '#sp-build [data-act="sp-build"]'));
    /* Space › Colony: the question under the building's row, wide and on a phone */
    await t.sub('col'); await sleep(300);
    await click(p, '.sp-ctbl [data-act="sp-dm"]'); await sleep(200);
    const row = await p.evaluate(() => { const r = document.querySelector('.sp-ctbl .sp-dmr'); return r ? { txt: r.textContent, wide: r.getBoundingClientRect().width >= document.querySelector('.sp-ctbl').getBoundingClientRect().width - 2 } : null; });
    check('demolish: in Space › Colony the question stands under the row; after two days nothing comes back', !!row && row.wide && /more than 48 hours old/.test(row.txt), row);
    await p.screenshot({ path: path.join(OUT, 'moon-demolish-colony.png'), fullPage: true });
    await p.setViewportSize({ width: 375, height: 812 }); await sleep(300);
    check('demolish: it fits a phone', (await shown(p, '.sp-ctbl .sp-dm [data-act="sp-dm-go"]')) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.evaluate(() => document.querySelector('.sp-ctbl').scrollIntoView({ block: 'center' })); await sleep(200);
    await p.screenshot({ path: path.join(OUT, 'moon-demolish-phone-colony.png') });
    await t.sub('map'); await sleep(300); await pick(D);
    check('demolish: another page of Space keeps the question, another tile does not', await p.evaluate(() => !!document.querySelector('#sp-tile .sp-dm')));
    await click(p, '#sp-tile [data-act="sp-dm-no"]'); await sleep(150); await click(p, '#sp-tile [data-act="sp-dm"]'); await sleep(150);
    await p.evaluate(() => document.getElementById('sp-tile').scrollIntoView({ block: 'start' })); await sleep(200);
    await p.screenshot({ path: path.join(OUT, 'moon-demolish-phone-tile.png') });
    await click(p, '#sp-tile [data-act="sp-dm-go"]'); await sleep(300);
    check('demolish: the last building gone, the colony and its land stay', (await moon(p)).b === '' && (await moon(p)).k === m1.k);
    /* an outpost's one building */
    await p.setViewportSize({ width: 1280, height: 860 });
    await t.edit((n, now) => { const o = n.sp.moon; delete n.sp.moon; n.sp.op = { t: o.t, c: o.c, b: 'rs' + o.c.toString(36) + '.1.go' }; });
    await p.evaluate(() => { const G = window.__game; G.S.spSel = null; G.render(); }); await sleep(300);
    const op = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation.sp.op || null)));
    check('demolish: the outpost shows its smelter with Demolish', !!(await op()) && /^rs/.test((await op()).b) && await shown(p, '.mc-op [data-act="sp-dm"]'), await op());
    await click(p, '.mc-op [data-act="sp-dm"]'); await sleep(200);
    await p.screenshot({ path: path.join(OUT, 'moon-demolish-outpost.png') });
    await click(p, '.mc-op [data-act="sp-dm-go"]'); await sleep(300);
    check('demolish: and may choose again', (await op()).b === '' && await shown(p, '.mc-op [data-act="sp-op-build"]'));
  }
  check('demolish: no page errors', !t.errors.length, t.errors);
  await t.ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
