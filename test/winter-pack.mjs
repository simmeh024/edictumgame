import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Winter Pack in the browser, on the page as built, with no Firestore (a local game) and the clock at 14:00 UTC on
// 5 December 2026: every one of its twenty pieces drawn by the game's own code (the arms, the flag and its frame, the
// banner, the marker, the stamp, the card, the land and border, the letter's paper, seal and stamp, the passport stamp,
// the banknote, the colour and both portrait pieces); the Shop's card on the Limited shelf only between 1 and 30
// December; its drawer; and Customise offering the pieces once owned. Light on a desktop, dark on a phone.
//   python3 build.py && node test/winter-pack.mjs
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
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOW = Date.UTC(2026, 11, 5, 14);

for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', tag === 'desk' ? 'Ilmavar' : 'Frostmark'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  /* a capital, so the nation has land on the map (as test/xmas.mjs settles) */
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  for (let k = 0; k < 40 && !(await page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); k++) await sleep(150);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); location.hash = '#nation'; }); await sleep(300);

  /* every piece, drawn by the game */
  const art = await page.evaluate(() => {
    const n = window.__game.S.nation, W = window.EDICTUM_PROBE.wp, o = {}, T = Date.UTC(2026, 11, 5, 14), safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
    o.arms = safe(() => W.arms({ s: 'icicle', d: 'plain', t: ['azure', 'argent'], c: 'c-reindeer', ct: 'argent', m: 0, on: 1 }));
    o.charge = safe(() => W.arms({ s: 'heater', d: 'plain', t: ['or', 'sable'], c: 'c-reindeer', ct: 'sable', m: 0, on: 1 }));
    o.flag = safe(() => W.flag({ ...(n.flag || {}), p: 'aurora', e: 'e-reindeer' }));
    o.framed = safe(() => W.framed('f-hoarfrost', W.flag({ ...(n.flag || {}), p: 'aurora', e: 'e-reindeer' })));
    o.knit = safe(() => W.pat('p-fairisle', 7));
    o.pin = safe(() => W.pin('pn-icepalace', n));
    o.stamp = safe(() => W.stamp('s-thaw', n));
    o.land = safe(() => W.land(n, { big: 1, te: 'te-snow', tb: 'tb-sledge' }));
    o.card = safe(() => W.card(n, 'cd-frozenlake'));
    o.wax = safe(() => W.wax(n, 'ls-w-crystal'));
    o.post = safe(() => W.post(n, 'lm-sleigh', T));
    o.pass = safe(() => `<svg viewBox="0 0 122 66">${W.pass({ sh: 'ps-snowglobe', bd: 'pb-single', ink: 'pi-blue', ic: '', t1: n.name, t2: 'ADMITTED', nm: n.name }, T)}</svg>`);
    o.note = safe(() => W.note(n, 'crystal'));
    o.hat = safe(() => W.med(n, { w: 27 }));
    o.scarf = safe(() => W.med(n, { x: 19 }));
    o.letter = safe(() => W.letter(n, 'Until the thaw, our sledges will carry your grain across the ice.'));
    o.drawer = safe(() => W.drawer(n, T));
    o.names = W.names();
    return o;
  });
  const errs = Object.entries(art).filter(([, v]) => typeof v === 'string' && /^ERR |undefined|NaN/.test(v)).map(([k, v]) => k + ': ' + v.slice(0, 120));
  check(`${tag}: every piece draws, with nothing undefined`, !errs.length, errs);
  check(`${tag}: the Icicle shield with its glints and the Reindeer`, art.arms.includes('M6,6H94V56C94,60') && /stroke="#fff" stroke-width="1.1"/.test(art.arms) && art.arms.includes('M44,58C36,51'), art.arms.slice(0, 200));
  check(`${tag}: the Northern Lights and the Reindeer on the flag, in the Hoarfrost frame`, /id="fga\d+a"/.test(art.flag) && art.flag.includes('M44,58C36,51') && art.framed.includes('#5f8fae'));
  check(`${tag}: the knitting chart, the Ice Palace, the stamp`, art.knit.includes('<mask') && art.pin.includes('#2a7ea8') && art.stamp.includes('THAW'));
  check(`${tag}: the land in drifts, its border as a sledge’s runners`, art.land.includes('#f6fafd') && /stroke-dasharray="0.01 [\d.]+"/.test(art.land));
  check(`${tag}: the seal, the Sleigh Post stamp, the passport’s snow globe, the engraving`, art.wax.includes('ls-w-crystal') && art.post.includes('SLEIGH POST') && art.post.includes('lm-sleigh') && art.pass.includes('A28,28') && /<pattern[^>]*>[^]*M\d/.test(art.note));
  check(`${tag}: the Ushanka and the Knitted scarf in a portrait`, art.hat.includes('M35.2,47C34') && art.scarf.includes('M38.6,62.4C44'));
  check(`${tag}: their names`, JSON.stringify(art.names) === JSON.stringify({ w: 'Ushanka', x: 'Knitted scarf', sh: 'Icicle', pat: 'Northern Lights', cu: 'Ice Crystals', emb: 'Reindeer' }), art.names);

  /* the drawer, the card's scene, the paper's frost and the colour, on the page */
  const look = await page.evaluate(a => {
    const box = document.createElement('div');box.id = 'wp-test';box.className = 'shop-dr';box.style.cssText = 'position:relative;z-index:9999;max-width:760px;margin:20px auto;background:var(--sheet)';
    box.innerHTML = a.drawer + `<div class="cz-lv-letter">${a.letter}</div>` + `<div style="padding:12px">${a.card}</div>`;
    document.body.prepend(box);scrollTo(0, 0);
    const cs = s => { const e = box.querySelector(s);return e ? getComputedStyle(e).backgroundImage : ''; };
    document.documentElement.dataset.accent = 'glacier';const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    return { figs: box.querySelectorAll('.shp-tile').length, items: box.querySelectorAll('.shop-winterpack .shop-list li').length, pt: box.querySelectorAll('.shp-tiles .shp-a[data-k="portrait"] .cv-med').length,
      lake: cs('.shop-cm.cd-frozenlake'), paper: cs('.cz-lv-letter .bub.lp-i-frost'), acc, when: (box.querySelector('.shop-deadline') || {}).textContent || '', wide: document.documentElement.scrollWidth - innerWidth };
  }, art);
  check(`${tag}: the drawer shows the pieces, lists all twenty-five, and all four portrait pieces on the leader`, look.figs === 25 && look.items === 25 && look.pt === 4, look);
  check(`${tag}: the Frozen Lake’s scene and the paper’s frost are drawn`, /data:image\/svg\+xml/.test(look.lake) && (look.paper.match(/data:image\/svg\+xml/g) || []).length === 2, { lake: look.lake.slice(0, 60), paper: look.paper.slice(0, 60) });
  check(`${tag}: Glacier Blue`, look.acc === (theme === 'dark' ? '#8acbe8' : '#2a7ea8'), look.acc);
  check(`${tag}: on sale until 30 December`, /until 30 December 2026/.test(look.when), look.when);
  if (tag === 'phone') check('phone: nothing wider than the screen', look.wide <= 0, look.wide);
  await page.locator('#wp-test').screenshot({ path: path.join(OUT, `winter-pack-${tag}-drawer.png`) });
  /* both portrait pieces, large, on the leader and on two other faces */
  await page.evaluate(() => { const W = window.EDICTUM_PROBE.wp, n = window.__game.S.nation, d = document.createElement('div');d.id = 'wp-pt';
    d.style.cssText = 'display:flex;flex-wrap:wrap;gap:16px;padding:16px;background:var(--sheet);position:relative;z-index:9999';
    d.innerHTML = [{ w: 27 }, { x: 19 }, { w: 27, x: 19 }, { w: 27, h: 2, s: 6 }, { w: 27, x: 19, s: 3, f: 1 }].map(L => W.med(n, L).replace('class="cv-med', 'style="width:150px;height:150px" class="cv-med')).join('');
    document.body.prepend(d); scrollTo(0, 0); });
  await page.locator('#wp-pt').screenshot({ path: path.join(OUT, `winter-pack-${tag}-portraits.png`) });
  await page.evaluate(() => document.getElementById('wp-pt').remove());

  /* the Shop's card: only between 1 and 30 December (shopWin, by the server's clock: SHOP.skew), and for good once owned */
  const shelf = await page.evaluate(() => {
    const n = window.__game.S.nation, W = window.EDICTUM_PROBE.wp, SHOP = W.shop(), at = t => { SHOP.skew = t - Date.now();return W.cards(n, t).filter(c => c.p === 'winterpack').map(c => [c.sec, c.sell, c.own]); };
    const cfg = SHOP.cfg, doc = SHOP.doc;SHOP.cfg = { on: true, env: 'sandbox', prices: { winterpack: 'pri_w', bfpack: 'pri_b' } };
    const r = { before: at(Date.UTC(2026, 10, 30, 23)), during: at(Date.UTC(2026, 11, 5, 14)), last: at(Date.UTC(2026, 11, 30, 23, 59)), after: at(Date.UTC(2026, 11, 31, 0, 1)),
      bf: W.cards(n, Date.UTC(2026, 11, 5, 14)).some(c => c.p === 'bfpack') };
    SHOP.doc = { owns: { winterpack: Date.UTC(2026, 11, 2) } };r.owned = at(Date.UTC(2027, 1, 1));
    SHOP.skew = 0;SHOP.cfg = cfg;SHOP.doc = doc;return r;
  });
  check(`${tag}: the card is on the Limited shelf from 1 to 30 December only, and stays once owned`, JSON.stringify(shelf.before) === '[]' && JSON.stringify(shelf.during) === '[["limited",true,false]]' && JSON.stringify(shelf.last) === '[["limited",true,false]]'
    && JSON.stringify(shelf.after) === '[]' && JSON.stringify(shelf.owned) === '[["limited",false,true]]' && !shelf.bf, shelf);

  /* owned: Customise offers the pieces, and the nation wears them on the map */
  const worn = await page.evaluate(() => {
    const G = window.__game, W = window.EDICTUM_PROBE.wp;W.shop().doc = { owns: { winterpack: Date.UTC(2026, 11, 2) } };W.enumShop();
    const n = G.clone(G.S.nation);n.cz = Object.assign({}, n.cz || {}, { te: 'te-snow', tb: 'tb-sledge', pn: 'pn-icepalace', cd: 'cd-frozenlake', t: 't-evergreen', p: 'p-fairisle', f: 'f-hoarfrost', st: 's-thaw', a: Object.assign({}, (n.cz || {}).a || W.defArms(n), { s: 'icicle', c: 'c-reindeer' }) });
    n.flag = Object.assign({}, n.flag, { p: 'aurora', e: 'e-reindeer' });G.commit(n);G.render();
    const c = W.cz(G.S.nation);return { te: c.te, tb: c.tb, pn: c.pn, cd: c.cd, t: c.t, p: c.p, f: c.f, st: c.st, s: c.a && c.a.s, ch: c.a && c.a.c, fp: G.S.nation.flag.p, e: G.S.nation.flag.e, worn: W.worn(G.S.nation).length };
  });
  check(`${tag}: owned, every slot keeps its winter piece`, worn.te === 'te-snow' && worn.tb === 'tb-sledge' && worn.pn === 'pn-icepalace' && worn.cd === 'cd-frozenlake' && worn.t === 't-evergreen' && worn.p === 'p-fairisle'
    && worn.f === 'f-hoarfrost' && worn.st === 's-thaw' && worn.s === 'icicle' && worn.ch === 'c-reindeer' && worn.fp === 'aurora' && worn.e === 'e-reindeer' && worn.worn >= 12, worn);
  await page.evaluate(() => { document.getElementById('wp-test')?.remove();location.hash = '#nation'; });await sleep(700);
  await page.screenshot({ path: path.join(OUT, `winter-pack-${tag}-nation.png`) });
  await page.evaluate(() => { location.hash = '#map'; });await sleep(1200);
  /* close in on the capital, so the drifts, the hoof prints and the palace are drawn */
  const box = await page.evaluate(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (box) { await page.mouse.move(box.x, box.y); for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, -400); await sleep(120); } await sleep(800); }
  await page.screenshot({ path: path.join(OUT, `winter-pack-${tag}-map.png`) });
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
await browser.close();server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
