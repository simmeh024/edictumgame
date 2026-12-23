// What provincial leaders are called (11 December 2026), in the running game: Duchies offer Dukes and Duchesses,
// the province cards and tables name the title, a leader's card switches Duke and Duchess and shows the formal style,
// a court replaces the civil-service council, one division takes a title of its own, a title of the player's own,
// a noble's heir among the candidates, and the three edicts (a title for life, abolish, restore) with the sacking
// edicts naming the title.
//   python3 build.py
//   node test/province-titles.mjs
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
page.on('dialog', d => d.accept().catch(() => {}));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const txt = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const prov = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation.prov)));
const LT = (f, ...a) => page.evaluate(([src, a]) => (0, eval)('(' + src + ')')(window.EDICTUM_PROBE.LT, window.__game, ...a), [f.toString(), a]);
/* Customise, at its Provinces section (the rail on a wide screen, the section tabs on a narrow one) */
const czProv = async () => { await go('customise'); await page.locator(':is(#cz-go-v,#cz-sub-v):visible').first().click(); await until(() => page.locator('#prv-cz-t-u:visible').count()); await sleep(200); };
const shot = async name => { try { await page.screenshot({ path: path.join(OUT, `province-titles-${name}.png`), fullPage: false }); } catch (e) {} };

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Duchland');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* land around the capital, and two more cities on it, as in province-links */
  await edit((n, now, G) => {
    const M = G.MAP, cap = n.cities[0].c, T = G.XP().territory(), mi = T.list.findIndex(x => x.me), d = 864e5, dist = new Map([[cap, 0]]), q = [cap];
    while (q.length) { const c = q.shift(), k = dist.get(c); if (k >= 7) continue; for (let i = 0; i < 6; i++) { const nb = M.nbr[c * 6 + i]; if (nb < 0 || dist.has(nb) || M.T[nb] < 2) continue; if (T.owner[nb] >= 0 && T.owner[nb] !== mi) continue; dist.set(nb, k + 1); q.push(nb); } }
    const have = new Set((n.claims || []).map(e => e.c));
    n.claims = (n.claims || []).concat([...dist.keys()].filter(c => !have.has(c) && c !== cap).map((c, i) => ({ c, t: now - d + i })));
    const far = [...dist.entries()].filter(([, k]) => k >= 4).sort((x, y) => y[1] - x[1]).map(([c]) => c), a = far[0];
    const b = far.find(c => { const seen = new Set([a]), qq = [[a, 0]]; while (qq.length) { const [y, k] = qq.shift(); if (y === c) return k >= 4; if (k > 6) continue; for (let i = 0; i < 6; i++) { const nb = M.nbr[y * 6 + i]; if (nb >= 0 && !seen.has(nb)) { seen.add(nb); qq.push([nb, k + 1]); } } } return true; });
    n.cities.push({ id: 'c1', c: a, nm: 'Fenwick', t: now - 6 * d, b: [] });
    n.cities.push({ id: 'c2', c: b, nm: 'Ashmere', t: now - 3 * d, b: [] });
  });
  await sleep(500);
  await page.evaluate(() => window.__game.SL.prvSwitch(true)); await sleep(400);
  const p0 = await prov();
  check('provinces are on, led by governors as before', p0.on === 1 && p0.l.length >= 2 && !p0.lt, JSON.stringify({ n: p0.l.length, lt: p0.lt }));

  /* Customise: Duchies offer Dukes and Duchesses, once, without forcing them */
  await czProv();
  await page.click('#prv-cz-t-u'); await sleep(300);
  check('choosing Duchies keeps governors for now', (await prov()).term === 'u' && !(await prov()).lt);
  check('and offers dukes and duchesses', /Lead your duchies with dukes and duchesses as well\?/.test(await txt('.prv-lt-offer') || ''), await txt('.prv-lt-offer'));
  check('the Led by row lists the titles, Governor chosen', await page.locator('#prv-cz-l-gov[aria-pressed="true"]').count() === 1 && await page.locator('.prv-lts .seg-b').count() >= 19);
  check('the council is the civil service', await page.locator('#prv-cz-c-v[aria-pressed="true"]').count() === 1);
  await page.locator('#cz-sec-v').scrollIntoViewIfNeeded().catch(() => {}); await shot('customise-offer');
  await page.click('#prv-lt-yes'); await sleep(300);
  check('one click: the leaders are dukes and duchesses', (await prov()).lt === 'duke' && await page.locator('.prv-lt-offer').count() === 0);
  check('and the council a court', await page.locator('#prv-cz-c-c[aria-pressed="true"]').count() === 1);

  /* the Duchies page */
  await go('provinces');
  await page.click('#prv-lv-table'); await sleep(200);
  check('the table says Led by', await page.locator('.prv-tbl th', { hasText: 'Led by' }).count() >= 1);
  await page.click('#prv-lv-cards'); await page.click('#prv-t-p'); await sleep(300);
  const titles = await page.evaluate(() => [...document.querySelectorAll('.prv-card .prv-gt')].map(e => e.textContent));
  check('each card names its leader Duke or Duchess', titles.length >= 2 && titles.every(t => t === 'Duke' || t === 'Duchess'), titles.join(', '));
  const id1 = p0.l[0].id;
  await page.click(`#prv-m-${id1}`); await sleep(300);
  const h3 = await txt('#prv-side .prv-h3');
  check('the panel heads the leader by title', h3 === 'Duke' || h3 === 'Duchess', h3);
  check('and gives the formal style', /^(His|Her) Grace .+, (Duke|Duchess) of .+$/.test(await txt('#prv-side .prv-full') || ''), await txt('#prv-side .prv-full'));
  check('the council is a court', /Chamberlain/.test(await txt('#prv-side .prv-council') || '') && /Steward/.test(await txt('#prv-side .prv-council') || ''));
  const other = h3 === 'Duke' ? 'f' : 'm', want = h3 === 'Duke' ? 'Duchess' : 'Duke';
  await page.click(`#prv-gx-${other}`); await sleep(300);
  check('the switch on the card changes Duke and Duchess', (await txt('#prv-side .prv-h3')) === want && (await prov()).l.find(q => q.id === id1).g.x === other, await txt('#prv-side .prv-h3'));
  await shot('panel');

  /* an heir among the candidates */
  const gname = (await prov()).l.find(q => q.id === id1).g.nm, sur = gname.split(' ').slice(1).join(' ');
  /* an heir given the same first name is 'the Younger' (0390-provinces.js), after the surname: CI group 8, 12 Dec 2026,
     'Duke Zoltan Nakamura the Younger' failed endsWith('Nakamura') */
  const line = nm => String(nm || '').replace(/ the Younger$/, '').endsWith(sur);
  await page.click('#prv-pk-g'); await sleep(300);
  const c0 = await txt('#prv-cands-g .cand b');
  check('the first candidate is the heir, with the same surname', !!c0 && line(c0) && /Heir of/.test(await txt('#prv-cands-g .cand') || ''), c0);
  await page.click('#prv-ap-g-0'); await sleep(300);
  const g1 = (await prov()).l.find(q => q.id === id1);
  check('appointing the heir keeps the line, and remembers the last one', g1.g.h === gname && g1.pg === gname && line(g1.g.nm), JSON.stringify({ g: g1.g.nm, h: g1.g.h, pg: g1.pg }));

  /* one duchy of its own: a principality in all but name */
  await page.selectOption('#prv-ltq', 'prince'); await sleep(300);
  check('one division can take a title of its own', (await prov()).l.find(q => q.id === id1).lt === 'prince' && /^Prince(ss)?$/.test(await txt('#prv-side .prv-h3') || ''), await txt('#prv-side .prv-h3'));
  await page.selectOption('#prv-ltq', ''); await sleep(300);
  check('and give it back', !(await prov()).l.find(q => q.id === id1).lt);

  /* a title of one's own */
  await czProv();
  await page.click('#prv-cz-l-x'); await sleep(300);
  await page.fill('#prv-lx-a', 'Thane'); await page.fill('#prv-lx-b', 'Thaness');
  await page.click('#prv-lx-form button[type="submit"]'); await sleep(300);
  const p1 = await prov();
  check('a title of the player’s own, in two forms', p1.lt === 'x' && JSON.stringify(p1.lx) === '["Thane","Thaness"]', JSON.stringify({ lt: p1.lt, lx: p1.lx }));
  await go('provinces');
  const t2 = await page.evaluate(() => [...document.querySelectorAll('.prv-card .prv-gt')].map(e => e.textContent));
  check('the cards use it', t2.every(t => t === 'Thane' || t === 'Thaness'), t2.join(', '));
  await czProv(); await page.click('#prv-cz-l-duke'); await sleep(300);
  check('and back to dukes', (await prov()).lt === 'duke');

  /* the edicts */
  const life = await LT((L, G) => { const n = G.S.nation; return { ok: L.prvLtEdictOk(n, 'life'), ab: L.prvLtEdictOk(n, 'abolish'), re: L.prvLtEdictOk(n, 'restore') }; });
  check('a duchy may ask for a title for life, the titles may be abolished, not restored', life.ok && life.ab && !life.re, JSON.stringify(life));
  const q = await LT((L, G) => { const is = L.issue('prv-title-life'); return L.fill(is.q, { id: 'prv-title-life' }); });
  check('the edict names the leader by title', /^(Duke|Duchess) .+ of .+ has asked to hold the title for life, “as the dukes and duchesses of old did”/.test(q), q);
  const sk = await LT((L, G) => { for (const id of ['sk-gov-palace', 'sk-gov-tolls', 'sk-gov-census']) { const t = L.skTarget(id); if (t) return { r: t.r, q: L.fill(L.issue(id).q, { id }) }; } return null; });
  check('a sacking edict names a duke or duchess', !!sk && /^(Duke|Duchess)$/.test(sk.r) && /^(Duke|Duchess) /.test(sk.q), JSON.stringify(sk));
  await edit((n, now) => { n.inbox = (n.inbox || []).filter(x => !/^prv-title/.test(x.id)); n.inbox.push({ id: 'prv-title-life', t: now }); });
  await LT(L => L.answer('prv-title-life', 0)); await sleep(500);
  const lf = (await prov()).l.find(q => q.g && q.g.lf);
  check('granted: one leader holds the title for life', !!lf, JSON.stringify((await prov()).l.map(q => q.g && q.g.lf)));
  if (lf) {
    await go('provinces'); await page.click(`#prv-m-${lf.id}`); await sleep(300);
    check('they cannot be replaced or dismissed', await page.locator('#prv-pk-g').count() === 0 && await page.locator('#prv-dg').count() === 0 && /For life/.test(await txt('#prv-side .prv-gn') || ''));
    check('the panel offers to end the life title', await page.locator('#prv-life-end').count() === 1);
    const none = await LT((L, G, nm) => ['sk-gov-palace', 'sk-gov-tolls', 'sk-gov-census'].map(id => L.skTarget(id)).filter(t => t && t.nm === nm).length, lf.g.nm);
    check('no sacking edict names one who holds the title for life', none === 0, none);
    await shot('for-life');
  }
  await edit((n, now) => { n.inbox.push({ id: 'prv-title-abolish', t: now }); });
  await LT(L => L.answer('prv-title-abolish', 0)); await sleep(500);
  const p2 = await prov();
  check('abolished: governors again, life titles gone, the old title kept for a restoration', !p2.lt && p2.lto === 'duke' && !p2.l.some(q => q.g && q.g.lf), JSON.stringify({ lt: p2.lt, lto: p2.lto }));
  const rq = await LT(L => L.fill(L.issue('prv-title-restore').q, { id: 'prv-title-restore' }));
  check('the restoration edict remembers the dukes and duchesses', /arms of the dukes and duchesses/.test(rq), rq);
  await edit((n, now) => { n.inbox.push({ id: 'prv-title-restore', t: now }); });
  await LT(L => L.answer('prv-title-restore', 0)); await sleep(500);
  check('restored: dukes and duchesses again', (await prov()).lt === 'duke' && !(await prov()).lto);
  const old = await LT(L => L.fill(L.issue('prv-trade-office').o[1].t, { id: 'prv-trade-office' }));
  check('an older province edict names the title too', /says (Duke|Duchess) /.test(old), old);

  check('no script errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL the run stopped:', e && e.stack || e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
