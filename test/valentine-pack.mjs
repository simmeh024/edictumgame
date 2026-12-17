import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Valentine's Pack in the browser, on the page as built, with no Firestore (a local game) and the clock at 14:00 UTC
// on 5 February 2027: every one of its twelve pieces drawn by the game's own code (the Sweetheart shield, the Lovebirds
// on the arms and the flag, the Paper Lace frame, the Hearts banner, the Sealed with a Kiss stamp, the Lovers' Bridge,
// the Valentine card, the Love Letter paper and the Heart Seal, Rose Red); the Shop's card on the Limited shelf only
// between 1 and 14 February; its drawer; and Customise offering the pieces once owned. Light on a desktop, dark on a phone.
//   python3 build.py && node test/valentine-pack.mjs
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
const NOW = Date.UTC(2027, 1, 5, 14);

for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', tag === 'desk' ? 'Amorettia' : 'Corazonia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  for (let k = 0; k < 40 && !(await page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); k++) await sleep(150);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); location.hash = '#nation'; }); await sleep(300);

  /* every piece, drawn by the game */
  const art = await page.evaluate(() => {
    const n = window.__game.S.nation, V = window.EDICTUM_PROBE.vp, o = {}, T = Date.UTC(2027, 1, 5, 14), safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
    o.arms = safe(() => V.arms({ s: 'heart', d: 'plain', t: ['gules', 'argent'], c: 'c-lovebirds', ct: 'argent', m: 0, on: 1 }));
    o.charge = safe(() => V.arms({ s: 'heater', d: 'plain', t: ['argent', 'gules'], c: 'c-lovebirds', ct: 'gules', m: 0, on: 1 }));
    o.flag = safe(() => V.flag({ ...(n.flag || {}), e: 'e-lovebirds' }));
    o.framed = safe(() => V.framed('f-lace', V.flag({ ...(n.flag || {}), e: 'e-lovebirds' })));
    o.pat = safe(() => V.pat('p-hearts', 7));
    o.pin = safe(() => V.pin('pn-lovebridge', n));
    o.stamp = safe(() => V.stamp('s-swak', n));
    o.card = safe(() => V.card(n, 'cd-valentine'));
    o.wax = safe(() => V.wax(n, 'ls-v-heart'));
    o.letter = safe(() => V.letter(n, 'We would be glad to sign a treaty of lasting friendship with you.'));
    o.drawer = safe(() => V.drawer(n, T));
    o.how = ['sh-heart', 't-beloved'].map(id => V.how(id));
    o.shHow = safe(() => V.czShHow('heart'));
    return o;
  });
  const errs = Object.entries(art).filter(([, v]) => typeof v === 'string' && /^ERR |undefined|NaN/.test(v)).map(([k, v]) => k + ': ' + v.slice(0, 120));
  check(`${tag}: every piece draws, with nothing undefined`, !errs.length, errs);
  check(`${tag}: the Sweetheart shield with the Lovebirds, and the Lovebirds on any shield`, art.arms.includes('M50,28C50,13 39,4 27,4') && art.arms.includes('scale(-.56 .56)') && art.charge.includes('scale(-.56 .56)'), art.arms.slice(0, 200));
  check(`${tag}: the Lovebirds on the flag, in the Paper Lace frame`, art.flag.includes('scale(-.56 .56)') && art.framed.includes('czf-lace') && art.framed.includes('#e7a3b6'));
  check(`${tag}: the hearts banner, the bridge, the stamp`, (art.pat.match(/Z/g) || []).length > 90 && art.pin.includes('#c2255c') && art.stamp.includes('A KISS'));
  check(`${tag}: the seal pressed with a heart`, art.wax.includes('ls-v-heart') && art.wax.includes('<path d="M12,'), art.wax);
  check(`${tag}: each piece says where it is sold`, art.how.every(h => /until 14 February/.test(h)) && /Valentine’s Pack/.test(art.shHow), { how: art.how, sh: art.shHow });

  /* the drawer, the card's hearts, the paper's garlands and the colour, on the page */
  const look = await page.evaluate(a => {
    const box = document.createElement('div');box.id = 'vp-test';box.className = 'shop-dr';box.style.cssText = 'position:relative;z-index:9999;max-width:760px;margin:20px auto;background:var(--sheet)';
    box.innerHTML = a.drawer + `<div class="cz-lv-letter">${a.letter}</div>` + `<div style="padding:12px">${a.card}</div>`;
    document.body.prepend(box);scrollTo(0, 0);
    const cs = s => { const e = box.querySelector(s);return e ? getComputedStyle(e).backgroundImage : ''; };
    const wax = box.querySelector('.dm-wax.ls-v-heart');
    document.documentElement.dataset.accent = 'rosered';const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    return { figs: box.querySelectorAll('.shop-vp-pv figure').length, items: box.querySelectorAll('.shop-valpack .shop-list li').length,
      card: cs('.shop-cm.cd-valentine'), paper: cs('.cz-lv-letter .bub.lp-i-love'), wax: wax ? getComputedStyle(wax).backgroundImage : '', acc, when: (box.querySelector('.shop-deadline') || {}).textContent || '', wide: document.documentElement.scrollWidth - innerWidth };
  }, art);
  check(`${tag}: the drawer shows the pieces and lists all twelve`, look.figs >= 7 && look.items === 12, look);
  check(`${tag}: the card’s hearts, the paper’s garlands and the red wax are drawn`, /data:image\/svg\+xml/.test(look.card) && (look.paper.match(/data:image\/svg\+xml/g) || []).length === 2 && /radial-gradient/.test(look.wax), { card: look.card.slice(0, 60), paper: look.paper.slice(0, 60), wax: look.wax.slice(0, 60) });
  check(`${tag}: Rose Red`, look.acc === (theme === 'dark' ? '#f08cab' : '#c2255c'), look.acc);
  check(`${tag}: on sale until 14 February`, /until 14 February 2027/.test(look.when), look.when);
  if (tag === 'phone') check('phone: nothing wider than the screen', look.wide <= 0, look.wide);
  await page.locator('#vp-test').screenshot({ path: path.join(OUT, `valentine-pack-${tag}-drawer.png`) });

  /* the Shop's card: only between 1 and 14 February (shopWin, by the server's clock: SHOP.skew), and for good once owned */
  const shelf = await page.evaluate(() => {
    const n = window.__game.S.nation, V = window.EDICTUM_PROBE.vp, SHOP = V.shop(), at = t => { SHOP.skew = t - Date.now();return V.cards(n, t).filter(c => c.p === 'valpack').map(c => [c.sec, c.sell, c.own]); };
    const cfg = SHOP.cfg, doc = SHOP.doc;SHOP.cfg = { on: true, env: 'sandbox', prices: { valpack: 'pri_v' } };
    const r = { before: at(Date.UTC(2027, 0, 31, 23)), during: at(Date.UTC(2027, 1, 5, 14)), last: at(Date.UTC(2027, 1, 14, 23, 59)), after: at(Date.UTC(2027, 1, 15, 0, 1)) };
    SHOP.doc = { owns: { valpack: Date.UTC(2027, 1, 2) } };r.owned = at(Date.UTC(2027, 5, 1));r.held = V.held(n).filter(id => V.ids().includes(id)).length;
    SHOP.skew = 0;SHOP.cfg = cfg;SHOP.doc = doc;return r;
  });
  check(`${tag}: the card is on the Limited shelf from 1 to 14 February only, and stays once owned`, JSON.stringify(shelf.before) === '[]' && JSON.stringify(shelf.during) === '[["limited",true,false]]' && JSON.stringify(shelf.last) === '[["limited",true,false]]'
    && JSON.stringify(shelf.after) === '[]' && JSON.stringify(shelf.owned) === '[["limited",false,true]]' && shelf.held === 12, shelf);

  /* owned: Customise offers the pieces, and the nation wears them */
  const worn = await page.evaluate(() => {
    const G = window.__game, V = window.EDICTUM_PROBE.vp;V.shop().doc = { owns: { valpack: Date.UTC(2027, 1, 2) } };V.enumShop();
    const n = G.clone(G.S.nation);n.cz = Object.assign({}, n.cz || {}, { pn: 'pn-lovebridge', cd: 'cd-valentine', t: 't-beloved', p: 'p-hearts', f: 'f-lace', st: 's-swak', a: Object.assign({}, (n.cz || {}).a || V.defArms(n), { s: 'heart', c: 'c-lovebirds' }) });
    n.flag = Object.assign({}, n.flag, { e: 'e-lovebirds' });G.commit(n);G.render();
    const c = V.shop() && window.__game.S.nation.cz;return { pn: c.pn, cd: c.cd, t: c.t, p: c.p, f: c.f, st: c.st, s: c.a && c.a.s, ch: c.a && c.a.c, e: G.S.nation.flag.e, worn: V.worn(G.S.nation).length, ok: V.czShOk(G.S.nation, 'heart') };
  });
  check(`${tag}: owned, every slot keeps its piece and the Sweetheart opens`, worn.pn === 'pn-lovebridge' && worn.cd === 'cd-valentine' && worn.t === 't-beloved' && worn.p === 'p-hearts' && worn.f === 'f-lace' && worn.st === 's-swak'
    && worn.s === 'heart' && worn.ch === 'c-lovebirds' && worn.e === 'e-lovebirds' && worn.worn >= 9 && worn.ok, worn);
  await page.evaluate(() => { document.getElementById('vp-test')?.remove();location.hash = '#nation'; });await sleep(700);
  await page.screenshot({ path: path.join(OUT, `valentine-pack-${tag}-nation.png`) });
  await page.evaluate(() => { location.hash = '#map'; });await sleep(1200);
  const box = await page.evaluate(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (box) { await page.mouse.move(box.x, box.y); for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, -400); await sleep(120); } await sleep(800); }
  await page.screenshot({ path: path.join(OUT, `valentine-pack-${tag}-map.png`) });
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
await browser.close();server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
