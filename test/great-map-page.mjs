// The Great Map (30 December 2026; docs/great-map.md) in a browser: it opens at the player's nation, its tiles come in, it is
// dragged, zoomed and turned round the globe, a region is chosen from the list, by a tap and from another page, regions that are not open
// say so, flights are drawn, it goes full screen, and it works by keyboard, on a phone and in the dark.
//   python3 build.py
//   node test/great-map-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
const S = (f, a) => page.evaluate(f, a);
const txt = sel => S(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
const shot = async n => page.screenshot({ path: path.join(OUT, 'great-map-' + n + '.png') });
const at = () => S(() => { const v = window.EDICTUM_PROBE.greatmap().WMP.v; return v && { x: v.x, y: v.y, z: v.z }; });
/* the picture is whole: every tile in view is in, with all of its regions */
const drawn = (ms = 25000) => until(() => S(() => { const u = window.EDICTUM_PROBE.greatmap().mod(), b = u && u.busy(); return !!b && b.done; }), ms);
const still = async () => { let a = await at(); for (let i = 0; i < 20; i++) { await sleep(160); const b = await at(); if (a && b && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) < 1e-6) return b; a = b; } return a; };
/* how light the picture is round a point of the world */
const light = (x, y) => S(([x, y]) => { const c = document.getElementById('wmp-cv'), v = window.EDICTUM_PROBE.greatmap().WMP.v, f = c.width / c.clientWidth, W = 4400, dx = ((x - v.x) % W + W * 1.5) % W - W / 2, d = c.getContext('2d').getImageData(Math.round((dx * v.z + c.clientWidth / 2 - 30) * f), Math.round(((y - v.y) * v.z + c.clientHeight / 2 - 30) * f), Math.round(60 * f), Math.round(60 * f)).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / d.length * 4 / 3; }, [x, y]);

