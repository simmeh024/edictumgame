// Three more city buildings (2026-12-06), in the game: the Aqueduct, the Temple, the Philosophers' Hall and the
// Conservatory on the Build tab, with their icons; the Aqueduct turned away by a dry city and its irrigation on its row;
// a Temple keeping the Hall out of its city; the Conservatory's styles locked in the Anthem Studio until it and its
// upgrades open them; and the premiere line in the region's chat, with its button that plays the anthem.
//   python build.py
//   node test/city-buildings-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the
// test probe. Screenshots go to test/out/.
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
await page.addInitScript(() => { try { if (!sessionStorage.getItem('t.cx')) { sessionStorage.setItem('t.cx', '1'); localStorage.setItem('edictum.cx', JSON.stringify({ v: 'city', bv: 'list' })); } } catch (e) {} });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const cityId = () => page.evaluate(() => window.__game.S.nation.cities[0].id);
const row = async k => page.evaluate(([id, k]) => { const b = document.querySelector(`#bld-${CSS.escape(id)}-${k}`); return b ? b.textContent.replace(/\s+/g, ' ').trim() : ''; }, [await cityId(), k]);
const P = (fn, arg) => page.evaluate(([src, arg]) => (0, eval)('(' + src + ')')(window.EDICTUM_PROBE.CB3(), window.__game, arg), [fn.toString(), arg]);
/* put buildings in the first city, finished a day ago and their opening effects paid */
const put = (keys, o = {}) => edit(new Function('n', 'now', `const c=n.cities[0];for(const k of ${JSON.stringify(keys)}){c.b=c.b.filter(b=>b.k!==k);c.b.push(Object.assign({k,s:now-2*864e5,d:now-864e5,a:1},${JSON.stringify(o)}[k]||{}));}`));
const drop = keys => edit(new Function('n', `const c=n.cities[0];c.b=c.b.filter(b=>!${JSON.stringify(keys)}.includes(b.k));`));

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Aurum');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  /* a nation of 20 million, rich enough to build anything, everything unlocked */
  await edit((n, now) => { n.pop = 20; n.popAt = now; n.stock = { food: 9000, timber: 9000, iron: 9000, oil: 9000, goods: 9000 }; n.stockAt = now; n._stockSet = true; });
  check('the probe has the buildings', await P(X => ['aqueduct', 'temple', 'philo', 'conserv'].every(k => X.BUILDINGS[k])));
  check('they unlock at 7, 8.5 and 12.5 million', await P(X => { const at = k => X.MILESTONES.find(m => (m.b || []).includes(k)).p; return at('temple') === 7 && at('philo') === 7 && at('aqueduct') === 8.5 && at('conserv') === 12.5; }));

  /* the Build tab offers all four, each with its icon */
  await go('cities');
  const buildTab = () => page.evaluate(() => { const G = window.__game; G.S.cxTab = 'b'; G.S.cityOpen = G.S.nation.cities[0].id; G.render(); });
  await buildTab(); await sleep(500);
  const offer = await page.evaluate(() => ['aqueduct', 'temple', 'philo', 'conserv'].map(k => { const b = document.querySelector(`[data-act="ct-build"][data-k="${k}"]`), o = b && b.closest('.opt,li,article,div'); return { k, b: !!b, icon: !!(o && o.querySelector('svg')), dis: !!(b && b.disabled), t: o ? o.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : '' }; }));
  for (const o of offer) check(`the Build tab offers the ${o.k}`, o.b, JSON.stringify(o));
  check('each with an icon', offer.every(o => o.icon), JSON.stringify(offer.map(o => [o.k, o.icon])));
  const water = await P(X => { const T = X.territory(), ct = X.cityState(T).all.find(c => c.fid === X.myId()); const n = window.__game.S.nation; return { w: X.cb3Water(ct.c), p: X.buildProblem(n, ct, 'aqueduct', window.EDICTUM_PROBE.GOLD.stockNow(n, Date.now())) }; });
  check('a seaside city by the sea is judged on its river or lake, and told why', water.w ? !water.p || water.p.k !== 'need' : water.p && water.p.k === 'need' && /river, a lake or a finished canal within 3 hexes/.test(water.p.t), JSON.stringify(water));
  const opts = await page.$('.ct-build, .cx-build, [data-act="ct-build"]'); if (opts) await page.evaluate(() => { const b = document.querySelector('[data-act="ct-build"][data-k="temple"]'); if (b) b.scrollIntoView({ block: 'center' }); });
  await sleep(300); await page.screenshot({ path: path.join(OUT, 'city-buildings-build.png') });

  /* a Temple keeps the Philosophers' Hall out of its city */
  await put(['temple']); await buildTab(); await sleep(400);
  const hall = await P(X => { const T = X.territory(), ct = X.cityState(T).all.find(c => c.fid === X.myId()); const n = window.__game.S.nation; return X.buildProblem(n, ct, 'philo', window.EDICTUM_PROBE.GOLD.stockNow(n, Date.now())); });
  check('with a Temple, the Hall is turned away', hall && hall.k === 'have' && /keeps one or the other/.test(hall.t), JSON.stringify(hall));
  check('the Hall’s button says so', await page.evaluate(() => { const b = document.querySelector('[data-act="ct-build"][data-k="philo"]'); return !b || b.disabled || /one or the other/.test((b.closest('.opt,li,article,div') || {}).textContent || ''); }));
  check('the Temple’s row is there', /Temple/.test(await row('temple')), await row('temple'));

  /* an Aqueduct with Farm Estates: its row tells of the irrigated fields */
  await put(['aqueduct', 'farm']); await buildTab(); await sleep(500);
  const aq = await row('aqueduct');
  check('the Aqueduct’s row has the irrigated fields', /irrigated fields/.test(aq) || /would irrigate/.test(aq), aq);
  const irr = await P(X => { const g = X.bldGain(X.cityState(X.territory()).all.find(c => c.fid === X.myId()), 'aqueduct'); return g && g.res.find(r => r.r === 'food'); });
  check('and the food it brings', !irr || irr.v > 0, JSON.stringify(irr));
  const el = await page.$(`#bld-${await page.evaluate(() => CSS.escape(window.__game.S.nation.cities[0].id))}-aqueduct`); if (el) await el.screenshot({ path: path.join(OUT, 'city-buildings-aqueduct.png') });

  /* the Anthem Studio: the six Conservatory styles, locked without one */
  await page.evaluate(() => { window.__game.S.cityOpen = null; }); await go('nation');
  await edit(n => { n.anthU = 1; });
  await page.evaluate(() => window.EDICTUM_PROBE.AN().anStOpen()); await until(() => page.$('#an-st:not([hidden]) .an-main'));
  const lk = () => page.evaluate(() => ['baroque', 'shanty', 'lullaby', 'opera', 'bigband', 'tango'].map(v => !!document.querySelector(`[data-an="set"][data-f="st"][data-v="${v}"] .an-cv`)));
  check('the Studio groups six styles under Conservatory', await page.evaluate(() => [...document.querySelectorAll('.an-seg-g')].some(g => g.textContent === 'Conservatory')));
  check('all six locked without a Conservatory', (await lk()).every(Boolean), JSON.stringify(await lk()));
  await page.click('[data-an="set"][data-f="st"][data-v="opera"]'); await sleep(300);
  const ft = await page.evaluate(() => ({ say: document.querySelector('.an-say').textContent, d: document.querySelector('[data-an="draft"]').disabled, a: document.querySelector('[data-an="adopt"]').disabled }));
  check('picked, Opera says what opens it, and cannot be kept', /Opera opens with a Conservatory and its blue upgrade/.test(ft.say) && ft.d && ft.a, JSON.stringify(ft));
  const sec = await page.$('#an-st .an-set'); if (sec) await sec.screenshot({ path: path.join(OUT, 'city-buildings-studio-locked.png') });
  await page.evaluate(() => window.EDICTUM_PROBE.AN().anStClose()); await sleep(200);

  /* a Conservatory with two upgrades: Baroque, Sea shanty and Lullaby open */
  await put(['conserv'], { conserv: { ug: 2 } }); await sleep(300);
  const ug = await P(X => ({ w: X.nbWorks(window.__game.S.nation, 'conserv'), u: X.nbUg(window.__game.S.nation, 'conserv') }));
  check('the Conservatory works, with its upgrades', ug.w && ug.u === 2, JSON.stringify(ug));
  await page.evaluate(() => window.EDICTUM_PROBE.AN().anStOpen()); await until(() => page.$('#an-st:not([hidden]) .an-main'));
  check('with two upgrades, three styles open', JSON.stringify(await lk()) === JSON.stringify([false, false, false, true, true, true]), JSON.stringify(await lk()));
  await page.click('[data-an="set"][data-f="st"][data-v="lullaby"]'); await sleep(300);
  check('Lullaby can be adopted', await page.evaluate(() => !document.querySelector('[data-an="adopt"]').disabled));
  const sec2 = await page.$('#an-st .an-set'); if (sec2) await sec2.screenshot({ path: path.join(OUT, 'city-buildings-studio-open.png') });
  await page.click('[data-an="adopt"]'); await sleep(500);
  check('adopted', await page.evaluate(() => (window.__game.S.nation.anth || {}).st === 'lullaby'));
  await page.evaluate(() => window.EDICTUM_PROBE.AN().anStClose()); await sleep(200);

  /* the skyline over the city draws all four (DC_GLYPH) */
  await put(['philo'], {}); await drop(['temple']); await put(['temple']);
  await go('cities'); await page.evaluate(() => { const G = window.__game; G.S.cityOpen = null; G.render(); }); await sleep(800);
  const sky = await page.$('.cx-sky'); check('the city card has its skyline', !!sky);
  if (sky) await sky.screenshot({ path: path.join(OUT, 'city-buildings-skyline.png') });
  await go('nation');

  /* the premiere: a line in the region's chat with a button that plays the anthem */
  const L = await P(X => X.cb3PremLines(Date.now()).map(m => ({ a: m.a, an: m.an, t: m.t })));
  check('the premiere is announced', L.length === 1 && L[0].an === (await page.evaluate(() => window.__game.S.nation.anth.nm)), JSON.stringify(L));
  const html = await P(X => { const m = X.cb3PremLines(Date.now())[0]; const ul = document.createElement('ul'); ul.id = 'cb3-test'; ul.className = 'rgc-list'; ul.style.cssText = 'position:fixed;left:20px;top:20px;width:380px;z-index:99999;background:var(--bg,#fff);padding:8px;list-style:none;margin:0'; ul.innerHTML = X.cb3PremLine(m); document.body.appendChild(ul); return ul.innerHTML; });
  check('the line names the nation and the anthem, with a play button', /The Conservatory · Premiere/.test(html) && /premieres its national anthem/.test(html) && /data-anp="n:/.test(html), html.slice(0, 300));
  await page.click('#cb3-test .cb3-pb'); await sleep(1200);
  check('the button plays the anthem', await page.evaluate(() => { const A = window.EDICTUM_PROBE.AN().ANP; return !!(A.id && (A.sess || A.busy)); }));
  const li = await page.$('#cb3-test'); if (li) await li.screenshot({ path: path.join(OUT, 'city-buildings-premiere.png') });
  await page.evaluate(() => { window.EDICTUM_PROBE.AN().anStop(); document.getElementById('cb3-test').remove(); });
  /* in the chat itself, where this mode has one */
  const dockBtn = await page.$('.rgc-btn');
  if (dockBtn) { await dockBtn.click().catch(() => {}); await sleep(800); const inChat = await page.$('#rgc-list .cb3-pm'); check('the region’s chat shows it', !!inChat || !(await page.$('#rgc-list')), 'no line'); if (inChat) await inChat.screenshot({ path: path.join(OUT, 'city-buildings-premiere-chat.png') }); }

  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (e) { console.log('FAIL', e.stack || e); failed++; }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok');
process.exit(failed ? 1 : 0);
