import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Signature Set in the browser, on the page as built, with no Firestore (a local game, the server's answers stood in for)
// and the clock at 12:00 UTC on 3 February 2027, the day after the Founder's Package has gone: its card across the Shop, its
// page with the case and the packs laid in it before a cent is paid, every piece with its picture and its line; the case that
// comes once it is paid for, opened, two packs chosen and signed for; "Later" and the way back; a nation that has the Card
// Pack already; the pieces worn; and without motion for whoever asked. Light on a desktop, dark on a phone, side by side.
//   python3 build.py && node test/signature-set.mjs
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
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
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 9000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }
const NOW = Date.UTC(2027, 1, 3, 12);
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'functions', 'shop-catalogue.json'), 'utf8')).products;
const SOLD = Object.keys(CAT).filter(p => CAT[p].kind === 'once' && p !== 'founder' && !(Date.parse(CAT[p].until) <= NOW));

async function run(theme, viewport, tag) {
  const phone = tag === 'phone', ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone, reducedMotion: phone ? 'reduce' : 'no-preference' }), page = await ctx.newPage(), errors = [], nation = phone ? 'The Serene Republic of Port Candle' : 'Norvheim';
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  const G = (f, x) => page.evaluate(f, x), shot = async n => { await G(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.screenshot({ path: path.join(OUT, `signature-set-${tag}-${n}.png`) }); };
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', nation); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await G(() => { location.hash = '#map'; }); await sleep(600);
  await G(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => G(() => (window.__game.S.nation.cities || []).length > 0));
  await until(() => G(() => !!window.EDICTUM_PROBE.ns));
  await G(sold => {
    const Q = window.__game, n = Q.clone(Q.S.nation); delete n.onb; Q.commit(n); const H = window.H = window.EDICTUM_PROBE.ns.shop(); Q.S.mode = 'world'; Q.S.google = 1; window.asked = [];
    H.cfg = { on: true, env: 'live', now: Date.now(), prices: Object.fromEntries([...sold, 'vip', 'vipyear', 'giftvip'].map(p => [p, 'pri_' + p])) }; H.doc = {}; H.cached = false; H.statusAt = Date.now() + 1e9;
    /* the server: a pick is kept as functions/shop.js keeps it */
    const say = async d => { window.asked.push(d); if (d.step === 'spick') { if (window.refuse) { const e = window.refuse; window.refuse = null; throw Object.assign(new Error(e[1]), { code: e[0] }); } H.doc.set.p.push(...d.p); for (const p of d.p) H.doc.owns[p] = Date.now(); window.EDICTUM_PROBE.ns.enumShop(); return { ok: true, set: H.doc.set }; } return {}; };
    const use = window.claude && window.claude.use ? window.claude.use.bind(window.claude) : null;
    Object.defineProperty(window, 'claude', { configurable: true, value: { ...(window.claude || {}), use: k => k !== 'shop' ? (use ? use(k) : null) : Promise.resolve({ request: say, checkout: async () => ({ opened: true }), close() {} }) } });
    window.EDICTUM_PROBE.ns.enumShop(); location.hash = '#shop';
  }, SOLD);
  await page.waitForSelector('.nss-cd'); await until(() => G(() => document.querySelector('.nss-cd .nsc-pen svg') && document.querySelector('.nss-cd .shp-bg')));

  /* ── the card across the Shop ── */
  const card = await G(() => { const c = document.querySelector('.nss-cd'), g = document.querySelector('.shop-grid').getBoundingClientRect(), r = c.getBoundingClientRect(); return { first: document.querySelector('.shop-grid').firstElementChild === c, full: Math.abs(r.width - g.width) < 3, text: c.textContent.replace(/\s+/g, ' '), name: c.querySelector('.nsc-satin b').textContent, over: document.documentElement.scrollWidth - innerWidth }; });
  check(`${tag}: the set has the first place and the whole width, with what is in it and its price`, card.first && card.full && card.over <= 0 && /16 pieces/.test(card.text) && /The Card Pack/.test(card.text) && /Two packs you choose/.test(card.text) && /€4\.99/.test(card.text) && card.name === nation, card);
  await G(() => document.querySelector('.nss-cd').scrollIntoView({ block: 'center' })); await sleep(300); await shot('shop');
  /* the page live, the price not set yet: nobody is offered it */
  const none = await G(async () => { const H = window.H, wait = () => new Promise(r => setTimeout(r, 300)); delete H.cfg.prices.signpack; window.__game.render(); await wait(); const o = { card: !!document.querySelector('.nss-cd'), others: document.querySelectorAll('.shop-grid .shop-cd').length }; H.dr = 'signpack'; window.__game.render(); await wait(); o.buy = !!document.querySelector('[data-act="shop-buy"][data-p="signpack"],[data-act="shop-bag"][data-p="signpack"]'); H.dr = ''; H.cfg.prices.signpack = 'pri_signpack'; window.__game.render(); return o; });
  check(`${tag}: without its price it is not in the Shop and cannot be bought`, !none.card && !none.buy && none.others > 5, none); await page.waitForSelector('.nss-cd');

  /* ── its page: the case, the packs laid in it, the pieces ── */
  await page.click('.nss-cd .shop-cd-open'); await page.waitForSelector('.shop-dr .nss-pv .nsc'); await sleep(400); await shot('page');
  const offer = await G(() => ({ packs: [...document.querySelectorAll('.shop-dr .nss-pk')].map(b => b.dataset.p), tiles: document.querySelectorAll('.shop-dr .shp-tile').length, bare: [...document.querySelectorAll('.shop-dr .nss-pk')].filter(b => !b.querySelector('.shp-th svg, .shp-th img')).map(b => b.dataset.p), text: document.querySelector('.shop-dr').textContent.replace(/\s+/g, ' ') }));
  check(`${tag}: every pack on sale can be chosen, but not the Card Pack inside it or the set itself`, offer.packs.length === SOLD.filter(p => !['signpack', 'idpack'].includes(p)).length && !offer.packs.includes('idpack') && !offer.packs.includes('signpack') && !offer.bare.length, { n: offer.packs.length, bare: offer.bare });
  check(`${tag}: its own pieces and the case have a tile each`, offer.tiles === CAT.signpack.grants.length + 1, offer.tiles);
  check(`${tag}: the page says what it costs and what comes with it, and promises no saving`, /€4\.99/.test(offer.text) && /The whole Nation Identity Card Pack/.test(offer.text) && !/worth|save/i.test(offer.text.replace(/saved for later|Save it for later/gi, '')), offer.text.slice(0, 600));
  const pick = async p => { await page.click(`[data-act="ns-pick"][data-p="${p}"]`); await sleep(120); };
  await pick('sagapack'); await pick('glasspack');
  const two = await G(() => ({ on: [...document.querySelectorAll('.shop-dr .nss-pk[aria-pressed="true"]')].map(b => b.dataset.p), slots: [...document.querySelectorAll('.shop-dr .nss-pv .nsc-slot.full b')].map(b => b.textContent), focus: document.activeElement?.dataset.p, kept: JSON.parse(localStorage.getItem('edictum.shop.set')) }));
  check(`${tag}: the packs chosen lie in the case, are kept on the device, and the focus stays`, two.on.length === 2 && two.slots.join() === 'Saga,Stained Glass' && two.kept.join() === 'sagapack,glasspack' && two.focus === 'glasspack', two);
  await G(() => document.querySelector('.shop-dr .nss-packs').scrollIntoView({ block: 'center' })); await sleep(350); await shot('chosen');
  await pick('medpack'); const three = await G(() => [...document.querySelectorAll('.shop-dr .nss-pv .nsc-slot.full b')].map(b => b.textContent));
  check(`${tag}: a third takes the place of the first`, three.join() === 'Stained Glass,Medieval', three);
  /* every piece: a picture and a line of its own */
  const pieces = [];
  for (const id of CAT.signpack.grants) {
    await G(id => { window.H.pc = id; window.__game.render(); }, id); await sleep(60);
    pieces.push(await G(id => { const v = document.querySelector('.shop-dr .shp-pv>.shp-a'), r = v && v.firstElementChild && v.firstElementChild.getBoundingClientRect(), p = document.querySelector('.shop-dr .shp-pv').getBoundingClientRect(); return { id, w: r && Math.round(r.width), h: r && Math.round(r.height), out: r && (r.left < p.left - 2 || r.right > p.right + 2), cap: document.querySelector('.shop-dr .shp-cap').textContent.trim() }; }, id));
    if (['cd-signature', 'lp-i-signature', 'f-signature', 'bg-signet', 'c-goldnib', 's-firsthand', 'rp-penpocket', 'pb-signature', 'np-signature', 'ls-ns-nib', 'lg-ns-paraph', 'p-paraph', 't-signatory', 'e-goldnib'].includes(id)) await page.locator('.shop-dr .shp-l').screenshot({ path: path.join(OUT, `signature-set-${tag}-piece-${id}.png`) });
  }
  /* the nation card: its flag is there, and no line runs into the flourish */
  await G(() => { window.H.pc = 'cd-signature'; window.__game.render(); }); await sleep(120);
  const face = await G(phone => { const h = document.querySelector('.shop-dr .shp-pv .hero.cd-signature'); if (!h) return null; const R = h.getBoundingClientRect(), z = R.width / h.offsetWidth, a = getComputedStyle(h, '::after'), W = h.offsetWidth - 22; const m = /^min\(([\d.]+)%, ([\d.]+)px\)/.exec(a.backgroundSize), w = Math.min(W * m[1] / 100, +m[2]), hgt = w * .34, right = phone ? 12 : 24, low = phone ? 10 : 26;
    const F = { l: h.offsetWidth - 11 - right - w, t: h.offsetHeight - 11 - low - hgt }, hit = []; for (const e of h.querySelectorAll('.hero-pre,.hero-name,.hero-motto,.hero-lead,.hero-cat,.hero-blurb')) { const g = document.createRange(); g.selectNodeContents(e); for (const r of g.getClientRects()) if ((r.right - R.left) / z > F.l + 6 && (r.bottom - R.top) / z > F.t + 6) hit.push(e.className); }
    const f = h.querySelector('.flag-frame svg').getBoundingClientRect(); return { flag: Math.round(f.width / z), hit: [...new Set(hit)], F, size: a.backgroundSize }; }, phone);
  check(`${tag}: the nation card shows its flag, and its flourish crosses no line`, !!face && face.flag > 90 && !face.hit.length, face);
  check(`${tag}: each of the fourteen pieces has a picture that fits and a line`, pieces.every(p => p.w > 20 && p.h > 12 && !p.out && p.cap.length > 24 && !/undefined|NaN/.test(p.cap)), pieces.filter(p => !(p.w > 20 && p.h > 12 && !p.out && p.cap.length > 24)));

  /* ── paid for: the case comes, opens, and is signed for ── */
  await G(() => { window.H.dr = ''; window.H.doc = { owns: { signpack: Date.now() }, set: { n: 2, p: [] } }; window.EDICTUM_PROBE.ns.enumShop(); window.__game.render(); });
  check(`${tag}: a choice left open is said over the Shop`, await until(() => G(() => /Two packs still to choose/.test(document.querySelector('.nss-band')?.textContent || ''))));
  /* it opens 0.7 s after it came: how it came is noted as it comes, not when a busy computer gets to looking */
  await G(() => { new MutationObserver((_, o) => { const c = document.querySelector('#nss .nsc'); if (c) { window.cameShut = c.classList.contains('shut'); o.disconnect(); } }).observe(document.documentElement, { childList: true, subtree: true }); window.EDICTUM_NS = 1; }); await page.waitForSelector('#nss .nsc', { timeout: 6000 });
  if (!phone) { check('desktop: the case arrives shut', await G(() => window.cameShut)); await shot('arrives'); }
  await until(() => G(() => !document.querySelector('#nss .nsc').classList.contains('shut'))); await sleep(phone ? 200 : 1700); await shot('open');
  const open = await G(() => ({ ok: document.getElementById('nss-ok').textContent, dis: document.getElementById('nss-ok').disabled, slots: [...document.querySelectorAll('#nss .nsc-slot.full b')].map(b => b.textContent), wide: document.querySelector('#nss').scrollWidth - document.querySelector('#nss').clientWidth }));
  check(`${tag}: it brings the packs chosen before, ready to be signed for`, !open.dis && open.ok === 'Sign for Stained Glass and Medieval' && open.slots.length === 2 && open.wide <= 0, open);
  await page.click('#nss [data-p="medpack"]'); await sleep(100);
  const one = await G(() => ({ ok: document.getElementById('nss-ok').textContent, dis: document.getElementById('nss-ok').disabled })); check(`${tag}: with one taken out it asks for one more`, one.dis && one.ok === 'Choose one more', one);
  await page.keyboard.press('Escape'); check(`${tag}: Escape puts it away, and it does not come back by itself`, await until(() => G(() => !document.getElementById('nss')), 2000) && (await sleep(2000), await G(() => !document.getElementById('nss'))));
  await page.click('[data-act="ns-open"]'); await page.waitForSelector('#nss .nsc'); await page.click('#nss [data-p="floatpack"]');
  await G(() => { window.refuse = ['unavailable', 'offline']; }); await until(() => G(() => !document.getElementById('nss-ok').disabled)); await page.click('#nss-ok');
  check(`${tag}: when the server cannot be reached the choice is kept`, await until(() => G(() => /could not be reached/.test(document.getElementById('nss-err')?.textContent || '') && !document.getElementById('nss-err').hidden && document.querySelectorAll('#nss .nsc-slot.full').length === 2)));
  await page.click('#nss-ok'); await page.waitForSelector('#nss-wear'); await sleep(phone ? 200 : 1500);
  const done = await G(() => ({ h: document.getElementById('nss-h').textContent, asked: window.asked.filter(d => d.step === 'spick').pop(), signed: document.querySelector('#nss .nsc').classList.contains('signed'), way: getComputedStyle(document.querySelector('#nss .nsc-way')).animationName, leaf: document.querySelectorAll('.nss-leaf i').length, focus: document.activeElement.id, kept: localStorage.getItem('edictum.shop.set') }));
  check(`${tag}: signed for: the server is asked once with both, the flourish is written${phone ? ' at once' : ''}, and the choice is cleared`, /Stained Glass and Floating World are yours/.test(done.h) && done.asked.p.join() === 'glasspack,floatpack' && done.signed && (phone ? done.way === 'none' && !done.leaf : done.way === 'nsWrite') && done.kept === '[]' && done.focus === 'nss-wear', done); await shot('signed');
  await page.click('#nss-wear'); await sleep(300);
  const worn = await G(() => { const W = window.EDICTUM_PROBE.ns, n = window.__game.S.nation; return { worn: W.worn(n), badge: W.badge(n, 1), left: W.left() }; });
  check(`${tag}: the set worn in one press, the signet beside the name`, ['bg-signet', 'cd-signature', 'np-signature', 'c-goldnib', 'f-signature', 'p-paraph', 's-firsthand', 't-signatory', 'lp-i-signature', 'ls-ns-nib', 'lg-ns-paraph'].every(id => worn.worn.includes(id)) && /ns-signet sm/.test(worn.badge) && worn.left === 0, worn);
  await G(() => { location.hash = '#nation'; }); await page.waitForSelector('.hero.cd-signature'); await sleep(700); await G(() => scrollTo(0, 0)); await shot('nation');
  const hero = await G(() => { const h = document.querySelector('.hero.cd-signature'), n = h.querySelector('.hero-name'), r = n.getBoundingClientRect(), b = h.getBoundingClientRect(); return { sig: !!h.querySelector('.ns-signet'), in: r.right <= b.right + 1, over: document.documentElement.scrollWidth - innerWidth }; });
  check(`${tag}: the nation’s page: the card, the signet, nothing past the edge`, hero.sig && hero.in && hero.over <= 0, hero);

  /* ── Mine, and a nation that has the Card Pack already ── */
  await G(() => { location.hash = '#shop'; window.H.tab = 'mine'; window.__game.render(); }); await page.waitForSelector('.shp-row');
  const mine = await G(() => [...document.querySelectorAll('.shp-row')].map(r => r.textContent.replace(/\s+/g, ' ')));
  check(`${tag}: Mine: the set, the Card Pack that came with it and the packs chosen, each with where it is from`, mine.length === 4 && mine.some(t => /Signature Set/.test(t)) && mine.some(t => /Comes with your Signature Set/.test(t)) && mine.filter(t => /Chosen with your Signature Set/.test(t)).length === 2, mine); await shot('mine');
  await G(() => { Object.assign(window.H, { tab: 'packs', doc: { owns: { idpack: 1 } }, dr: 'signpack', pc: '' }); window.EDICTUM_PROBE.ns.enumShop(); window.__game.render(); }); await page.waitForSelector('.shop-dr .nss-pv .nsc');
  const has = await G(() => ({ slots: document.querySelectorAll('.shop-dr .nss-pv .nsc-slot').length, text: document.querySelector('.shop-dr').textContent }));
  check(`${tag}: who has the Card Pack chooses three packs instead`, has.slots === 3 && /You have the Card Pack already, so you choose three packs instead of two/.test(has.text), has.slots); await shot('three');
  /* nearly every pack owned: nothing to sell it with */
  await G(ps => { window.H.doc = { owns: Object.fromEntries(ps.map(p => [p, 1])) }; window.EDICTUM_PROBE.ns.enumShop(); window.__game.render(); }, SOLD.filter(p => !['signpack', 'sagapack'].includes(p)));
  check(`${tag}: too few packs left to choose, and no button to pay`, await until(() => G(() => /too few left to choose/.test(document.querySelector('.shop-dr').textContent) && !document.querySelector('.shop-dr [data-act="shop-buy"][data-p="signpack"]'))));
  check(`${tag}: no errors on the page`, !errors.length, errors.slice(0, 4));
  await ctx.close();
}
try { const r = await Promise.allSettled([run('light', { width: 1360, height: 860 }, 'desktop'), run('dark', { width: 390, height: 844 }, 'phone')]); for (const x of r) if (x.status === 'rejected') { failed++; console.log('FAIL', x.reason); } }
finally { await browser.close(); server.close(); }
console.log(failed ? `${failed} FAILED` : 'signature-set: all good');
process.exit(failed ? 1 : 0);