try {
  await page.goto(BASE); await page.fill('#d-name', 'Karveth'); await page.click('#found-btn'); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await edit(n => { delete n.onb; });
  const before = await S(() => performance.getEntriesByType('resource').filter(r => /greatmap/.test(r.name)).length); check('nothing of it is loaded before it is opened', before === 0);
  await go('greatmap'); check('the page opens with a map', await until(async () => !!(await page.$('#wmp-cv')), 20000)); check('its picture comes in', await drawn()); let r = await txt('.vh'); check('it says how many regions there are, and that the islands are nobody’s', /45 regions share this world/.test(r) && /not open yet/.test(r) && /nobody can settle there/.test(r), r); await shot('home');
  const maps = await S(() => performance.getEntriesByType('resource').filter(r => /assets\/maps-/.test(r.name)).length); check('it fetched only the regions in sight, and the small map’s', maps <= 45, maps); check('two workers draw it', await S(() => window.EDICTUM_PROBE.greatmap().mod().busy().crew.length > 0));

  /* drag, zoom, round the globe */
  const b = await (await page.$('#wmp-cv')).boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2; const v0 = await still(); await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 200, cy - 60, { steps: 6 }); await page.mouse.up(); const v1 = await still(); check('a drag moves it', Math.abs(((v1.x - v0.x) % 4400 + 4400) % 4400 - 200 / v0.z) < 12 / v0.z && v1.y > v0.y, [v0, v1]);
  await page.mouse.wheel(0, -400); const v2 = await still(); check('the wheel zooms in', v2.z > v1.z * 1.1, [v1.z, v2.z]); await page.click('[data-wm="out"]'); check('and a button out', (await still()).z < v2.z); await page.click('[data-wm="all"]'); const v3 = await still(); check('the whole world fits', b.width / v3.z >= 4390 || b.height / v3.z >= 2750, v3); check('its picture comes in too', await drawn()); await shot('world');
  /* open and closed regions are equally light: the land of each, measured on the whole world */
  const L = await S(() => { const u = window.EDICTUM_PROBE.greatmap().mod(), sh = new Set([...document.querySelectorAll('#wmp-go optgroup')].filter(g => /Not open/.test(g.label)).flatMap(g => [...g.querySelectorAll('option')].map(o => o.value))); return u.world.rects.map(r => ({ id: r.id, x: r.x, y: r.y, shut: sh.has(r.id) })); }); check('all 45 regions, some of them not open', L.length === 45 && L.filter(r => r.shut).length > 5); const mean = async shut => { const V = []; for (const r of L.filter(q => q.shut === shut && q.y > 500 && q.y < 2260)) V.push(await light(r.x, r.y)); return V.reduce((a, b) => a + b, 0) / V.length; }; const lo = await mean(false), ls = await mean(true); check('every region is as light as the next, open or not', Math.abs(lo - ls) < 22, [lo, ls]);

  /* a region, from the list, by a tap, and from another page */
  const shut = L.find(q => q.shut).id; await page.selectOption('#wmp-go', shut); await still(); await drawn(); r = await txt('.wmp-card'); check('a region that is not open is shown, and says so', /not open yet/i.test(r), r); await shot('shut'); await page.click('.wmp-x'); check('its card closes', !(await page.$('.wmp-card'))); await page.selectOption('#wmp-go', 'frostmarch'); await still(); r = await txt('.wmp-card'); check('an open one has its climate and a way there', /Frostmarch/.test(r) && !!(await page.$('.wmp-card button.btn')), r);
  await page.click('.wmp-x'); await sleep(200); const c2 = await (await page.$('#wmp-cv')).boundingBox(); await page.mouse.click(c2.x + c2.width / 2, c2.y + c2.height / 2); await sleep(300); check('a tap on its name opens it again', /Frostmarch/.test(await txt('.wmp-card')) || !!(await page.$('.wmp-card')), await txt('.wmp-card'));
  await go('gateway'); await until(() => S(() => !!document.querySelector('#wgp-t-regions')), 15000); await page.click('#wgp-t-regions'); await sleep(300); await page.click('.wgp-tb [data-wg="map"][data-id="ashen"]'); await until(() => S(() => window.__game.S.view === 'greatmap')); await sleep(500); const as = L.find(q => q.id === 'ashen'), va = await still(); check('the World Gateway page opens the map at the region chosen there', Math.abs(va.x - as.x) < 5 && Math.abs(va.y - as.y) < 60 && /Ashen Wastes/.test(await txt('.wmp-card')), [va, as]);

  /* where it is found: not in the menu, a tab on four pages, and the row it was opened from */
  await page.click('.wmp-x'); await sleep(200); check('it is not in the menu', !(await page.$('.nav [data-v="greatmap"]')) && !!(await page.$('.nav [data-v="world"]')));
  const row = () => S(() => [...document.querySelectorAll('.map-tabs .stab')].slice(0, 4).map(b => b.firstChild.textContent.trim() + (b.classList.contains('on') ? '*' : '')).join('|')), cur = () => S(() => [...document.querySelectorAll('.nav [data-v][aria-current]')].map(b => b.dataset.v).join());
  for (const [v, l] of [['world', 'The World'], ['trade', 'Trade'], ['airroutes', 'Air routes']]) {
    await go(v); await until(() => page.$('.map-tabs')); check(`${v}: The Great Map is its second tab`, await row() === `${l}*|The Great Map`, await row()); await shot('tab-' + v);
    await page.click('.map-tabs [data-v="greatmap"]'); await until(() => page.$('#wmp-cv')); check(`${v}: the tab opens the map, with the same row`, await S(() => window.__game.S.view) === 'greatmap' && await row() === `${l}|The Great Map*`, await row()); if (v !== 'airroutes') check(`${v}: the menu marks the page it came from`, await cur() === v, await cur());
    await page.click(`.map-tabs [data-v="${v}"]`); check(`${v}: and the first tab goes back`, await until(() => S(v => window.__game.S.view === v, v))); }
  /* the map page has its tabs once a nation has settled */
  await go('map'); const land = await S(() => { const M = window.__game.MAP, T = window.EDICTUM_PROBE.air().territory(), L = []; for (let c = 0; c < M.N; c += 53) if (M.T[c] >= 2 && M.T[c] <= 3 && T.owner[c] < 0) L.push(c); return L.slice(0, 20); });
  for (const c of land) { await S(c => { window.__game.S.mapPick = c; window.__game.render(); }, c); await page.click('[data-act="settle"]', { timeout: 2000 }).catch(() => {}); if (await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 2000)) break; }
  check('the nation has settled', await S(() => (window.__game.S.nation.cities || []).length > 0));
  await go('trade'); check('trade: its own tabs stand under the row', await S(() => { const a = document.querySelector('.map-tabs'), b = document.getElementById('trv-tabs'); return !!a && !!b && a.getBoundingClientRect().bottom <= b.getBoundingClientRect().top; })); await shot('trade-settled');
  await go('map'); await until(() => page.$('.map-tabs')); check('the map page: between World map and Expeditions', await row() === 'World map*|The Great Map|Expeditions|Atlas', await row()); await shot('tab-map');
  await page.click('.map-tabs [data-v="greatmap"]'); await until(() => page.$('#wmp-cv')); check('and the map page’s row stays on the Great Map', await row() === 'World map|The Great Map*|Expeditions|Atlas' && await cur() === 'map', [await row(), await cur()]); await shot('row-map');

  /* flights */
  await S(() => { const W = window.EDICTUM_PROBE.gateway(), G = window.__game, now = Date.now(), me = G.myId(); const V = W.wgNorm(me + '_aaaaaa1', { k: 'fly', a: me, an: 'Karveth', ra: 'meridian', b: 'anna', bn: 'Skarholm', rb: 'frostmarch', p: [me, 'anna'], r: ['meridian', 'frostmarch'], t: now, x: now + 1e8, at: now, st: 'active', ca: 9000, cb: 9000, tr: {}, g: {}, sy: {}, fl: {}, al: {}, sh: {}, gb: {} }); W.WG.docs.set(V.id, V); W.wgChanged(); }); r = await S(() => window.EDICTUM_PROBE.greatmap().wmFlights(Date.now()).map(f => [f.id, f.mine])); check('a link is drawn as a flight of one’s own', r.length === 1 && r[0][1] === true, r); await page.click('[data-wm="all"]'); await still(); await sleep(300); await shot('flight'); r = await S(() => { const u = window.EDICTUM_PROBE.greatmap().mod().spots().find(s => s.k === 'fly'); return u && { x: u.x, y: u.y }; }); check('its aircraft can be tapped', !!r); if (r) { const c = await (await page.$('#wmp-cv')).boundingBox(); const p = await S(() => { const u = window.EDICTUM_PROBE.greatmap().mod().spots().find(s => s.k === 'fly'); return { x: u.x, y: u.y }; }); await page.mouse.click(c.x + p.x, c.y + p.y); await sleep(300); check('and tells who flies', /Karveth and Skarholm/.test(await txt('.wmp-card')), await txt('.wmp-card')); }

  /* keys, full screen */
  await page.focus('#wmp-cv'); const k0 = await still(); await page.keyboard.press('+'); const k1 = await still(); check('the plus key zooms', k1.z > k0.z, [k0.z, k1.z]); await page.keyboard.press('ArrowRight'); const k2 = await still(); check('an arrow key moves it', Math.abs(k2.x - k1.x) > 1, [k1, k2]); await page.keyboard.press('0'); check('zero shows the whole world', Math.abs((await still()).z - k0.z) < 0.02);
  await page.click('[data-wm="full"]'); await sleep(400); check('full screen', await S(() => { const q = document.querySelector('.wmp-box').getBoundingClientRect(); return q.width >= innerWidth - 1 && q.height >= innerHeight - 1; })); await page.click('[data-wm="full"]'); await sleep(300); check('and back', await S(() => document.querySelector('.wmp-box').getBoundingClientRect().width < innerWidth - 100));
  await page.click('.wmp-list summary'); await sleep(200); r = await txt('.wmp-list'); check('the regions as a list, with how far each is', /You are here/.test(r) && /Not open yet/.test(r) && /\d{3} hexes|\d{3}/.test(r), r.slice(0, 200));

  /* a phone, the dark */
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(500); check('nothing wider than a phone', await S(() => document.documentElement.scrollWidth <= innerWidth + 1), await S(() => document.documentElement.scrollWidth)); await page.click('[data-wm="home"]').catch(() => {}); await still(); await drawn(); await shot('phone'); await page.setViewportSize({ width: 1280, height: 900 }); await S(() => { document.documentElement.dataset.theme = 'dark'; window.__game.render(); }); await sleep(400); await page.click('[data-wm="home"]'); await still(); check('the dark picture comes in', await drawn()); await shot('dark');
  check('no page errors', errors.length === 0, errors);
} catch (e) { console.log('FAIL', e && e.stack || e); failed++; await shot('failed').catch(() => {}); } finally { await browser.close(); server.close(); }
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
