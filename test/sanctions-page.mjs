// Economic sanctions in a browser (game/edictum.html, "economic sanctions", 1 December 2026): the Diplomacy page's
// Sanctions tab; an embargo on a computer nation, asked first, ending your deals with it and refusing new ones; an
// export ban stopping only the deals that send that resource; neither lifted before its least time; a war's peace
// offer carrying the pledge to lift them; the new covert operation on the Intelligence page; and a phone.
//   python3 build.py
//   node test/sanctions-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). The Assembly's sanctions, the breakers
// and the currency union need the region's server and other players: test/sanctions.test.mjs covers their rules.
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
await page.addInitScript(() => { const real = Date.now.bind(Date); window.__dt = 0; Date.now = () => real() + window.__dt; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const txt = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const nat = () => page.evaluate(() => window.__game.S.nation);
/* a page of the Diplomacy page: its group, then its own tab under it (as test/lib.mjs's dpTab) */
const dpTab = async (p, k) => { if (!(await p.locator('#dp-tab-' + k).isVisible().catch(() => false))) await p.click(`.dp-grps [data-tabs~="${k}"]`); if (await p.$('#dp-tab-' + k)) await p.click('#dp-tab-' + k); };
const D = 864e5;

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Embargoland');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  /* two computer nations to trade with, and a deal with each */
  const npcs = await page.evaluate(() => { const E = window.__game.BT().economy(); return E.T.list.filter(x => x.npc).slice(0, 2).map(x => ({ id: x.id, nm: x.n.name })); });
  check('two computer nations on the map to trade with', npcs.length === 2, JSON.stringify(npcs));
  const [foe, other] = npcs;
  await edit(new Function('n', 'now', `n.deals=(n.deals||[]).concat([{id:'dfoe1',w:'${foe.id}',g:['food',1],r:['timber',1],t:now-${D}},{id:'doth1',w:'${other.id}',g:['iron',1],r:['food',1],t:now-${D}},{id:'doth2',w:'${other.id}',g:['goods',1],r:['oil',1],t:now-${D}}]);n.founded=Math.min(n.founded,now-30*${D});`));
  await sleep(300);
  const active = () => page.evaluate(() => window.__game.BT().economy().active.filter(d => d.a === window.__game.myId() || d.b === window.__game.myId()).map(d => [d.id, !!d.sus, d.sx || '']));
  check('three deals run', (await active()).filter(d => !d[1]).length === 3, JSON.stringify(await active()));

  /* the tab */
  await go('diplomacy');
  await dpTab(page, 'sanctions'); await sleep(300);
  check('the Diplomacy page has a Sanctions tab with its own pane', await page.locator('#dp-p-sanctions').isVisible() && /Sanctions are economic weapons/.test(await txt('#dp-p-sanctions') || ''));
  check('nothing yet: no sanctions laid, none on you', /You have laid no sanctions/.test(await txt('#dp-p-sanctions')) && /No nation has sanctioned you/.test(await txt('#dp-p-sanctions')));
  await page.selectOption('#sx-pick', foe.id); await sleep(300);
  check('choosing a nation says what would stop', new RegExp(`one deal with ${foe.nm}`).test(await txt('.sx-new') || ''), await txt('.sx-new'));
  await page.click('[data-act="sx-emb"]'); await sleep(250);
  check('an embargo asks first, the button to confirm focused', /stops all trade between you for at least 7 days/.test(await txt('.sx-ask') || '') && await page.evaluate(() => document.activeElement?.dataset.act === 'sx-emb-yes'));
  await page.click('[data-act="sx-emb-yes"]'); await sleep(400);
  const n1 = await nat();
  check('the embargo is laid on your own record, and your deal with them ended', !!(n1.emb && n1.emb[foe.id]) && !(n1.deals || []).some(d => d.id === 'dfoe1'), JSON.stringify({ emb: n1.emb, deals: (n1.deals || []).map(d => d.id) }));
  check('the log says so', (n1.log || []).some(l => l.k === 'embargo' && l.a === foe.id));
  check('your sanctions list it, its lifting held back for a week', /Embargo/.test(await txt('#dp-p-sanctions .sx-list')) && await page.locator('[data-act="sx-lift"]:not([data-r])').isDisabled());
  /* no new deal */
  const why = await page.evaluate(id => window.EDICTUM_PROBE.SX().sxDealWhy(window.__game.myId(), id, ['food', 1], ['oil', 1]), foe.id);
  check('a new deal with them is refused', /You have an embargo on/.test(why), why);
  await go('trade');
  check('they are greyed out among the partners on the Trade page', await page.evaluate(id => { const o = document.querySelector(`#tr-w option[value="${CSS.escape(id)}"]`); return !!o && o.disabled; }, foe.id));
  /* an export ban */
  await go('diplomacy'); await dpTab(page, 'sanctions'); await sleep(200);
  await page.selectOption('#sx-pick', other.id); await sleep(300);
  await page.click(`[data-act="sx-ban"][data-r="iron"]`); await sleep(400);
  const n2 = await nat(), act2 = await active();
  check('a ban on iron ends only the deal that sends them iron', !!(n2.exb && n2.exb[other.id] && n2.exb[other.id].iron) && !(n2.deals || []).some(d => d.id === 'doth1') && act2.some(d => d[0] === 'doth2' && !d[1]), JSON.stringify(act2));
  /* lifting */
  await page.evaluate(() => { window.__dt = 8 * 864e5; window.__game.render(); }); await sleep(400);
  check('after a week the embargo can be lifted', !(await page.locator('[data-act="sx-lift"]:not([data-r])').isDisabled()));
  await page.click('[data-act="sx-lift"]:not([data-r])'); await sleep(400);
  check('lifted: gone from your record, and logged', !((await nat()).emb || {})[foe.id] && (await nat()).log.some(l => l.k === 'embargoend'));
  await page.screenshot({ path: path.join(OUT, 'sanctions-tab.png'), fullPage: true });

  /* the peace pledge: at war with the nation you ban iron to, the peace offer can carry it */
  await page.evaluate(id => window.EDICTUM_PROBE.FADE().declareWar(id), other.id); await sleep(400);
  await dpTab(page, 'wars'); await sleep(300);
  check('the peace offer offers to lift your sanctions with it, ticked', await page.locator(`.sx-peace input[data-id="${other.id}"]`).isChecked().catch(() => false));
  /* the covert operation */
  await go('intel'); await sleep(400);
  const kinds = await page.evaluate(() => [...document.querySelectorAll('.cv-k')].map(b => b.dataset.k).join(''));
  check('the Intelligence page offers the ratings downgrade beside counterfeiting', kinds.includes('r') && kinds.includes('c'), kinds);

  /* a phone */
  await page.setViewportSize({ width: 390, height: 844 }); await go('diplomacy'); await dpTab(page, 'sanctions'); await sleep(300);
  check('on a phone the tab fits without scrolling sideways', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  check('no page errors', errors.length === 0, JSON.stringify(errors.slice(0, 3)));
} catch (e) { console.log('FAIL', e.stack || e.message); failed++; await page.screenshot({ path: path.join(OUT, 'sanctions-error.png'), fullPage: true }).catch(() => {}); }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
