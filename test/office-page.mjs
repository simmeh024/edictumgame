// The Office (game/edictum.html, "The Office"): on a new nation's Overview, under the script, the office still to come;
// after the tenth decision the crimson edict on the desk, its five rooms; the answer, and the room it builds, with the
// nation's own flags and arms and its leader from the portrait; the picture's window; the room full screen by day, dusk
// and night; and the room as a visitor sees it. On a desktop (light) and a phone (dark). Screenshots go to test/out/.
//   python3 build.py
//   node test/office-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
if (!fs.existsSync(path.join(PUB, 'office', 'oval.webp'))) throw new Error('the build has no /office/: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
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

async function run(theme, viewport, tag) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [], missing = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && /\/office\//.test(r.url())) missing.push(r.url()); });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Selenia');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.OFC);
  const go = async (v, sel) => { await page.evaluate(v => { const S = window.__game.S; S.result = null; S.openIssue = null; S.notifOpen = false; S.view = v; location.hash = '#' + v; window.__game.render(); }, v); return until(() => page.$(sel)); };
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  const loaded = sel => until(() => page.evaluate(sel => { const im = [...document.querySelectorAll(sel + ' img')]; return im.length > 0 && im.every(i => i.complete && i.naturalWidth > 0); }, sel), 10000);

  /* before the edict: the office still to come */
  check(`${tag}: the Overview shows the office still to come, under the script`, !!await go('nation', '#ofc-card.ofc-card-w'));
  check(`${tag}: it counts the decisions to go`, await page.evaluate(() => /to go|On your desk|Soon/.test(document.querySelector('#ofc-card .ofc-lock').textContent) && /tenth decision|desk/.test(document.querySelector('#ofc-card .ofc-cap').textContent)));
  check(`${tag}: it comes after the script`, await page.evaluate(() => { const s = document.querySelector('#scr-card'), o = document.querySelector('#ofc-card'); return !s || !!(s.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_FOLLOWING); }));

  /* ten decisions made: the edict is on the desk */
  await page.evaluate(() => { const S = window.__game.S, n = S.nation, now = Date.now();
    n.answered = (n.answered || []).concat(Array.from({ length: 10 }, (_, i) => ({ id: 'ofc-test-' + i, o: 0, t: now - (10 - i) * 60000 })));
    if (n.dec != null) n.dec = Math.max(n.dec, 10); n.inbox = []; window.__game.render(); });
  check(`${tag}: after the tenth decision the card says it is on the desk`, !!await until(() => page.evaluate(() => /On your desk/.test((document.querySelector('#ofc-card .ofc-lock') || {}).textContent || ''))));
  await page.click('#ofc-card [data-ofc="edict"]');
  check(`${tag}: the edict opens, in royal crimson`, !!await until(() => page.$('.paper.edict .edict-ofc')));
  const ed = await page.evaluate(() => { const p = document.querySelector('.paper.edict'); return { h: p.querySelector('.h1').textContent, q: p.querySelector('.issue-q').textContent, o: [...p.querySelectorAll('.opt p')].map(x => x.textContent), top: getComputedStyle(p).borderTopColor, w: getComputedStyle(p).borderTopWidth }; });
  check(`${tag}: “The … Needs an Office”, its question filled in`, /Needs an Office$/.test(ed.h) && !/\{/.test(ed.h + ed.q + ed.o.join('')) && /Palace Steward/.test(ed.q), ed);
  check(`${tag}: five answers, one for each room`, ed.o.length === 5 && ed.o.every(t => t.length > 40), ed.o);
  check(`${tag}: a crimson rule across the top of the paper`, ed.w === '6px' && (ed.top === 'rgb(155, 27, 48)' || ed.top === 'rgb(224, 96, 122)'), ed);
  check(`${tag}: no sideways scrolling on the edict`, !await wide());
  await page.screenshot({ path: path.join(OUT, `office-edict-${tag}.png`), fullPage: true });

  /* the answer builds the second room of the five */
  const R = await page.evaluate(() => window.EDICTUM_PROBE.OFC().ofcRange(window.__game.S.nation));
  for (let k = 0; k < 3; k++) {
    const b = await page.$('.opts [data-act="answer"][data-o="1"]'); if (!b) break;
    await b.click(); if (await until(() => page.evaluate(() => !!window.__game.S.nation.ofc), 2000)) break;
  }
  const ofc = await page.evaluate(() => window.__game.S.nation.ofc);
  check(`${tag}: the answer keeps the room: the second of the five`, !!ofc && ofc.r === R[1] && ofc.t > 0, { ofc, R });
  const name = await page.evaluate(r => window.EDICTUM_PROBE.OFC().OFC_ROOMS[r][0], ofc && ofc.r);

  /* the room on the Overview */
  check(`${tag}: the Overview shows the room`, !!await go('nation', '#ofc-card:not(.ofc-card-w) .ofc-pic'));
  check(`${tag}: named on the picture`, await page.evaluate(n => document.querySelector('#ofc-card .ofc-tag').textContent === n, name));
  check(`${tag}: the leader drawn from the portrait`, !!await until(() => page.evaluate(() => { const L = window.EDICTUM_PROBE.OFC().OFC_LD, im = document.querySelector('#ofc-card img.ofc-ov'); return !!L.core && Object.keys(L.ink).length > 0 && im && /^blob:/.test(im.src); }), 10000));
  check(`${tag}: every layer of the picture loaded`, !!await loaded('#ofc-card .ofc-pic'));
  check(`${tag}: a button into the room`, await page.evaluate(() => /^Go to your /.test(document.querySelector('#ofc-card [data-ofc="open"]').textContent)));
  await page.evaluate(() => document.querySelector('#ofc-card').scrollIntoView({ block: 'center' }));
  await sleep(400);
  await (await page.$('article.overview')).screenshot({ path: path.join(OUT, `office-card-${tag}.png`) });

  /* the picture's window */
  await page.click('#ofc-card .ofc-pic-b');
  check(`${tag}: the picture opens a window about the room`, !!await until(() => page.evaluate(n => { const d = document.querySelector('#ofc-dlg'); return d && d.open && d.querySelector('h2').textContent === n && /Who sits here/.test(d.textContent) && /Since/.test(d.textContent); }, name)));
  await page.screenshot({ path: path.join(OUT, `office-info-${tag}.png`) });
  await page.click('#ofc-dlg [data-ofc="open"]');

  /* the room full screen */
  check(`${tag}: the room opens full screen`, !!await until(() => page.evaluate(() => { const e = document.querySelector('#ofc-st'); return e && !e.hidden && !!e.querySelector('.ofc-big') && !document.querySelector('#ofc-dlg'); })));
  for (const t of ['day', 'dusk', 'night']) {
    await page.click(`#ofc-st [data-ofc="t"][data-v="${t}"]`);
    check(`${tag}: ${t}`, !!await until(() => page.evaluate(t => document.querySelector('#ofc-st .ofc-big').dataset.t === t && document.querySelector(`#ofc-st [data-v="${t}"]`).getAttribute('aria-pressed') === 'true', t)) && !!await loaded('#ofc-st .ofc-big'));
    await sleep(300);
    await page.screenshot({ path: path.join(OUT, `office-room-${t}-${tag}.png`) });
  }
  check(`${tag}: no sideways scrolling in the room`, !await wide());

  /* Redecorate: the room taken apart, a set tried on and taken off, a carpet, the walls, a piece moved, saved */
  await page.click('#ofc-st .ofc-side [data-ofc="deco"]');
  check(`${tag}: Redecorate opens on the room in pieces`, !!await until(() => page.evaluate(() => { const O = window.EDICTUM_PROBE.OFE().OFE; return O.on && !!document.querySelector('#ofe-pic svg.ofe-sv .ofc-pc') && document.querySelectorAll('.ofe-tabs [data-ofe="tab"]').length === 8; }), 10000));
  await sleep(900);
  await page.screenshot({ path: path.join(OUT, `office-deco-${tag}.png`) });
  await page.click('.ofe-body [data-ofe="set"][data-v="tea"]');
  check(`${tag}: a set not yet earned is tried on, and says so`, !!await until(() => page.evaluate(() => /Trying on \d+ pieces from Tea Pavilion/.test((document.querySelector('.ofe-try') || {}).textContent || '') && !!document.querySelector('#ofe-pic image[href*="p_d_lacquer"]') && !!document.querySelector('#ofe-pic image[href*="floor_tatami"]'))));
  await sleep(900);
  await page.screenshot({ path: path.join(OUT, `office-deco-tea-${tag}.png`) });
  await page.click('.ofe-try [data-ofe="takeoff"]');
  check(`${tag}: and taken off again`, !!await until(() => page.evaluate(() => !document.querySelector('.ofe-try') && !document.querySelector('#ofe-pic image[href*="p_d_lacquer"]'))));
  /* the twenty-five pieces that come with edicts, under More: one not yet given is tried on, and taken off */
  await page.click('.ofe-tabs [data-v="more"]');
  check(`${tag}: More lists the pieces that come with edicts`, !!await until(() => page.evaluate(() => /From edicts\s*\d+ of 25/.test((document.querySelector('.ofe-body') || {}).textContent || '') && !!document.querySelector('.ofe-body [data-v="m_parrot"]') && !!document.querySelector('.ofe-body [data-ofe="pick-desk"][data-v="d_nevers"]'))));
  const heldParrot = await page.evaluate(() => (window.__game.S.nation.ofu || []).includes('m_parrot'));
  await page.click('.ofe-body [data-ofe="add"][data-v="m_parrot"]');
  check(`${tag}: the parrot from an edict, ${heldParrot ? 'placed' : 'tried on'}`, !!await until(() => page.evaluate(h => !!document.querySelector('#ofe-pic image[href*="p_m_parrot"]') && (h || /Trying on 1 piece from edicts/.test((document.querySelector('.ofe-try') || {}).textContent || '')), heldParrot)));
  await sleep(600);
  await page.screenshot({ path: path.join(OUT, `office-deco-edicts-${tag}.png`) });
  if (!heldParrot) {
    await page.click('.ofe-try [data-ofe="takeoff"]');
    check(`${tag}: and taken off again`, !!await until(() => page.evaluate(() => !document.querySelector('.ofe-try') && !document.querySelector('#ofe-pic image[href*="p_m_parrot"]'))));
  }
  await page.click('.ofe-tabs [data-v="carpet"]');
  await page.click('.ofe-body [data-ofe="pick-carpet"][data-v="c_persian"]');
  check(`${tag}: a carpet from the catalogue`, !!await until(() => page.$('#ofe-pic image[href*="p_c_persian"]')));
  await page.click('.ofe-tabs [data-v="walls"]');
  await page.click('.ofe-body [data-ofe="paint"][data-v="navy"]');
  await page.click('.ofe-body [data-ofe="paper"][data-v="damask"]');
  check(`${tag}: the walls painted and papered`, !!await until(() => page.evaluate(() => { const O = window.EDICTUM_PROBE.OFE().OFE; return O.d.wc === 'navy' && O.d.wp === 'damask' && !!document.querySelector('#ofe-pic image[filter]'); })));
  const mv = await page.evaluate(() => { const E = window.EDICTUM_PROBE.OFE(), O = E.OFE, J = E.OFC_DEC.j, i = O.d.p.findIndex(q => (J.cat[q.k] || J.rooms[O.d.r].by[q.k]).role === 'desk'); const g = document.querySelector(`#ofe-pic .ofc-pc[data-i="${i}"] .ofc-hit`); if (!g) return null; g.scrollIntoView({ block: 'center' }); const b = g.getBoundingClientRect(); return { i, x: b.x + b.width / 2, y: b.y + b.height / 2, q: { ...O.d.p[i] }, h: O.hist.length }; });
  if (mv) {
    await page.mouse.move(mv.x, mv.y); await page.mouse.down(); await page.mouse.move(mv.x + 40, mv.y + 20, { steps: 6 }); await page.mouse.up();
    const after = await page.evaluate(i => ({ ...window.EDICTUM_PROBE.OFE().OFE.d.p[i], h: window.EDICTUM_PROBE.OFE().OFE.hist.length }), mv.i);
    check(`${tag}: the desk dragged across the room, one step to undo`, Math.hypot(after.x - mv.q.x, after.y - mv.q.y) > 15 && after.h === mv.h + 1, { mv, after });
  } else check(`${tag}: the desk can be picked up`, false);
  check(`${tag}: no sideways scrolling in Redecorate`, !await wide());
  await sleep(600);
  await page.screenshot({ path: path.join(OUT, `office-deco-done-${tag}.png`) });
  await page.click('#ofe-save');
  check(`${tag}: saved on the nation`, !!await until(() => page.evaluate(() => { const d = window.__game.S.nation.ofc.d; return d && d.wc === 'navy' && d.p.some(q => q[0] === 'c_persian'); })));
  await page.click('[data-ofe="exit"]');
  check(`${tag}: the room as left, full screen`, !!await until(() => page.evaluate(() => !window.EDICTUM_PROBE.OFE().OFE.on && !!document.querySelector('#ofc-st .ofc-big.ofc-dec svg.ofc-sv'))));
  await page.click(`#ofc-st [data-ofc="t"][data-v="night"]`); await sleep(900);
  await page.screenshot({ path: path.join(OUT, `office-deco-night-${tag}.png`) });
  await page.keyboard.press('Escape');
  check(`${tag}: Escape leaves the room`, !!await until(() => page.evaluate(() => document.querySelector('#ofc-st').hidden && !document.documentElement.classList.contains('cst-on'))));

  /* as a visitor sees it: the page's own preview */
  await page.evaluate(() => { const S = window.__game.S; S.visit = S.uid || 'me'; S.view = 'visit'; window.__game.render(); });
  check(`${tag}: a visitor sees the room, with a button to visit it`, !!await until(() => page.evaluate(() => { const c = document.querySelector('.vs-page #ofc-card'); return c && /^The .+ of Selenia$/.test(c.querySelector('h3').textContent) && /^Visit the /.test(c.querySelector('[data-ofc="open"]').textContent); })));
  check(`${tag}: … as it was redecorated, with no Redecorate button`, !!await until(() => page.evaluate(() => { const c = document.querySelector('.vs-page #ofc-card'); return c && !!c.querySelector('.ofc-dec svg image[href*="p_c_persian"]') && !c.querySelector('[data-ofc="deco"]'); })));
  await page.evaluate(() => { const c = document.querySelector('.vs-page #ofc-card'); if (c) c.scrollIntoView({ block: 'center' }); });
  await sleep(700);
  await page.screenshot({ path: path.join(OUT, `office-deco-visit-${tag}.png`) });

  /* the laws: a monarchy is offered a throne room first, and the edict says so */
  const mon = await page.evaluate(() => { const O = window.EDICTUM_PROBE.OFC(), n = window.__game.S.nation; return O.ofcRange(Object.assign({}, n, { policies: Object.assign({}, n.policies, { monarchy: true }) })); });
  check(`${tag}: under the monarchy the Throne Room comes first`, mon[0] === 'throne' && mon.length === 5, mon);

  check(`${tag}: every office file was found`, missing.length === 0, missing);
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}

try {
  await run('light', { width: 1280, height: 900 }, 'desktop');
  await run('dark', { width: 390, height: 844 }, 'phone');
} finally { await browser.close(); server.close(); }
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
