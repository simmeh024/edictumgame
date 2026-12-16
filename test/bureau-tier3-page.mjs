// The bureau's tier III on the Intelligence page (2026-12-16): a department at gold II offers its refit with the gold on
// the price and the Secret Police Headquarters it needs; the two lines; the refit takes the gold and the materials,
// cancelling gives both back; the blocks after it; the Consular Service's refit, too big for a bare stockpile; the land
// credits; the Station Chief's office, the appointment and its tag; Legends' level 7; a defector on the roster; Front
// Companies' free operation; and a phone's width. Screenshots go to test/out/.
//   python build.py
//   node test/bureau-tier3-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the
// test probe (EDICTUM_PROBE.BU3).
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

const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
// gold goes through rareAdd (a pending n._rare that a commit hook banks), as the game itself spends it
await page.addInitScript(() => { window.setGold = (n, v, now) => { const R = window.EDICTUM_PROBE.GOLD; R.rareAdd(n, 'gold', v - R.rareNow(n, 'gold', now)); }; });
await page.addInitScript(() => { window.fullStock = (n, now) => { n.stock = { food: 400, timber: 400, iron: 400, oil: 400, goods: 400 }; n.stockAt = now; n._stockSet = true; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const X = (f, a) => page.evaluate(([src, a]) => (0, eval)('(' + src + ')')(window.EDICTUM_PROBE.BU3, window.__game.S.nation, Date.now(), a), [f.toString(), a]);
const gold = () => X((P, n, now) => Math.round(P.rareNow(n, 'gold', now) * 100) / 100);
const stock = () => X((P, n, now) => { const s = P.stockNow(n, now); return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.round(v)])); });
const openBu = async () => { await page.evaluate(() => { const d = document.getElementById('ib-bu'); if (d && !d.open) d.open = true; }); await sleep(250); };
const rowText = k => page.evaluate(k => { const r = document.querySelector(`#ib-bu .xu-row[data-k="${k}"]`); return r ? r.textContent.replace(/\s+/g, ' ').trim() : ''; }, k);
const done = () => edit((n, now) => { if (n.buw) { n.buw.s = now - 2e3; n.buw.d = now - 1e3; } });

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Cipheria');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* gold II in every department (each refitted as its first tier II line), a Secret Police Headquarters, 20 gold bars */
  await edit((n, now) => {
    const P = window.EDICTUM_PROBE.BU3, K = P.BU3_KEYS, L2 = { safe: 'bolt', school: 'instr', forge: 'engr', listen: 'code', recruit: 'reserve', cover: 'att' };
    n.founded = now - 9 * 864e5; n.bu = {}; n.bln = {}; n.bu2 = {}; for (const k of K) { n.bu[k] = 5; n.bln[k] = L2[k]; n.bu2[k] = 5; }
    n.cities[0].b.push({ k: 'secpol', s: now - 9 * 864e5, d: now - 8 * 864e5, a: 1 });
    setGold(n, 20, now); fullStock(n, now);
  });
  await go('intel'); await openBu();
  let r = await rowText('safe');
  check('a department at gold II offers its tier III refit, with the gold on the price', /Tier III: Sleeper Network · 400 timber, 200 goods \+ 4 gold · 18 h/.test(r) && /Refit to tier III/.test(r), r);
  check('and says it needs the Secret Police Headquarters, which the city has', /Needs (a )?Secret Police Headquarters: .* has one/.test(r), r);
  check('the credits so far: 24', await X((P, n) => P.buCredits(n)) === 24);
  const cov = await rowText('cover');
  check('the Consular Service’s refit is more than a bare stockpile holds, and says so', /450 goods/.test(cov) && /Warehouse/.test(cov), cov);

  /* the two lines */
  await page.click('#ib-bu .xu-row[data-k="safe"] [data-act="ib-refit3"]'); await sleep(300);
  const pick = await page.evaluate(() => [...document.querySelectorAll('#ib-pick3-safe [data-act="ib-fit3"]')].map(b => b.textContent.trim()));
  check('two lines to choose from', JSON.stringify(pick) === JSON.stringify(['Refit as Sleeper Cells', 'Refit as Front Companies']), JSON.stringify(pick));
  const card = await page.$('#ib-bu'); if (card) await card.screenshot({ path: path.join(OUT, 'bu3-pick.png') });

  /* the refit takes 4 bars and ten times the base; cancelling gives both back */
  const g0 = await gold(), s0 = await stock();
  await page.click('#ib-pick3-safe [data-act="ib-fit3"][data-ln="sleep"]'); await sleep(400);
  const w = await page.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation.buw || null)));
  const g1 = await gold(), s1 = await stock();
  check('the refit is in training, x 3, paid with 4 bars', w && w.x === 3 && w.k === 'safe' && w.u === 0 && w.ln === 'sleep' && w.g === 4 && Math.round((w.d - w.s) / 36e5) === 18, JSON.stringify(w));
  check('4 gold bars spent', Math.abs(g0 - g1 - 4) < 0.01, [g0, g1]);
  check('and 400 timber and 200 goods (the city keeps producing, so a few may come back between the reads)', JSON.stringify(w && w.p) === JSON.stringify({ timber: 400, goods: 200 }) && s0.timber - s1.timber > 300 && s0.goods - s1.goods > 100, JSON.stringify([w && w.p, s0, s1]));
  check('the panel shows it in training', /In training: the refit of Bolt-holes as Sleeper Cells/.test(await page.evaluate(() => document.querySelector('#ib-bu .xu-ws').textContent.replace(/\s+/g, ' '))));
  await page.click('[data-act="ib-upc"]'); await sleep(400);
  const g2 = await gold(), s2 = await stock();
  check('cancelling gives the gold back', Math.abs(g2 - g0) < 0.01, [g0, g2]);
  check('and the materials', s2.timber >= s0.timber && s2.goods >= s0.goods, JSON.stringify([s0, s2]));

  /* refit as Sleeper Cells, done: the line is written, then the next block */
  await page.click('#ib-bu .xu-row[data-k="safe"] [data-act="ib-refit3"]'); await sleep(200);
  await page.click('#ib-pick3-safe [data-act="ib-fit3"][data-ln="sleep"]'); await sleep(300);
  await done(); await edit((n, now) => { fullStock(n, now); });
  check('the refit is written: Sleeper Cells', await X((P, n) => n.bl3 && n.bl3.safe === 'sleep' && P.bu3Line(n, 'safe') === 'sleep'));
  await openBu(); r = await rowText('safe');
  check('the row: Sleeper Cells, III, and its grey III block with 1 bar', /Sleeper Cells III/.test(r) && /Grey III: the next operation 15 minutes sooner · .*\+ 1 gold · 2 h/.test(r), r);
  check('the row has the gold rim', await page.evaluate(() => !!document.querySelector('#ib-bu .xu-row.xu-t3[data-k="safe"] .tier-b3')));
  await page.click('#ib-bu .xu-row[data-k="safe"] [data-act="ib-up3"]'); await sleep(300); await done(); await edit(n => { n.mood = n.mood; });
  check('grey III is fitted, and the wait is 15 minutes shorter', await X((P, n) => n.bu3.safe === 1 && P.buGapWords(n) === '3 hours 55 minutes'), await X((P, n) => P.buGapWords(n)));

  /* every department refitted at gold III: 36 credits, and the Station Chief's office */
  await edit((n, now) => { const P = window.EDICTUM_PROBE.BU3; n.bl3 = {}; n.bu3 = {}; for (const k of P.BU3_KEYS) { n.bl3[k] = Object.keys(P.BU3[k].lines)[0]; n.bu3[k] = 5; } setGold(n, 30, now); n.stock = { food: 400, timber: 0, iron: 0, oil: 0, goods: 400 }; n.stockAt = now; n._stockSet = true; });
  check('36 land credits from the bureau', await X((P, n) => P.buCredits(n)) === 36);
  await openBu();
  const chief0 = await rowText('chief');
  check('the office: 30 gold, 300 goods and 150 food, 24 h', /Tier III: the Station Chief’s office · 150 food, 300 goods \+ 30 gold · 24 h/.test(chief0) && /Open it/.test(chief0), chief0);
  const sum = await page.evaluate(() => document.querySelector('#ib-bu summary').textContent.replace(/\s+/g, ' '));
  check('the panel counts tier III', /30 tier III/.test(sum), sum);
  await page.click('#ib-bu .xu-row[data-k="chief"] [data-act="ib-up3"]'); await sleep(300);
  check('30 bars spent', Math.abs(await gold()) < 0.01, await gold());
  await done(); await edit(n => { n.mood = n.mood; });
  check('the office is open', await X((P, n) => n.bu3.chief === 1));
  const btn = await page.$('.ib-ag [data-act="ib-chief"]');
  check('each agent’s card offers the post', !!btn);
  if (btn) { await btn.click(); await sleep(300); }
  const tag = await page.evaluate(() => [...document.querySelectorAll('.ib-ag .bu3-tag')].map(t => t.textContent.trim()));
  check('one agent carries the chief’s tag', tag.length === 1 && /Station Chief · \+4/.test(tag[0]), JSON.stringify(tag));
  check('and no card offers the post again this week', !(await page.$('.ib-ag [data-act="ib-chief"]')));

  /* Legends at gold III: level 7; a defector; Front Companies is not this line, so the next safe line is checked apart */
  await edit((n, now) => { n.ag = [{ i: 0, x: 65 }]; n.agd = [{ i: 10, g: 1, by: 'npc-vellmark', nm: 'Heron', sp: 'f', x: 30, u: now + 5 * 864e5, t: now - 2 * 864e5 }]; });
  await sleep(300);
  const cards = await page.evaluate(() => [...document.querySelectorAll('.ib-ag')].map(li => li.textContent.replace(/\s+/g, ' ').trim()));
  check('an agent at 65 experience is level 7', cards.some(t => /Level 7/.test(t)), JSON.stringify(cards));
  const def = cards.find(t => /Heron/.test(t) && /defector/.test(t));
  check('the defector is on the roster, with its tag', !!def && /A defector from .*, with you until/.test(def), JSON.stringify(cards));
  check('a defector cannot be lent', !def || !/Lend to allies/.test(def));
  const rost = await page.$('.ib-roster'); if (rost) await rost.screenshot({ path: path.join(OUT, 'bu3-roster.png') });
  await edit((n, now) => { n.bl3.safe = 'front'; n.cov = []; });
  const free = await page.evaluate(() => { const G = window.__game; G.S.cvK = 's'; G.render(); return document.body.textContent.includes('No materials: your front companies pay today'); });
  check('Front Companies at gold III: the day’s operation costs no materials', free);
  await openBu();
  const card2 = await page.$('#ib-bu'); if (card2) await card2.screenshot({ path: path.join(OUT, 'bu3-panel.png') });

  /* on a phone */
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(400); await openBu();
  const over = await page.evaluate(() => { const d = document.getElementById('ib-bu'); if (!d) return 'no panel'; const W = document.documentElement.clientWidth; return [...d.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName).slice(0, 5).join(', '); });
  check('nothing on the panel runs off a phone’s screen', !over, over);
  const card3 = await page.$('#ib-bu .xu-row[data-k="safe"]'); if (card3) await card3.screenshot({ path: path.join(OUT, 'bu3-phone.png') });
} catch (e) { check('the run', false, e.stack); }
check('no page errors', !errors.length, errors.join(' | '));
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
