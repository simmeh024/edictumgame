// Settings › Numbers and units (31 December 2026; docs/numbers-units.md), driven in a browser: the tab after Accessibility;
// a quick set, Undo and Reset; each choice on the sample and on the Nation, Cities, Statistics and Map pages; edicts, the
// player's own words and the fields left as they are; the browser's suggestion, offered and never applied by itself; a
// waiting time as a clock time; the full number under the pointer; the choices kept over a reload and with the nation for
// another device; the same on a French and a Spanish page; in light and dark, on a desktop and a phone.
//   python3 build.py
//   node test/numbers-units-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = process.env.PUB_DIR ? path.resolve(process.env.PUB_DIR) : path.join(ROOT, 'public');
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
const errors = [];
/* four pages at once: the English one, one each for French and Spanish, and one that visits the whole game, with the same nation */
async function open(storageState) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', locale: 'en-US', ...(storageState ? { storageState } : {}) }), page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
  return { ctx, page };
}

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
function tools(page) {
  const S = (f, a) => page.evaluate(f, a);
  const put = (fn, arg) => page.evaluate(([src, arg]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), arg); G.S.nation = n; G.render(); }, [fn.toString(), arg]);
  const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v.split('/')[0], v)); await sleep(500); };
  const text = sel => S(sel => ((document.querySelector(sel) || {}).textContent || '').replace(/[ \u00a0]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim(), sel);
  const pv = () => S(() => Object.fromEntries([...document.querySelectorAll('#set-nu-preview,#set-fmu-preview')].flatMap(c => [...c.querySelectorAll('.fmu-pv div')]).map(d => [d.querySelector('dt').textContent.trim(), d.querySelector('dd').textContent.replace(/\u00a0/g, ' ').trim()])));
  const settings = async () => { await go('settings/numbers'); if (!await until(() => page.locator('#set-fmt').isVisible())) throw new Error('the Numbers and units tab does not show'); };
  const pick = async (k, v) => { await page.click(`#fmt-${k}-${v}`); await sleep(120); };
  const kept = () => S(() => JSON.parse(localStorage.getItem('statehood.fmt') || '{}'));
  const shot = async (name, sel) => { const l = sel ? page.locator(sel).first() : page; await l.screenshot({ path: path.join(OUT, name + '.png'), ...(sel ? {} : { fullPage: true }) }).catch(e => console.log('no picture ' + name + ': ' + e.message.split('\n')[0])); };
  const noX = () => S(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  return { S, put, go, text, pv, settings, pick, kept, shot, noX };
}

const W = Object.fromEntries([['fr', { t: 'Nombres et unités', w: /1,17 milliard d’habitants/, eu: /1,17 milliard d’habitants/, eul: '4.120.500 km²', s: /1,17 Md d’habitants/, own: '4 120 500 km²', day: /31 déc\. 2026/, cur: /couronnes/, mw: /23,60 billions/, ms: /23,6 Bn/ }], ['es', { t: 'Números y unidades', w: /1\.17 mil millones de personas/, eu: /1,17 mil millones de personas/, eul: '4.120.500 km²', s: /1,1[67]\d M de personas/, own: '4,120,500 km²', day: /31 dic\.? 2026/, cur: /coronas/, mw: /23\.60 billones/, ms: /23\.6 B/ }]]);
/* the same on a page in French or Spanish */
async function language(l, state) {
  const { ctx, page } = await open(state), { S, text, settings, pick, shot } = tools(page), w = W[l];

  await page.addInitScript(l => localStorage.setItem('statehood.lang.v1', l), l); await page.goto(BASE); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await settings(); await sleep(400);
  const vals = async () => Object.values(await S(() => [...document.querySelectorAll('#set-fmu-preview dd')].map(d => d.textContent.replace(/\u00a0/g, ' ').replace(/\u202f/g, ' ').trim())));
  const a = await vals();
  check(`${l}: the tab in its language, with that language’s own numbers`, (await text('#sg-tab-numbers .sg-tl')) === w.t && w.w.test(a[0]) && a[2] === w.own, [await text('#sg-tab-numbers .sg-tl'), a]);
  check(`${l}: no American names or month first to choose`, !(await page.$('#fmt-nm-us')) && !(await page.$('#fmt-d-us')));
  check(`${l}: the samples are in its language, each in its own style`, w.day.test(await text('#fmt-d-gb')) && w.cur.test(await text('#fmt-cu-n')) && w.mw.test(await text('#fmt-m-w')) && w.ms.test(await text('#fmt-m-s')), await Promise.all(['#fmt-d-gb', '#fmt-cu-n', '#fmt-m-w', '#fmt-m-s'].map(text)));
  await pick('sp', 'eu'); await pick('d', 'iso'); const b = await vals();
  check(`${l}: points and commas, and a date by the year`, w.eu.test(b[0]) && b[2] === w.eul && /^\d{4}-\d\d-\d\d$/.test(b[6]), b);
  await pick('sp', l === 'fr' ? 'sp' : 'us'); await pick('n', 's'); const c = await vals();
  check(`${l}: short amounts inside a translated sentence`, w.s.test(c[0]), c);
  await shot('numbers-units-' + l);
  await page.click('#sg-p-numbers [data-act="sg-reset"]'); await sleep(300);
  check(`${l}: Reset gives the language’s own numbers back, everywhere`, JSON.stringify((await vals()).slice(0, 7)) === JSON.stringify(a.slice(0, 7)), await vals());
  await ctx.close();
}

const VIEWS = ['nation', 'issues', 'map', 'cities', 'diplomacy', 'intel', 'trade', 'government', 'games', 'museum', 'achievements', 'passport', 'census', 'stats', 'region', 'dispatch', 'assembly', 'world', 'space', 'messages', 'customise', 'help'];
/* every page of the game with everything written another way */
async function everywhere(state) {
  const { ctx, page } = await open(state), { S, go } = tools(page);
  await page.addInitScript(o => localStorage.setItem('statehood.fmt', JSON.stringify(o)), { nm: 'eu', sp: 'ch', d: 'iso', c: '12', u: 'mi', t: 'f', r: 'in' });
  await page.goto(BASE); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await sleep(1500);
  const bad = {};
  for (const v of VIEWS) {
    await go(v); await sleep(500);
    const t = await S(() => { const N = window.EDICTUM_PROBE.fmu(), out = []; const w = document.createTreeWalker(document.getElementById('app') || document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.parentElement || !n.parentElement.checkVisibility()) continue; const s = n.nodeValue; if (/sheep/.test(s)) continue; if (/\d{1,3}(,\d{3})+(?!\d)/.test(s) || /\d[ \u00a0](trillion|quadrillion)|\d[ \u00a0]km\b|\d[ \u00a0]?°C|\b\d{1,2} (Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}|\b(1[3-9]|2[0-3]):\d\d UTC/.test(s)) if (!n.parentElement.closest('[data-no-tr],.edc-q,.issue-lede,.issue-q,.issue-title,.opt-b,.ws-letter,.fmu-no,svg.cu-note,svg.cu-coin')) out.push(s.trim().slice(0, 90)); } return out; });
    if (t.length) bad[v] = t.slice(0, 6);
  }
  check('no American amount, date, kilometre or 24-hour UTC time is left on any page of the game', !Object.keys(bad).length, bad);
  await ctx.close();
}

