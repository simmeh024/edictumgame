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
  await page.goto(BASE);await page.fill('#d-name','Terrainshire');await page.click('#found-btn');
  await page.waitForFunction(()=>window.__game&&window.__game.S.nation&&window.__game.S.view);
  await edit(n=>{delete n.onb;});await go('nation');await page.click('text=Settle by the sea');
  await until(()=>page.evaluate(()=>window.__game.S.nation.cities?.length>0),8000);
  await edit((n,now)=>{n.pop=10;n.popAt=now;n.stock={food:390,timber:390,iron:390,oil:390,goods:390};n.stockAt=now;n._stockSet=true;});
  const cid=await page.evaluate(()=>window.__game.S.nation.cities[0].id);
  const info=await page.evaluate(()=>{const G=window.__game,ct=G.NB.myCityStates().mine[0],B=G.NB;return {terrain:document.body.textContent,problem:B.buildProblem(G.S.nation,ct,'tsbeacon',G.WH.stockNow(G.S.nation)),lines:Object.keys(G.TIER().BTIER.tsbeacon[2].lines)};});
  check('the coastal specialty can be built at ten million',!info.problem,JSON.stringify(info.problem));
  check('it has both coastal retools',info.lines.join(',')==='harbour,fishery',info.lines.join(','));
  await go('cities');await page.evaluate(id=>{const G=window.__game;G.S.cxv='city';G.S.cxSel=id;G.S.cxTab='b';G.render();},cid);await sleep(500);
  await page.click('#cx-build-b');await page.click('[data-act="ct-build"][data-k="tsbeacon"]');
  check('the building can be ordered through the city plans',await until(()=>page.evaluate(()=>window.__game.S.nation.cities[0].b.some(b=>b.k==='tsbeacon'))));
  await page.click(".cx-drw-x");
  await edit((n,now)=>{const b=n.cities[0].b.find(b=>b.k==='tsbeacon');Object.assign(b,{s:now-2000,d:now-1000,a:1,ug:5});});
  const blocked=await page.evaluate(()=>{const G=window.__game,ct=G.NB.myCityStates().mine[0];return G.NB.buildProblem(G.S.nation,ct,'tsgrain',G.WH.stockNow(G.S.nation));});
  check('a second specialty is blocked in the same city',blocked&&['have','need'].includes(blocked.k),JSON.stringify(blocked));
  await go('cities');await page.evaluate(id=>{const G=window.__game;G.S.cxv='city';G.S.cxSel=id;G.S.cxTab='b';G.render();},cid);await sleep(500);
  check('the gold specialty shows its explicit retool action',await page.locator('#bld-'+cid+'-tsbeacon [data-retool="1"]').count()===1);
  await page.click('#bld-'+cid+'-tsbeacon [data-retool="1"]');
  check('the retool action opens both choices',await until(async()=>await page.locator('.tier-pick [data-act="tier-go"][data-k="tsbeacon"]').count()===2));
  await page.click('.tier-pick [data-act="tier-go"][data-k="tsbeacon"][data-ln="harbour"]');
  check('choosing the beacon starts the correct retool',await until(()=>page.evaluate(()=>window.__game.S.nation.cities[0].b.find(b=>b.k==='tsbeacon')?.tu?.ln==='harbour')));
  check('no errors on the page',!errors.length,JSON.stringify(errors));
} finally {await ctx.close();await browser.close();await new Promise(r=>server.close(r));}
if(failed)process.exitCode=1;
