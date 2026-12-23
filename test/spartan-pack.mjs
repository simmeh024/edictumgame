import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Spartan Pack in the browser, on the page as built, with no Firestore (a local game) and the clock at 12:00 UTC on
// 4 December 2026, inside its half-price week: every one of its thirty pieces drawn by the game's own code (the arms,
// the flag and its frame, the two banner patterns, the marker, the stamp, the card, the land and border, the letter's
// paper, seal, postage and sign-off, the passport stamp, the banknote and the coin, the colour and all three portrait
// pieces); the Shop's card and its drawer; the sale on the pack alone, and off again once the week ends; and Customise
// offering the pieces once owned. Light on a desktop, dark on a phone.
//   python3 build.py && node test/spartan-pack.mjs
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
const pwMod = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const pw = pwMod.chromium ? pwMod : pwMod.default;
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOW = Date.UTC(2026, 11, 4, 12);

for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', tag === 'desk' ? 'Lakedaimon' : 'Messenia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  /* a capital, so the nation has land on the map */
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  for (let k = 0; k < 40 && !(await page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); k++) await sleep(150);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); location.hash = '#nation'; }); await sleep(300);

  /* the free Crimson, in Settings, for a nation without the pack: its own shade, and kept after a reload */
  const accent = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()), CRIMSON = theme === 'dark' ? '#f0899a' : '#a3283f', LACONIAN = theme === 'dark' ? '#e58a92' : '#8e2232';
  await page.evaluate(() => { location.hash = '#settings'; }); await page.waitForSelector('.cz-acc', { state: 'attached', timeout: 9000 });
  const red = await page.evaluate(() => ({ free: [...document.querySelectorAll('button.cz-acc')].map(b => b.dataset.v), laconian: !!document.getElementById('cz-acc-laconian') }));
  check(`${tag}: Crimson is among the free colours, the pack's shade is not`, red.free.includes('a-crimson') && !red.laconian, red);
  if (red.free.includes('a-crimson')) await page.evaluate(() => document.getElementById('cz-acc-crimson').click());
  check(`${tag}: and it is the free shade`, await accent() === CRIMSON, await accent());
  /* a nation that had bought the pack while its colour went by that id keeps the shade it saw, once; then Crimson is Crimson */
  const moved = await page.evaluate(() => { const G = window.__game, SHOP = window.EDICTUM_PROBE.sp.shop(), was = SHOP.doc, on = () => document.documentElement.getAttribute('data-accent');
    const pick = id => { const b = document.createElement('button'); Object.assign(b.dataset, { act: 'cz-disp', f: 'acc', v: id }); document.body.appendChild(b); b.click(); b.remove(); };
    const kept = JSON.parse(localStorage.getItem('statehood.display')).acc;
    SHOP.doc = { owns: { sparpack: Date.UTC(2026, 11, 3) } }; window.EDICTUM_PROBE.sp.enumShop(); G.commit(G.clone(G.S.nation)); G.render();
    const first = on(), saved = localStorage.getItem('statehood.laconian'); pick('a-crimson'); G.render(); const then = on();
    pick('a-teal'); SHOP.doc = was; window.EDICTUM_PROBE.sp.enumShop(); G.commit(G.clone(G.S.nation)); G.render(); return { kept, first, saved, then }; });
  check(`${tag}: who had bought the pack keeps the shade they saw, and may choose the free one after`, moved.kept === 'a-crimson' && moved.first === 'laconian' && moved.saved === '1' && moved.then === 'crimson', moved);
  /* the nation's name on the wide-lettered cards: no word breaks, however long */
  await page.evaluate(() => { location.hash = '#nation'; }); await page.waitForSelector('.hero .hero-name', { timeout: 9000 });
  const broke = await page.evaluate(() => { const h = document.querySelector('.hero'), nm = h.querySelector('.hero-name'), t = nm.firstChild, was = [h.className, t.data, nm.style.getPropertyValue('--lw')], bad = [];
    for (const c of ['blackfig', 'colosseum', 'marble', 'stela', 'bestiary', 'atlas', 'starlit', 'longship', 'scaffold']) for (const w of ['Norvheim', 'Wommmwood', 'Constantinople', 'Northumberlandshire']) {
      h.className = 'hero cd-' + c; t.data = w; nm.style.setProperty('--lw', w.length); const R = document.createRange(); R.setStart(t, 0); R.setEnd(t, w.length);
      if (new Set([...R.getClientRects()].map(q => Math.round(q.top))).size !== 1) bad.push(c + ' ' + w); }
    [h.className, t.data] = was; nm.style.setProperty('--lw', was[2]); return bad; });
  check(`${tag}: the nation's name whole on every card in Cinzel`, !broke.length, broke);

  /* every piece, drawn by the game */
  const art = await page.evaluate(() => {
    const n = window.__game.S.nation, W = window.EDICTUM_PROBE.sp, o = {}, T = Date.UTC(2026, 11, 4, 12), safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
    /* the pack owned, so the money is offered in its own engraving and metal rather than put back to the free ones */
    W.shop().doc = { owns: { sparpack: Date.UTC(2026, 11, 3) } }; W.enumShop();
    o.arms = safe(() => W.arms({ s: 'hoplon', d: 'plain', t: ['gules', 'argent'], c: 'c-lambda', ct: 'argent', m: 0, on: 1 }));
    o.helm = safe(() => W.arms({ s: 'heater', d: 'plain', t: ['or', 'sable'], c: 'c-corinth', ct: 'sable', m: 0, on: 1 }));
    o.flag = safe(() => W.flag({ ...(n.flag || {}), p: 'phalanx', e: 'e-lambda' }));
    o.emb = safe(() => W.flag({ ...(n.flag || {}), p: 'bi-h', e: 'e-corinth' }));
    o.framed = safe(() => W.framed('f-meander', W.flag({ ...(n.flag || {}), p: 'phalanx', e: 'e-lambda' })));
    o.key = safe(() => W.pat('p-greekkey', 7));
    o.blackfig = safe(() => W.pat('p-blackfig', 7));
    o.pin = safe(() => W.pin('pn-chalkioikos', n));
    o.stamp = safe(() => W.stamp('s-laconic', n));
    o.land = safe(() => W.land(n, { big: 1, te: 'te-olive', tb: 'tb-spears' }));
    o.card = safe(() => W.card(n, 'cd-blackfig'));
    o.wax = safe(() => W.wax(n, 'ls-s-lambda'));
    o.post = safe(() => W.post(n, 'lm-runner', T));
    o.sign = safe(() => W.sign(n, 'lg-s-laconic'));
    o.pass = safe(() => `<svg viewBox="0 0 122 66">${W.pass({ sh: 'ps-hoplon', bd: 'pb-single', ink: 'pi-red', ic: '', t1: n.name, t2: 'ADMITTED', nm: n.name }, T)}</svg>`);
    o.note = safe(() => W.note(n, 'obol'));
    o.coin = safe(() => W.coin(n, 'bronze'));
    o.helmet = safe(() => W.med(n, { w: 28 }));
    o.pilos = safe(() => W.med(n, { w: 29 }));
    o.cloak = safe(() => W.med(n, { x: 20 }));
    o.letter = safe(() => W.letter(n, 'lp-i-skytale', 'ls-s-lambda', 'lg-s-laconic', 'lm-runner', 'Send the grain by the coast road.'));
    o.ostrakon = safe(() => W.letter(n, 'lp-i-ostrakon', 'ls-s-lambda', 'lg-name', 'lm-runner', 'Your envoy was heard.'));
    o.drawer = safe(() => W.drawer(n, T));
    o.names = W.names();
    return o;
  });
  const errs = Object.entries(art).filter(([, v]) => typeof v === 'string' && /^ERR |undefined|NaN/.test(v)).map(([k, v]) => k + ': ' + v.slice(0, 120));
  check(`${tag}: every piece draws, with nothing undefined`, !errs.length, errs);
  check(`${tag}: the Hoplon with its bronze rim, and the Corinthian helmet`, art.arms.includes('M3,56A47,47') && art.arms.includes('#b5873f') && art.helm.includes('M50,13C68,13 79,29'), art.arms.slice(0, 160));
  check(`${tag}: the Phalanx and the Lambda on the flag, in the Meander frame`, art.flag.includes('M50,10L86,100H69') && /<circle[^>]*r="2[0-9.]*"/.test(art.flag) && art.framed.includes('#8e2232') && art.emb.includes('M50,13C68,13'), art.flag.slice(0, 160));
  check(`${tag}: the key, the palmettes, the Bronze House and the stamp`, /<pattern[^>]*width="132"/.test(art.key) && /<pattern[^>]*width="160"/.test(art.blackfig) && art.pin.includes('#c98f3f') && art.stamp.includes('SO BE IT'));
  check(`${tag}: the land in terraces, its border a rank of spears`, art.land.includes('#d9d08a') && art.land.includes('#f0e4c8') && art.land.includes('#5f7544'));
  check(`${tag}: the seal, the Day-Runner, the sign-off, the shield stamp, the engraving and the metal`,
    art.wax.includes('ls-s-lambda') && art.post.includes('DAY-RUNNER') && art.post.includes('lm-runner') && art.sign.includes('So much, and no more.') && art.pass.includes('r="26.6"') && /<pattern[^>]*width="34"/.test(art.note) && art.coin.includes('#C58B46'),
    { pass: art.pass.slice(0, 90), coin: /#C58B46/.test(art.coin) });
  check(`${tag}: the helmet, the pilos and the cloak in a portrait`, art.helmet.includes('M33,35C30.6,22') && art.pilos.includes('M35.4,34.6C34.8,22.6') && art.cloak.includes('M36,67.2C40.6,63.4'));
  check(`${tag}: their names`, JSON.stringify(art.names) === JSON.stringify({ sh: 'Hoplon', pat: 'Phalanx', cu: 'Iron Spits', met: 'Burnished bronze', emb: 'Lambda', w28: 'Corinthian helmet', w29: 'Pilos cap', x20: 'Pinned cloak' }), art.names);

  /* the drawer, the card's scene, the papers and the colour, on the page */
  const look = await page.evaluate(a => {
    const box = document.createElement('div');box.id = 'sp-test';box.className = 'shop-dr';box.style.cssText = 'position:relative;z-index:9999;max-width:760px;margin:20px auto;background:var(--sheet)';
    box.innerHTML = a.drawer + `<div class="cz-lv-letter">${a.letter}${a.ostrakon}</div>` + `<div style="padding:12px">${a.card}</div>`;
    document.body.prepend(box);scrollTo(0, 0);
    const cs = s => { const e = box.querySelector(s);return e ? getComputedStyle(e).backgroundImage : ''; };
    document.documentElement.dataset.accent = 'laconian';const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    return { figs: box.querySelectorAll('.shp-tile').length, items: box.querySelectorAll('.shop-sparpack .shop-list li').length, pt: box.querySelectorAll('.shp-tiles .shp-a[data-k="portrait"] .cv-med').length,
      krater: cs('.shop-cm.cd-blackfig'), skytale: cs('.cz-lv-letter .bub.lp-i-skytale'), ostrakon: cs('.cz-lv-letter .bub.lp-i-ostrakon'), acc,
      when: (box.querySelector('.shop-deadline') || {}).textContent || '', price: (box.querySelector('#shop-sparpack-price') || {}).textContent || '', wide: document.documentElement.scrollWidth - innerWidth };
  }, art);
  check(`${tag}: the drawer shows the pieces, lists all thirty-three, and all three portrait pieces on the leader`, look.figs === 33 && look.items === 33 && look.pt === 3, look);
  check(`${tag}: the krater on the card and both papers are drawn`, /data:image\/svg\+xml/.test(look.krater) && /data:image\/svg\+xml/.test(look.skytale) && /data:image\/svg\+xml/.test(look.ostrakon),
    { krater: look.krater.slice(0, 50), skytale: look.skytale.slice(0, 50), ostrakon: look.ostrakon.slice(0, 50) });
  check(`${tag}: Laconian Crimson`, look.acc === LACONIAN, look.acc);
  /* its half-price week is over (the catalogue's sale is the Founder's Package's now), so even drawn on 4 December it is €1.49 */
  check(`${tag}: its full price, nothing struck through, now that its half-price week is over`, /€1\.49/.test(look.price) && !/€0\.75/.test(look.price) && !/Half price/.test(look.when), { price: look.price, when: look.when });
  await page.locator('#sp-test').screenshot({ path: path.join(OUT, `spartan-pack-${tag}-drawer.png`) });
  /* the three portrait pieces, large, on the leader and on two other faces */
  await page.evaluate(() => { const W = window.EDICTUM_PROBE.sp, n = window.__game.S.nation, d = document.createElement('div');d.id = 'sp-pt';
    d.style.cssText = 'display:flex;flex-wrap:wrap;gap:16px;padding:16px;background:var(--sheet);position:relative;z-index:9999';
    d.innerHTML = [{ w: 28 }, { w: 29 }, { x: 20 }, { w: 28, x: 20 }, { w: 29, x: 20, s: 3, f: 1 }].map(L => W.med(n, L).replace('class="cv-med', 'style="width:150px;height:150px" class="cv-med')).join('');
    document.body.prepend(d); scrollTo(0, 0); });
  await page.locator('#sp-pt').screenshot({ path: path.join(OUT, `spartan-pack-${tag}-portraits.png`) });
  await page.evaluate(() => document.getElementById('sp-pt').remove());

  /* the Shop's card: on the shelf for good. Its half-price week (3 to 9 December) is over and the catalogue's sale has
     moved on (the Founder's Package, 17 to 26 December), so the card carries no Half price mark, then or since */
  const shelf = await page.evaluate(() => {
    const n = window.__game.S.nation, W = window.EDICTUM_PROBE.sp, SHOP = W.shop(), at = t => { SHOP.skew = t - Date.now();return W.cards(n, t).filter(c => c.p === 'sparpack').map(c => [c.sec, c.sell, c.own]); };
    const cfg = SHOP.cfg, doc = SHOP.doc;SHOP.cfg = { on: true, env: 'sandbox', prices: { sparpack: 'pri_s', tulippack: 'pri_t' } };SHOP.doc = null;
    const r = { before: at(Date.UTC(2026, 11, 2, 23)), during: at(Date.UTC(2026, 11, 4, 12)), last: at(Date.UTC(2026, 11, 9, 23, 59)), after: at(Date.UTC(2026, 11, 10, 0, 1)),
      off: [W.saleOff('sparpack', Date.UTC(2026, 11, 2, 23)), W.saleOff('sparpack', Date.UTC(2026, 11, 4, 12)), W.saleOff('sparpack', Date.UTC(2026, 11, 10, 0, 1)), W.saleOff('tulippack', Date.UTC(2026, 11, 4, 12))] };
    SHOP.skew = 0;SHOP.cfg = cfg;SHOP.doc = doc;return r;
  });
  check(`${tag}: the card stays on the shelf, with no Half price mark now that its week is over`,
    ['before', 'during', 'last', 'after'].every(k => shelf[k].length === 1 && shelf[k][0][0] === 'cosmetic' && !/Half price/.test(shelf[k][0][3])), shelf);
  check(`${tag}: the pack is its full price, the sale being another product's`, JSON.stringify(shelf.off) === '[0,0,0,0]', shelf.off);

  /* owned: Customise offers the pieces, and the nation wears them */
  const worn = await page.evaluate(() => {
    const G = window.__game, W = window.EDICTUM_PROBE.sp;W.shop().doc = { owns: { sparpack: Date.UTC(2026, 11, 3) } };W.enumShop();
    const n = G.clone(G.S.nation);n.cz = Object.assign({}, n.cz || {}, { te: 'te-olive', tb: 'tb-spears', pn: 'pn-chalkioikos', cd: 'cd-blackfig', t: 't-laconic', p: 'p-greekkey', f: 'f-meander', st: 's-laconic', ins: 'in-laconia',
      a: Object.assign({}, (n.cz || {}).a || W.defArms(n), { s: 'hoplon', c: 'c-lambda' }) });
    n.flag = Object.assign({}, n.flag, { p: 'phalanx', e: 'e-lambda' });G.commit(n);G.render();
    const c = W.cz(G.S.nation);return { te: c.te, tb: c.tb, pn: c.pn, cd: c.cd, t: c.t, p: c.p, f: c.f, st: c.st, ins: c.ins, s: c.a && c.a.s, ch: c.a && c.a.c, fp: G.S.nation.flag.p, e: G.S.nation.flag.e, worn: W.worn(G.S.nation).length };
  });
  check(`${tag}: owned, every slot keeps its Spartan piece`, worn.te === 'te-olive' && worn.tb === 'tb-spears' && worn.pn === 'pn-chalkioikos' && worn.cd === 'cd-blackfig' && worn.t === 't-laconic' && worn.p === 'p-greekkey'
    && worn.f === 'f-meander' && worn.st === 's-laconic' && worn.ins === 'in-laconia' && worn.s === 'hoplon' && worn.ch === 'c-lambda' && worn.fp === 'phalanx' && worn.e === 'e-lambda' && worn.worn >= 13, worn);
  if (tag === 'phone') check('phone: nothing wider than the screen', look.wide <= 0, look.wide);
  await page.evaluate(() => { document.getElementById('sp-test')?.remove();location.hash = '#nation'; });await sleep(700);
  await page.screenshot({ path: path.join(OUT, `spartan-pack-${tag}-nation.png`) });
  await page.evaluate(() => { location.hash = '#map'; });await sleep(1200);
  /* close in on the capital, so the terraces, the olives and the temple are drawn */
  const box = await page.evaluate(() => { const c = document.querySelector('canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (box) { await page.mouse.move(box.x, box.y); for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, -400); await sleep(120); } await sleep(800); }
  await page.screenshot({ path: path.join(OUT, `spartan-pack-${tag}-map.png`) });
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
await browser.close();server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
