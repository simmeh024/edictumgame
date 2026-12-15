// Gold sinks in the page (2026-12-15-gold-sinks.js): sponsoring the Games with gold bars (the offer paid at once, the
// offers list, raising, changing the event, and the week after: the sponsor's banner, its event in the programme), a
// gold pledge to an alliance's vault through the game's own save, and the vault, the gilded banner and the gilded
// hall as drawn (alliances need the server, so the alliance is a stand-in drawn through the probe).
//   python3 build.py
//   node test/gold-sinks-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), with the clock set to the week before
// GSP_V, the first week a sponsor can hold. Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python build.py');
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

const WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5), V = 50, T0 = EPOCH + (V - 1) * WEEK + 30 * 3600e3;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
let failed = 0;
const ok = (c, m, info) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || info === undefined ? '' : ' :: ' + info)); if (!c) failed++; };
const errs = [];
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
page.on('pageerror', e => errs.push(e.message));
const game = (f, a) => page.evaluate(f, a);
try {
  await page.clock.setFixedTime(T0);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });
  await page.goto(BASE);
  await page.fill('#d-name', 'Aurelia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.GSINK);
  const held = () => game(() => { const n = window.__game.S.nation; return n.au ? Math.floor(n.au.v) : 0; });
  await game(() => { const G = window.__game, M = G.GM2(), n = M.clone(G.S.nation), now = Date.now(); n.au = { v: 120, t: now }; for (const k of Object.keys(n.s)) n.s[k] = Math.max(n.s[k], 60); M.commit(n); G.S.view = 'games'; G.render(); });
  await page.waitForSelector('#main .gsp-next');
  ok(await held() === 120, 'the nation holds 120 gold bars', await held());

  /* the offer */
  const sec = await game(() => { const s = document.querySelector('#main .gsp-next'); return { h: s.querySelector('h2').textContent, none: /No offers yet/.test(s.textContent), evs: [...s.querySelectorAll('#gsp-ev option')].map(o => o.value) }; });
  ok(/^Sponsor the 51st .* Games$/.test(sec.h) && sec.none, `the section for next week stands on the page ("${sec.h}") with no offers yet`);
  const drawn = await game(() => { const M = window.__game.GM2(); return M.edDrawn(M.edOf(Date.now()) + 1); });
  ok(sec.evs.length > 0 && sec.evs.every(k => !drawn.includes(k)), `the event list holds only events the draw does not (${sec.evs.length})`);
  const pick = sec.evs[1] || sec.evs[0];
  await page.fill('#gsp-g', '30'); await page.selectOption('#gsp-ev', pick); await page.click('#main [data-act="gsp-offer"]');
  await page.waitForSelector('#main #gsp-pick');
  const off = await game(() => { const G = window.__game, n = G.S.nation, o = (n.games.spo || [])[0]; return { o, list: document.querySelector('#main .gsp-offers').textContent.replace(/\s+/g, ' ') }; });
  ok(off.o && off.o.e === V && off.o.g === 30 && off.o.ev === pick, 'the offer is on the record: week, bars and event', JSON.stringify(off.o));
  ok(await held() === 90, 'the 30 bars are paid at once', await held());
  ok(/Leading Aurelia/.test(off.list) && /30 gold bars/.test(off.list), `the offers list leads with ours: "${off.list.trim()}"`);
  await page.fill('#gsp-r', '5'); await page.click('#main [data-act="gsp-raise"]');
  await page.waitForFunction(() => window.__game.S.nation.games.spo[0].g === 35);
  ok(await held() === 85, 'raising by 5 pays 5 more', await held());
  const other = sec.evs.find(k => k !== pick);
  await page.selectOption('#gsp-pick', other);
  await page.waitForFunction(k => window.__game.S.nation.games.spo[0].ev === k, other);
  ok(true, `the event can change before the week begins (${pick} → ${other})`);
  await page.locator('#main .gsp-next').screenshot({ path: path.join(OUT, 'gold-sinks-offer.png') }).catch(e => console.log('no offer screenshot: ' + e.message));

  /* a gold pledge to an alliance's vault, through the game's own save */
  await game(() => { const G = window.__game, M = G.GM2(), n = M.clone(G.S.nation); n._alp = { k: 'gold', q: 7, a: 'A-test' }; M.commit(n); });
  const pl = await game(() => { const n = window.__game.S.nation; return (n.alp || []).filter(p => p.k === 'gold'); });
  ok(pl.length === 1 && pl[0].q === 7 && pl[0].a === 'A-test', 'a gold pledge goes on the record', JSON.stringify(pl));
  ok(await held() === 78, 'and the 7 bars leave the gold held', await held());

  /* the week after: the only offer wins */
  await page.clock.setFixedTime(EPOCH + V * WEEK + 3600e3);
  await game(() => { const G = window.__game, M = G.GM2(); M.commit(M.clone(G.S.nation)); G.S.view = 'games'; G.render(); });
  await page.waitForSelector('#main .gsp-now');
  const wk = await game(() => { const G = window.__game, M = G.GM2(), P = window.EDICTUM_PROBE.GSINK, e = M.edOf(Date.now()), s = P.gamesSponsor(e), now = document.querySelector('#main .gsp-now');
    return { me: s && s.me, evs: M.edEvents(e), base: M.edDrawn(e), spd: G.S.nation.games.spd || [], banner: now.textContent.replace(/\s+/g, ' '), flag: !!now.querySelector('.gsp-fl svg'),
      pill: [...document.querySelectorAll('#main .gev')].filter(li => li.querySelector('.gsp-pill')).map(li => li.querySelector('.gev-h b').textContent),
      firstAfterOpen: (() => { const o = document.querySelector('#main .gm-open'); return !!o && o.nextElementSibling === now; })() }; });
  ok(wk.me, 'our offer won the week');
  ok(wk.evs.length === wk.base.length + 1 && wk.evs[wk.evs.length - 1] === other, `the sponsor's event joins the programme (${wk.evs.length} events, the last ${wk.evs[wk.evs.length - 1]})`);
  ok(wk.pill.length === 1, `one event carries the Sponsor's pick mark (${wk.pill.join(', ')})`);
  ok(/Official sponsor/.test(wk.banner) && /Aurelia/.test(wk.banner) && /35 gold bars/.test(wk.banner) && wk.flag && wk.firstAfterOpen, `the sponsor's banner with its flag stands under the opening ceremony: "${wk.banner.trim().slice(0, 140)}"`);
  ok(wk.spd.includes(V) && await held() === 78, 'the week is settled and the winning bars stay spent', await held());
  await page.evaluate(() => document.querySelector('#main .gm-open').scrollIntoView());
  await page.screenshot({ path: path.join(OUT, 'gold-sinks-sponsor.png') });

  /* the vault, the gilded banner and the gilded hall as drawn */
  const draw = await game(() => {
    const P = window.EDICTUM_PROBE.GSINK, me = window.__game.GM2().myId(), box = document.createElement('div');
    box.id = 'gs-box'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--sheet,#fff);padding:20px;overflow:auto';
    const doc = l => ({ ty: 'def', pj: { hall: 2 }, xp: 2600, col: '#7A2E3A', mem: { [me]: { t: 1 } }, ld: me, dn: { [me]: { au: 40 }, x: { au: 12 } }, au: 31, gd: { banner: l ? 1 : 0, hall: l } });
    const A = l => ({ id: 'A-test', name: 'Gilt League', srv: true, members: [me, 'x'], doc: doc(l) });
    box.innerHTML = `<div style="display:flex;gap:18px;align-items:flex-end">${P.alBanner(doc(0), 'lg')}${P.alBanner(doc(1), 'lg')}${P.alBanner(doc(1))}${P.alBanner(doc(1), 'sm')}</div>
      ${[0, 1, 2, 3].map(l => `<div class="al-seat-w" style="margin-top:10px">${P.alSeatSVG(A(l))}</div>`).join('')}<div style="max-width:900px">${P.alVaultHTML(A(1))}</div>`;
    document.body.appendChild(box);
    return { gilt: box.querySelectorAll('.al-ban.al-gilt').length, seats: [...box.querySelectorAll('svg.al-seat')].map(s => s.getAttribute('class')), vault: box.querySelector('.al-vault').textContent.replace(/\s+/g, ' '),
      roof: getComputedStyle(box.querySelectorAll('svg.al-seat')[2].querySelector('.als-rf')).fill, wall0: getComputedStyle(box.querySelectorAll('svg.al-seat')[0].querySelector('.als-st')).fill, wall3: getComputedStyle(box.querySelectorAll('svg.al-seat')[3].querySelector('.als-st')).fill };
  });
  ok(draw.gilt === 3, 'the gilded banner takes the gilt at every size', draw.gilt);
  ok(/als-gilt-3/.test(draw.seats[3]) && !/als-gilt/.test(draw.seats[0]), 'the seat takes the gilt by level', draw.seats.join(' | '));
  ok(draw.roof === 'rgb(226, 184, 74)' && draw.wall3 !== draw.wall0, `level 2 roofs and level 3 walls are gold (${draw.roof}, ${draw.wall0} → ${draw.wall3})`);
  ok(/31 gold bars in the vault/.test(draw.vault) && /Gold given: Aurelia \(40\)/.test(draw.vault) && /Level 2: 80 gold bars from the vault · 49 gold bars short/.test(draw.vault), `the vault lists bars, gildings and donors: "${draw.vault.slice(0, 160)}"`);
  await page.screenshot({ path: path.join(OUT, 'gold-sinks-vault.png') });
  ok(!errs.length, 'no page errors', errs.join(' | '));
} catch (e) { console.error(e); failed++; }
await browser.close(); server.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
