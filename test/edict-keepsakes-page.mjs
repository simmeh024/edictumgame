// Keepsakes (1 January 2027, docs/edict-keepsakes.md), driven in a browser: an edict says that every answer brings a piece,
// the result shows it with Use it, each of the four kinds is worn where its kind is seen, Customise lists the locked ones
// with their edict, and a reload keeps them.
//   python3 build.py
//   node test/edict-keepsakes-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { vote } from './vote.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' }), page = await ctx.newPage(), errors = [];
page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; window.EDICTUM_GUIDE_OFF = true; window.EDICTUM_NO_CRISIS = true; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 9000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }
const S = (f, a) => page.evaluate(f, a);
const edit = (fn, a) => page.evaluate(([src, a]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), a, G); G.commit(n); G.render(); }, [fn.toString(), a]);
const go = async v => { await S(v => { location.hash = '#' + v; }, v); await until(() => S(v => window.__game.S.view === v, v)); await sleep(400); };
const shot = async (n, full) => { await sleep(900); return page.screenshot({ path: path.join(OUT, 'keepsakes-' + n + '.png'), fullPage: !!full }); };
const ready = () => page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.KS);
const open = async id => { await S(() => { window.__game.S.result = null; }); await edit((n, now, id) => { n.inbox = [{ id, at: now - 6e5 }]; n.issueClock = now - 6e4; }, id); await go('edicts'); await S(id => { const b = document.querySelector(`.issue-card[data-id="${id}"]`); if (b) b.click(); }, id); return until(() => page.$('.paper.edict .ed-ttl h1')); };
const fits = () => S(() => document.documentElement.scrollWidth <= innerWidth);

