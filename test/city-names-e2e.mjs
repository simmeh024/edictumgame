// City names in the flavour of the region and the type of state (19 December 2026; game/lazy/citynames.js and
// game/parts/js/2026-12-19-city-names.js), in the page: the name offered for a new city comes from the lazy file once it
// has arrived (a slow download first shows the old stand-in, which is drawn again when the file comes), Suggest beside
// the name draws another on the Cities page and in the map panel and keeps the focus, the names follow the nation's
// language and type of state, and a name founded is not offered again.
//   python3 build.py
//   node test/city-names-e2e.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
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
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = Object.assign(window.__game || {}, g); }; });
await page.addInitScript(() => { try { if (!sessionStorage.getItem('t.cx')) { sessionStorage.setItem('t.cx', '1'); localStorage.setItem('edictum.cx', JSON.stringify({ v: 'city' })); } } catch (e) {} });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });
/* the name file comes slowly, so the stand-in shows first */
let release, lazyAsked = 0;
const held = new Promise(r => { release = r; });
await page.route(/\/assets\/lazy-citynames\.[0-9a-f]+\.js$/, async route => { lazyAsked++; await held; await route.continue(); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const val = sel => page.evaluate(sel => document.querySelector(sel)?.value ?? null, sel);
const state = () => page.evaluate(() => { const G = window.__game; return { name: G.S.cityName, old: G.S.ctnOld, k: G.S.ctnK | 0, site: G.S.citySite, mod: !!(window.EdictumLazy && window.EdictumLazy.citynames) }; });
/* what the file itself draws for the page's own arguments: the name the form should show */
const fromFile = c => page.evaluate(c => window.EDICTUM_PROBE.CTN().cityNameIdea(c), c);
const NORSE = /(by|heim|dal|stad|berg|rud|mark|land|voll|aker|set|lia|vang|mo|bo|vik|sund|havn|nes|strand|fjord|holm|vag|oy|sjo|fjell|tind|li|haug)( Regis)?$/;

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Namewright');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0 || (window.__game.S.nation.loc != null)), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  /* land round the capital, people and materials for several cities */
  await edit((n, now, G) => {
    const M = G.MAP, T = G.CSITE().territory(), mi = T.list.findIndex(x => x.me), cap = T.list[mi].cap, d = 864e5, dist = new Map([[cap, 0]]), q = [cap];
    while (q.length) { const c = q.shift(), k = dist.get(c); if (k >= 7) continue; for (let i = 0; i < 6; i++) { const nb = M.nbr[c * 6 + i]; if (nb < 0 || dist.has(nb) || M.T[nb] < 2) continue; if (T.owner[nb] >= 0 && T.owner[nb] !== mi) continue; dist.set(nb, k + 1); q.push(nb); } }
    const have = new Set((n.claims || []).map(e => e.c));
    n.claims = (n.claims || []).concat([...dist.keys()].filter(c => !have.has(c) && c !== cap).map((c, i) => ({ c, t: now - d + i })));
    n.pop = 30; n.popAt = now; n.stock = { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 }; n.stockAt = now;
  });
  await sleep(500);

  /* ── the Cities page: the stand-in first, the file's name once it has come ── */
  await go('cities');
  await page.click('[data-act="cx-sel"][data-id="new"]'); await sleep(300);
  await until(() => page.evaluate(() => !!document.querySelector('#city-name')?.value));
  const s0 = await state(), v0 = await val('#city-name');
  check('the file is asked for when a name is first offered, and only then', lazyAsked === 1, String(lazyAsked));
  check('until it comes, the old roots and endings stand in', !s0.mod && v0 && v0 === s0.old, JSON.stringify({ s0, v0 }));
  release();
  await until(() => page.evaluate(() => !!(window.EdictumLazy && window.EdictumLazy.citynames) && window.__game.S.cityName !== window.__game.S.ctnOld));
  const s1 = await state(), v1 = await val('#city-name');
  check('when it comes, the untouched stand-in is drawn again from the file', s1.mod && v1 === s1.name && v1 !== v0, JSON.stringify({ v0, v1 }));
  check('the name on the form is the file’s for this nation and hex', v1 === await fromFile(s1.site), v1);
  check('Suggest sits between the name and Found city', await page.evaluate(() => { const r = document.querySelector('#city-form .name-row'); return [...r.children].map(e => e.id || e.dataset.act || e.type).join(); }) === 'city-name,ct-suggest,submit');

  /* Suggest: another name each time, the focus stays on the button for the next press */
  const seen = new Set([v1]);
  for (let i = 0; i < 5; i++) { const was = await val('#city-name'); await page.click('#city-form [data-act="ct-suggest"]'); await until(async () => (await val('#city-name')) !== was); seen.add(await val('#city-name')); }
  const s2 = await state();
  check('Suggest draws another name each press', seen.size >= 5 && s2.k === 5, JSON.stringify([...seen]));
  check('and keeps the focus on itself', await page.evaluate(() => document.activeElement?.dataset?.act === 'ct-suggest' && !!document.activeElement.closest('#city-form')));
  check('the field shows what the game holds', await val('#city-name') === s2.name);
  /* a name the player types stays, also when the page is drawn again */
  await page.fill('#city-name', 'Hand Written'); await page.evaluate(() => window.__game.render()); await sleep(200);
  check('a typed name is never replaced by a suggestion', await val('#city-name') === 'Hand Written');

  /* ── the nation's language and type of state: a Norwegian kingdom ── */
  await edit(n => { n.lang = 'Norwegian'; n.pretitle = 'Kingdom'; n.leader = 'King'; });
  await page.evaluate(() => { window.__game.S.cityName = ''; window.__game.render(); }); await sleep(300);
  const nor = [await val('#city-name')];
  for (let i = 0; i < 14; i++) { const was = await val('#city-name'); await page.click('#city-form [data-act="ct-suggest"]'); await until(async () => (await val('#city-name')) !== was); nor.push(await val('#city-name')); }
  check('a nation speaking Norwegian gets Norse names', nor.every(s => NORSE.test(s)), JSON.stringify(nor));
  const args = await page.evaluate(c => { const a = window.EDICTUM_PROBE.CTN().ctnArgs(c); return { fam: a.fam, gov: a.gov, pt: a.pt, n: a.taken.size }; }, s2.site);
  check('the generator is told the family, the type of state and the names already taken', args.fam === 'nor' && args.gov === 'crn' && args.pt === 'Kingdom' && args.n >= 1, JSON.stringify(args));
  await page.locator('#city-form').screenshot({ path: path.join(OUT, 'city-names-form.png') });

  /* founding with a suggested name: it is not offered again */
  const chosen = await val('#city-name'), site = (await state()).site;
  await page.click('#city-form button[type="submit"]');
  await until(() => page.evaluate(c => (window.__game.S.nation.cities || []).some(x => x.c === c), site));
  await sleep(300);
  check('the city is founded under the suggested name', await page.evaluate(([c, nm]) => (window.__game.S.nation.cities || []).some(x => x.c === c && x.nm === nm), [site, chosen]), chosen);
  check('and that name is now taken for the next suggestions', await page.evaluate(nm => window.EDICTUM_PROBE.CTN().ctnTaken().has(nm.toLowerCase()), chosen));

  /* ── the map panel: a free hex offers a name and Suggest ── */
  const other = await page.evaluate(() => { const X = window.__game.CSITE(), T = X.territory(); return X.citySites(T)[0]; });
  check('another site is free', Number.isInteger(other), String(other));
  await go('map');
  await page.evaluate(c => { const G = window.__game; G.S.mapCell = c; G.render(); }, other);
  await until(() => page.evaluate(() => !!document.querySelector('#mc-name')), 8000);
  if (!(await page.$('#mc-name'))) console.log('panel:', await page.evaluate(() => [window.__game.S.view, window.__game.S.mapCell, document.querySelector('#map-panel')?.textContent.replace(/\s+/g, ' ').slice(0, 300)]));
  const m0 = await val('#mc-name');
  check('the map panel offers a name from the file', m0 && m0 === (await state()).name && NORSE.test(m0), m0);
  await page.click('#map-panel [data-act="ct-suggest"]'); await until(async () => (await val('#mc-name')) !== m0);
  const m1 = await val('#mc-name');
  check('Suggest in the map panel draws another', m1 && m1 !== m0 && NORSE.test(m1), JSON.stringify([m0, m1]));
  check('and keeps the focus there', await page.evaluate(() => document.activeElement?.dataset?.act === 'ct-suggest' && !!document.activeElement.closest('#map-panel')));
  await page.locator('#map-panel').screenshot({ path: path.join(OUT, 'city-names-panel.png') });
  check('the file was fetched once', lazyAsked === 1, String(lazyAsked));
  check('no page errors', errors.length === 0, JSON.stringify(errors.slice(0, 3)));
} catch (e) { console.log('FAIL', e.stack || e.message); failed++; await page.screenshot({ path: path.join(OUT, 'city-names-error.png'), fullPage: true }).catch(() => {}); }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