const { ctx, page } = await open(), { S, put, go, text, pv, settings, pick, kept, shot, noX } = tools(page);
async function english() {
  /* ── the tab ── */
  await settings();
  const tabs = await S(() => [...document.querySelectorAll('.sg-tab')].map(b => b.id));
  check('the tab stands right after Accessibility', tabs.indexOf('sg-tab-numbers') === tabs.indexOf('sg-tab-access') + 1 && tabs.includes('sg-tab-access'), tabs);
  check('Display no longer has the card', !(await page.$('#sg-p-display #set-fmt')) && !!(await page.$('#sg-p-numbers #set-fmt')));
  const p0 = await pv();
  check('it starts American: names, separators, the day first, 24 hours, kilometres, Celsius', /1\.17 billion people/.test(p0.Population) && /trillion/.test(p0['Economic output']) && p0.Land === '4,120,500 km²' && /27 Oct 2026/.test(p0.Founded) && /^\d\d:\d\d$/.test(p0.Now) && /12\.4 °C, with 640 mm/.test(p0.Climate) && /^ready in 3 h 20 min/.test(p0['The Farm']), p0);
  check('and nothing is being rewritten', await S(() => window.EDICTUM_PROBE.fmu().X.on === false && !window.EDICTUM_PROBE.fmu().X.mo));
  await shot('numbers-units-start');

  /* ── a suggestion, never applied by itself ── */
  check('an American browser is offered American dates, clock and measures', /American English/.test(await text('#set-fmu-sug')) && /Dec 31, 2026/.test(await text('#set-fmu-sug')) && (await kept()).d === undefined, await text('#set-fmu-sug'));
  await page.click('#fmu-use'); await sleep(200);
  const pa = await pv();
  check('taken, it is written that way at once', pa.Founded === 'Oct 27, 2026' && /[AP]M$/.test(pa.Now) && /sq mi$/.test(pa.Land) && /°F, with 25\.2 inches of rain a year/.test(pa.Climate) && /52 miles away/.test(pa['The nearest town']), pa);
  check('and is no longer offered', !(await page.$('#set-fmu-sug')));
  check('the American quick set shows as chosen', await S(() => document.getElementById('fmu-pre-us').getAttribute('aria-pressed') === 'true'));

  /* ── quick sets, Undo, Reset ── */
  await page.click('#fmu-pre-eu'); await sleep(200);
  const pe = await pv();
  check('European: milliard, points and commas, the day first, 24 hours', /1,17 milliard people/.test(pe.Population) && /billion/.test(pe['Economic output']) && pe.Land === '4.120.500 km²' && pe.Founded === '27 Oct 2026' && /12,4 °C/.test(pe.Climate), pe);
  check('Undo is offered', await until(() => S(() => /Undo/.test(document.getElementById('toast')?.textContent || ''))));
  await page.click('#toast [data-act="sg-undo"]'); await sleep(250);
  check('and puts the American set back', (await pv()).Founded === 'Oct 27, 2026', await pv());
  await page.click('#fmu-pre-in'); await sleep(200);
  const pi = await pv();
  check('Indian: crore, and the groups as they are said', /117 crore people/.test(pi.Population) && pi.Land === '41,20,500 km²' && /lakh crore/.test(pi['Economic output']), pi);
  await page.click('#sg-p-numbers [data-act="sg-reset"]'); await sleep(250);
  check('Reset this tab puts everything back as it started', JSON.stringify(await pv()) === JSON.stringify({ ...p0, Now: (await pv()).Now, 'The Farm': (await pv())['The Farm'] }) && await S(() => window.EDICTUM_PROBE.fmu().pack(window.EDICTUM_PROBE.fmu().P)) === 'std', await pv());

  /* ── each choice of its own ── */
  await pick('n', 's'); check('short', /1\.17B people/.test((await pv()).Population) && /1\.25B people/.test((await pv())['Next city']), await pv());
  await pick('n', 'f'); check('in full', /1,169,4\d\d,\d\d\d people|1,169,400,000 people/.test((await pv()).Population) && /1,250,000,000 people/.test((await pv())['Next city']), await pv());
  await pick('n', 'p'); check('powers of ten', /1\.17 × 10⁹ people/.test((await pv()).Population) && /2\.36 × 10¹³/.test((await pv())['Economic output']), await pv());
  await pick('m', 's'); check('money in a style of its own', /1\.17 × 10⁹ people/.test((await pv()).Population) && /23\.6T/.test((await pv())['Economic output']), await pv());
  await pick('m', ''); await pick('n', 'w'); await pick('dc', '3'); check('three decimals', /1\.169 billion people/.test((await pv()).Population), await pv());
  await pick('dc', 'a'); await pick('cu', 's'); const pc = await pv(); check('money by its symbol', !/crowns|dollars/i.test(pc['Economic output']) && pc['Economic output'] !== p0['Economic output'] && /23\.60 trillion/.test(pc['Economic output']), pc);
  await pick('cu', 'n'); await pick('d', 'iso'); check('the date as 2026-10-27', (await pv()).Founded === '2026-10-27');
  await pick('d', 'gb'); await pick('w', 'c'); check('a wait as a time of day', /^ready at \d\d:\d\d/.test((await pv())['The Farm']), await pv());
  await pick('w', 'b'); check('or both', /^ready in 3 h (20|19) min \(\d\d:\d\d.*\)/.test((await pv())['The Farm']), await pv());
  check('the buttons keep their own samples', /1\.234,56/.test(await text('#fmt-sp-eu')) && /1,234\.56/.test(await text('#fmt-sp-us')) && /Dec 31, 2026/.test(await text('#fmt-d-us')));
  await pick('w', 'd');

  /* ── the pages of the game, and what is left alone ── */
  await page.click('#fmu-pre-eu'); await sleep(200);
  await go('nation');
  const own = await S(() => { const out = [], w = document.createTreeWalker(document.getElementById('app') || document.body, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (/sheep/.test(n.nodeValue)) out.push(n.nodeValue.trim()); return out; });
  check('the motto keeps the player’s own words, wherever the page shows it', own.length > 1 && own.every(t => /1,234\.5 sheep on 31 Dec 2026/.test(t)), own);
  check('the population on the Nation page is written the same way', /1,1[67] milliard/.test(await text('#app')));
  await shot('numbers-units-nation-european');
  check('a field keeps the number the game reads', await S(() => [...document.querySelectorAll('input[type="number"]')].every(i => !/,/.test(i.value))));

  /* ── the full number under the pointer ── */
  await settings();
  const at = await S(() => { const dd = document.querySelector('#set-fmu-preview dd'), r = document.createRange(); r.setStart(dd.firstChild, 0); r.setEnd(dd.firstChild, 4); const b = r.getBoundingClientRect(); dd.scrollIntoView({ block: 'center' }); const c = r.getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; });
  await page.mouse.move(at[0] - 3, at[1]); await page.mouse.move(at[0], at[1]);
  check('rest the pointer on a rounded number: the full one', await until(() => S(() => { const e = document.querySelector('.fmu-tip'); return e && !e.hidden && /^1\.169\.(399|400)\.\d{3}$/.test(e.textContent); })), await text('.fmu-tip'));
  await page.keyboard.press('Escape'); check('Escape closes it', await S(() => document.querySelector('.fmu-tip').hidden));
  await S(() => { const c = document.querySelector('[data-fmu="tp"]'); c.scrollIntoView({ block: 'center' }); c.click(); }); await sleep(150);
  await page.mouse.move(at[0] + 60, at[1] + 60); await S(() => document.querySelector('#set-fmu-preview dd').scrollIntoView({ block: 'center' }));
  await page.mouse.move(at[0] - 3, at[1]); await page.mouse.move(at[0], at[1]); await sleep(700);
  check('switched off it stays away', await S(() => document.querySelector('.fmu-tip').hidden));

  /* ── kept ── */
  await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await settings();
  check('after a reload they are as they were', /1,17 milliard people/.test((await pv()).Population) && (await kept()).tp === '0', await pv());
  check('and this device alone keeps them', await S(() => !(window.__game.S.nation.dmx || {}).nu && document.getElementById('fmu-sy-0').getAttribute('aria-pressed') === 'true'));
  await page.click('#fmu-sy-1'); await until(() => S(() => !!(window.__game.S.nation.dmx || {}).nu));
  check('asked to, the nation keeps them for the other devices', await S(() => window.__game.S.nation.dmx.nu) === 'nm=eu;sp=eu;tp=0', await S(() => (window.__game.S.nation.dmx || {}).nu));
  await S(() => { localStorage.removeItem('statehood.fmt'); localStorage.removeItem('statehood.fmtsync'); });
  await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await settings();
  check('a device with no choice of its own follows them', /1,17 milliard people/.test((await pv()).Population), await pv());
  await page.click('#fmu-sy-0'); await sleep(200);

  /* ── the first page a visitor sees, dark, a phone ── */
  await page.emulateMedia({ colorScheme: 'dark' }); await sleep(400); await shot('numbers-units-dark');
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(500);
  if (!(await page.locator('#set-fmt').isVisible())) { await page.click('#sg-tab-numbers'); await sleep(300); }
  check('a phone shows the tab without scrolling sideways', await noX()); await shot('numbers-units-phone-dark');
  await page.setViewportSize({ width: 1280, height: 900 }); await page.emulateMedia({ colorScheme: 'light' }); await sleep(300);
}
try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Ledgermark');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  page.setDefaultTimeout(8000);
  await put(n => { delete n.onb; });
  await go('map');
  await S(() => { for (const a of ['map-suggest', 'settle']) { const b = document.createElement('button'); b.dataset.act = a; document.body.appendChild(b); b.click(); b.remove(); } });
  await until(() => S(() => (window.__game.S.nation.cities || []).length > 0));
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  await put((n, now) => { n.pop = 1169.4; n.popAt = now; n.founded = Date.UTC(2026, 9, 27, 12); n.motto = 'We counted 1,234.5 sheep on 31 Dec 2026'; n.stock = { food: 6000, timber: 6000, iron: 6000, oil: 6000, goods: 6000 }; n.stockAt = now; });

  const state = await ctx.storageState({ indexedDB: true });
  await Promise.all([english(), language('fr', state), language('es', state), everywhere(state)]);
  check('no errors on the page', !errors.length, errors.slice(0, 5));
} catch (e) { console.log('FAIL stopped: ' + (e.stack || e)); failed++; await shot('numbers-units-stopped'); }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