try {
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.fill('#d-name', 'Karveth'); await page.click('#found-btn'); await ready();
  await edit(n => { delete n.onb; }); await go('map');
  await S(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => S(() => (window.__game.S.nation.cities || []).length > 0));
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  const K = await S(() => { const { KS, KS_OF, UNLOCKS } = window.EDICTUM_PROBE.KS(); return { of: KS_OF, n: Object.fromEntries(Object.keys(KS).map(u => [u, UNLOCKS[u].n])), k: Object.fromEntries(Object.keys(KS).map(u => [u, KS[u].k])) }; });
  check('a hundred edicts and three hundred pieces', Object.keys(K.of).length === 100 && Object.keys(K.n).length === 300);

  /* one of each kind, by a vote: the line on the edict, the card on the result, Use it */
  const KIND = { t: ['t', 'Epithet'], s: ['st', 'Decree stamp'], p: ['p', 'Banner pattern'], n: ['pn', 'Marker over your capital'] };
  for (const [id, o] of [['pizza', 0], ['hats', 0], ['spreadsheet', 1], ['balloon-commute', 2]]) {
    const u = K.of[id][o], kd = K.k[u];
    await open(id); const h = await S(() => document.querySelector('.ks-hint')?.textContent || '');
    check(`${id}: the edict says every answer brings a keepsake, not which`, /Every answer also brings a keepsake for Customise, each its own\./.test(h) && !K.of[id].some(v => h.includes(K.n[v])), h);
    if (id === 'pizza') await shot('edict');
    await vote(page, id, o); await until(() => page.$('#ks-got'));
    const c = await S(() => document.querySelector('#ks-got')?.textContent.replace(/\s+/g, ' ') || ''), all = await S(() => document.querySelector('.paper.result')?.textContent || '');
    check(`${id}: the result shows “${K.n[u]}” and its kind, once`, c.includes(K.n[u].slice(1)) && c.includes(KIND[kd][1]) && /A keepsake of this decision/.test(c) && !/New for your nation/.test(all), [c, all.slice(0, 400)]);
    check(`${id}: that piece and not the other two`, await S(a => a.map(v => window.__game.S.nation.ppx.includes(v)).join(), K.of[id]) === K.of[id].map(v => v === u).join());
    check(`${id}: it is drawn, inside its card`, await S(() => { const c = document.querySelector('#ks-got').getBoundingClientRect(), e = document.querySelector('#ks-got .ks-pic svg, #ks-got .cz-tt, #ks-got .cz-enx'), q = e && e.getBoundingClientRect(); return !!q && q.width > 30 && q.height > 12 && q.left >= c.left && q.right <= c.right && q.top >= c.top - 2 && q.bottom <= c.bottom + 2; }));
    await page.click('#ks-got [data-ks="use"]');
    check(`${id}: Use it puts it on`, await until(() => S(([f, u]) => window.__game.S.nation.cz[f] === u && /In use/.test(document.querySelector('#ks-got').textContent), [KIND[kd][0], u])), await S(() => window.__game.S.nation.cz));
    await shot('result-' + kd);
  }
  await page.click('#ks-got [data-act="cz-show"]'); check('See it in Customise opens the picker on it', await until(() => S(u => window.__game.S.view === 'customise' && !!document.querySelector(`#cz-pk [data-id="${u}"]`), K.of['balloon-commute'][2])));
  await S(() => { const b = document.querySelector('[data-act="cz-pk-x"]'); if (b) b.click(); });

  /* where they are worn */
  await go('nation'); const head = await S(() => document.querySelector('main').textContent);
  check('the nation page has the epithet and the pattern', head.includes(K.n[K.of.pizza[0]]) && await S(d => document.querySelector('main').innerHTML.includes(d), await S(() => { const q = window.EDICTUM_PROBE.KS(); return q.ksPath('tricorne'); })), head.slice(0, 300)); await shot('nation');
  await open('triplicate'); await vote(page, 'triplicate', 1); await until(() => page.$('.paper.result .cz-enx-ks'));
  check('the next result is stamped with the stamp', await S(() => (document.querySelector('.paper.result .cz-enx-ks')?.textContent || '').length > 4)); await shot('stamped');
  await go('map'); await sleep(1500); await shot('map');

  /* a reload keeps them, and the locked ones name their edict */
  const was = await S(() => JSON.stringify([window.__game.S.nation.ppx.filter(x => typeof x === 'string').sort(), window.__game.S.nation.cz.t, window.__game.S.nation.cz.pn]));
  await page.reload(); await ready();
  check('a reload keeps them', await S(() => JSON.stringify([window.__game.S.nation.ppx.filter(x => typeof x === 'string').sort(), window.__game.S.nation.cz.t, window.__game.S.nation.cz.pn])) === was, was);
  await open('pizza'); check('the edict says how many of the three the nation has', await S(() => /You have one of the three\./.test(document.querySelector('.ks-hint')?.textContent || '')));
  check('a locked one tells which edict brings it', await S(u => { window.__game.UX.unlockShow(u); return true; }, K.of.siesta[2]) && await until(() => S(u => !!document.querySelector(`#cz-pk .cz-tile.locked[data-id="${u}"]`) && /Forty Winks/.test(document.querySelector('#cz-pk').textContent), K.of.siesta[2])), await S(() => document.querySelector('#cz-pk')?.textContent.slice(0, 500)));
  await S(() => { const b = document.querySelector('[data-act="cz-pk-x"]'); if (b) b.click(); });

  /* all three hundred held: every one is drawn, and each picker stays inside the page */
  await edit((n, now, ids) => { n.ppx = [...new Set([...(n.ppx || []), ...ids])]; }, Object.keys(K.n));
  for (const [u, nm] of [[K.of.hats[0], 'p'], [K.of.pizza[2], 's'], [K.of.pizza[0], 't'], [K.of['balloon-commute'][2], 'n']]) {
    await S(u => window.__game.UX.unlockShow(u), u); await until(() => page.$('#cz-pk .cz-tile')); await sleep(300);
    check(`the picker of ${nm} has them all, and fits`, await S(([ids]) => ids.every(u => document.querySelector(`#cz-pk .cz-tile[data-id="${u}"]:not(.locked)`)), [Object.keys(K.n).filter(v => K.k[v] === nm)]) && await fits()); await shot('picker-' + nm);
    await S(() => { const b = document.querySelector('[data-act="cz-pk-x"]'); if (b) b.click(); });
  }

  /* a phone, in the light */
  await page.emulateMedia({ colorScheme: 'light' }); await page.setViewportSize({ width: 390, height: 844 });
  await open('impossible-exam'); check('on a phone the edict fits', await fits() && !!(await page.$('.ks-hint'))); await shot('phone-edict');
  await vote(page, 'impossible-exam', 0); await until(() => page.$('#ks-got')); check('and so does the result, with the piece it already had', await fits() && /A keepsake you already had/.test(await S(() => document.querySelector('#ks-got').textContent))); await shot('phone-result');
  check('no page errors', errors.length === 0, errors);
} catch (e) { console.log('FAIL', e && e.stack || e); failed++; await shot('failed').catch(() => {}); } finally { await browser.close(); server.close(); }
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
