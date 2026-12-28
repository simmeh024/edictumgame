import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The twenty pieces the Nation Identity Card Pack grew by, in the browser, on the page as built, with no Firestore (a local
// game) and the clock at 12:00 UTC on 4 January 2027: each drawn by the game's own code, small and large; the four nation
// cards with their names whole, the lamp still for whoever wants no motion; the pack's card and its page in the Shop, at
// €2.49, every piece with its picture and its line; worn, each in its own slot; the paper and the perforated edge on the real
// world map, near and far; the poster; and the Visa Hall in Redecorate, tried on by a nation without the pack (and not
// saved) and kept by one with it. Light on a desktop and dark on a phone, side by side.
//   python3 build.py && node test/idcard-pack.mjs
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
const NOW = Date.UTC(2027, 0, 4, 12);
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'functions', 'shop-catalogue.json'), 'utf8')).products.idpack;
const NEW = CAT.grants.slice(-20), CARDS = ['cd-passport', 'cd-lamp', 'cd-boarding', 'cd-steel'];
const HALL = ['c_visarunner', 's_visabench', 'd_visadesk', 'l_visalamp', 'm_visaropes'];

async function run(theme, viewport, tag) {
  const phone = tag === 'phone', ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone, reducedMotion: phone ? 'reduce' : 'no-preference' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  const G = (f, x) => page.evaluate(f, x), shot = async n => { await G(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.screenshot({ path: path.join(OUT, `idcard-pack-${tag}-${n}.png`) }); };
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', phone ? 'Upper Transcarpathonia' : 'Norvheim'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await G(() => { location.hash = '#map'; }); await sleep(600);
  await G(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => G(() => (window.__game.S.nation.cities || []).length > 0));
  await G(t => { const Q = window.__game, n = Q.clone(Q.S.nation); delete n.onb; n.motto = 'Strength Through Paperwork'; n.ofc = { r: 'oval', t }; Q.commit(n); Q.render(); location.hash = '#nation'; }, NOW); await sleep(300);
  const own = on => G(([on, t]) => { const W = window.EDICTUM_PROBE.idc; W.shop().doc = on ? { owns: { idpack: t } } : { owns: {} }; W.enumShop(); window.__game.render(); }, [on, NOW - 864e5]);
  const sells = on => G(on => { const H = window.EDICTUM_PROBE.idc.shop(), S = window.__game.S; S.mode = on ? 'world' : 'local'; S.google = on ? 1 : 0; H.cfg = { on: true, env: 'live', now: Date.now(), prices: Object.assign({ founder: 'pri_f', vip: 'pri_v' }, on ? { idpack: 'pri_i' } : {}) }; H.statusAt = Date.now() + 1e9; }, on);

  /* ── every new piece, drawn by the game ── */
  await own(true);
  check(`${tag}: the pack's drawings come`, !!await until(() => G(() => !!window.EDICTUM_PROBE.idc.art())));
  const art = await G(NEW => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.idc, o = { bad: [], names: W.names(), ids: W.ids() };
    for (const id of NEW) for (const big of [0, 1]) { let h; try { h = W.piece(id, n, big); } catch (e) { h = 'ERR ' + e.message; } if (!h || /^ERR |undefined|NaN/.test(h)) o.bad.push([id, big, String(h).slice(0, 120)]); }
    const safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
    o.arms = safe(() => W.arms({ s: 'heater', d: 'plain', t: ['azure', 'argent'], c: 'c-finger', ct: 'argent', m: 0, on: 1 })); o.flag = safe(() => W.flag({ ...n.flag, e: 'e-finger' })); o.framed = safe(() => W.framed('f-corners', W.flag(n.flag), n)); o.pat = safe(() => W.pat('p-codelines', 3, n));
    o.land = safe(() => W.land(n, { big: 1, te: 'te-security', tb: 'tb-perf' })); o.stamp = safe(() => W.stamp('s-certified', n)); o.letter = safe(() => W.letter(n, 'We would be glad of an answer by the next post.')); o.note = safe(() => W.note(n, {})); o.back = safe(() => W.back(n, {})); o.med = safe(() => W.med(n, { x: 33 })); o.poster = safe(() => W.poster(n));
    return o; }, NEW);
  check(`${tag}: all twenty draw, small and large, with nothing undefined`, art.ids.length === 34 && NEW.length === 20 && NEW.every(id => art.ids.includes(id)) && !art.bad.length, art.bad);
  const parts = Object.entries(art).filter(([, v]) => typeof v === 'string');
  check(`${tag}: and so do the arms, the flag, its frame, the banner, the land, the stamp, a letter, both sides of the money, a portrait and the poster`, parts.length === 11 && parts.every(([, v]) => v.length > 400 && !/^ERR |undefined|NaN/.test(v)), parts.map(([k, v]) => [k, v.length, v.slice(0, 60)]));
  check(`${tag}: their names`, JSON.stringify(art.names) === JSON.stringify({ pat: 'Code Lines', emb: 'Fingerprint', strip: 'Hologram Thread', x33: 'Lanyard and pass', look: 'Data Page' }), art.names);

  /* ── the four cards, worn on the Nation page: the name whole and inside, the arms there ── */
  for (const cd of CARDS) {
    await G(cd => { const Q = window.__game, n = Q.clone(Q.S.nation); n.cz = Object.assign({}, n.cz || {}, { cd }); Q.commit(n); Q.render(); scrollTo(0, 0); }, cd);
    await until(() => G(cd => { const m = window.EDICTUM_PROBE.idc.css(), want = { 'cd-passport': 'page', 'cd-lamp': 'fibres', 'cd-steel': 'steel' }[cd]; return !want || m.includes(want); }, cd), 4000); await sleep(200);
    const r = await G(cd => { const h = document.querySelector('.hero.' + cd); if (!h) return null; const e = h.querySelector('.hero-name'), H = h.getBoundingClientRect(), R = document.createRange(); R.selectNodeContents(e); const q = [...R.getClientRects()].filter(b => b.width > 1), s = getComputedStyle(e);
      return { t: e.textContent.trim(), px: parseFloat(s.fontSize), in: q.length > 0 && q.every(b => b.left >= H.left - 1 && b.right <= H.right + 1 && b.top >= H.top - 1 && b.bottom <= H.bottom + 1), arms: !!h.querySelector('svg'), wide: document.documentElement.scrollWidth - innerWidth, moves: [...h.querySelectorAll('.idc-win,.idc-beam,.idc-cnt')].filter(x => getComputedStyle(x).animationName !== 'none').length }; }, cd);
    check(`${tag}: ${cd}: the nation's name whole and inside the card, nothing wider than the screen`, !!r && r.t.includes(phone ? 'Transcarpathonia' : 'Norvheim') && r.in && r.px >= 19 && r.arms && r.wide <= 0, r);
    /* Potentia at the top right, on nothing else the corner holds */
    const pot = await G(cd => { const h = document.querySelector('.hero.' + cd), b = h && h.querySelector('.hero-potentia .potentia-badge'); if (!b) return null; b.querySelector('b').textContent = '1030'; b.querySelector('span').textContent = 'Legendarius';
      const p = b.getBoundingClientRect(), H = h.getBoundingClientRect(), hit = q => q.width > 1 && q.height > 1 && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1, R = document.createRange();
      const boxes = ['.id-ser', '.idc-no', '.idc-chip', '.hero-pen-banner', '.idc-lab', '.hero-pre'].flatMap(s => { const e = h.querySelector(s); if (!e || getComputedStyle(e).display === 'none') return []; if (!e.textContent.trim() || /pen|idc-(no|chip)/.test(s)) return [[s, [e.getBoundingClientRect()]]]; R.selectNodeContents(e); return [[s, [...R.getClientRects()]]]; });
      return { over: boxes.filter(([, q]) => q.some(hit)).map(([s]) => s), in: p.left >= H.left && p.right <= H.right, above: p.bottom <= h.querySelector('.hero-name').getBoundingClientRect().top + 8 }; }, cd);
    check(`${tag}: ${cd}: Potentia inside the card and above the name, over nothing else`, !!pot && !pot.over.length && pot.in && pot.above, pot);
    if (cd === 'cd-lamp') check(`${tag}: the lamp ${phone ? 'stands still where motion is not wanted' : 'passes over the card'}`, !!r && (phone ? r.moves === 0 : r.moves > 0), r);
    await page.locator('.hero.' + cd).first().screenshot({ path: path.join(OUT, `idcard-pack-${tag}-${cd}.png`) });
  }

  /* ── the Shop: the card, the page and every piece on it ── */
  await own(false); await sells(true); await G(() => { location.hash = '#shop'; window.__game.render(); });
  await page.waitForSelector('.shop-cd[data-p="idpack"]', { timeout: 9000 });
  await until(() => G(() => { const i = document.querySelector('.shop-cd[data-p="idpack"] .shp-bg'); return !i || i.complete; }));
  const card = await G(() => { const c = document.querySelector('.shop-cd[data-p="idpack"]'); c.scrollIntoView({ block: 'center' }); return { t: c.textContent.replace(/\s+/g, ' '), pics: c.querySelectorAll('.shp-a').length }; });
  check(`${tag}: its card: three pieces and €2.49`, /Nation Identity Card Pack/.test(card.t) && /€2\.49/.test(card.t) && card.pics === 3, card);
  await sleep(250); await shot('shop');
  await G(() => document.querySelector('.shop-cd-open[data-p="idpack"]').click()); await page.waitForSelector('.shop-dr .shop-idpack');
  await until(() => G(() => [...document.querySelectorAll('.shop-dr img')].every(i => i.complete)));
  const pg = await G(() => { const d = document.querySelector('.shop-dr'), tiles = [...d.querySelectorAll('.shp-tile')];
    return { n: tiles.length, words: [...d.querySelectorAll('.shp-words li')].filter(l => /: .{8,}\.$/.test(l.textContent)).length, cut: d.scrollWidth - d.clientWidth,
      bad: tiles.filter(x => { const a = x.querySelector('.shp-a'); return !a || !a.children.length || /undefined|NaN/.test(a.innerHTML); }).map(x => x.dataset.id),
      small: tiles.filter(x => { const r = x.querySelector('.shp-a').firstElementChild?.getBoundingClientRect(), b = x.getBoundingClientRect(); return !r || r.width < 14 || r.height < 6 || r.right > b.right + 3 || r.left < b.left - 3; }).map(x => x.dataset.id), buy: d.querySelectorAll('[data-act="shop-buy"][data-p="idpack"]').length }; });
  /* the older pieces have checks of their own (test/shop-pages.mjs); a nameplate is as long as the name on it */
  check(`${tag}: its page: thirty-four pictures and lines, each inside its tile`, pg.n === 34 && pg.words === 34 && !pg.bad.length && !pg.small.filter(id => id !== 'np-holo').length && pg.cut <= 0 && pg.buy === 1, pg);
  await shot('page');
  /* one by one in the large picture: inside it, and none empty */
  const big = [];
  for (const id of NEW) {
    await G(id => { const H = window.EDICTUM_PROBE.idc.shop(); H.pc = id; H.at = 'all'; window.__game.render(); const t = document.querySelector(`.shop-dr .shp-tile[data-id="${id}"]`); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }, id);
    await until(() => G(() => [...document.querySelectorAll('.shp-pv img')].every(i => i.complete)), 3000);
    big.push(await G(id => { const v = document.querySelector('.shp-pv'), a = v.querySelector('.shp-a'), c = a && a.firstElementChild, B = v.getBoundingClientRect(), b = c && c.getBoundingClientRect(); return { id, on: document.querySelector('.shp-tile[aria-pressed="true"]')?.dataset.id, w: b && Math.round(b.width), h: b && Math.round(b.height), out: !b || b.left < B.left - 2 || b.right > B.right + 2 || b.top < B.top - 2 || b.bottom > B.bottom + 2, pic: [...v.querySelectorAll('.sg-pic')].map(i => i.naturalWidth) }; }, id));
    await sleep(80); await page.locator('.shop-dr').screenshot({ path: path.join(OUT, `idcard-pack-${tag}-piece-${id}.png`) });
  }
  check(`${tag}: each of them large in the preview, inside it`, big.every(x => x.on === x.id && x.w > 40 && x.h > 14 && !x.out), big.filter(x => x.on !== x.id || !(x.w > 40 && x.h > 14) || x.out));
  check(`${tag}: the Visa Hall as a picture`, big.find(x => x.id === 'of-visahall').pic[0] === 1120, big.filter(x => x.pic.length));
  check(`${tag}: nothing wider than the screen`, await G(() => document.documentElement.scrollWidth - innerWidth) <= 0);
  await page.keyboard.press('Escape'); await until(() => G(() => !document.querySelector('.shop-dr')));

  /* ── the Visa Hall, tried on without the pack: shown, marked, with the way to the Shop, and not saved ── */
  await until(() => G(() => { const E = window.EDICTUM_PROBE.OFE(); return !!E.ofcDecGet() && !!E.OFC_DEC.j; }));
  const open = async set => { await G(set => window.EDICTUM_PROBE.OFE().ofeOpen(set), set); return until(() => G(() => { const O = window.EDICTUM_PROBE.OFE().OFE; return O.on && !!document.querySelector('.ofe-setc') && O.d.p.map(q => q.k); })); };
  const tried = await open('visahall'), c1 = await G(() => { const c = [...document.querySelectorAll('.ofe-setc')].find(x => x.querySelector('b').textContent === 'The Visa Hall'); return { t: c && c.textContent.replace(/\s+/g, ' '), shop: !!(c && c.querySelector('[data-ofe="shop"][data-v="visahall"]')), out: window.EDICTUM_PROBE.OFE().ofeOut(window.__game.S.nation) }; });
  check(`${tag}: without the pack the hall can be tried on, its card leading to the Shop`, !!tried && HALL.every(k => tried.includes(k)) && c1.shop && /Not yours/.test(c1.t), { tried, c1 });
  check(`${tag}: and none of it would be saved`, c1.out.d === null && c1.out.dropped > 0, c1.out);
  await G(() => document.querySelector('.ofe-setc [data-ofe="shop"][data-v="visahall"]').click());
  check(`${tag}: “See the pack” leaves Redecorate for its page in the Shop, open on the hall`, !!await until(() => G(() => !!document.querySelector('.shop-dr .shop-idpack') && document.querySelector('.shp-tile[aria-pressed="true"]')?.dataset.id === 'of-visahall' && !window.EDICTUM_PROBE.OFC().OFC.on)), await G(() => location.hash));
  await page.keyboard.press('Escape'); await until(() => G(() => !document.querySelector('.shop-dr')), 3000);

  /* ── owned: worn in every slot, the hall kept ── */
  await own(true);
  const worn = await G(() => { const Q = window.__game, W = window.EDICTUM_PROBE.idc, n = Q.clone(Q.S.nation);
    n.cz = Object.assign({}, n.cz || {}, { te: 'te-security', tb: 'tb-perf', pn: 'pn-frontier', cd: 'cd-passport', t: 't-documented', p: 'p-codelines', f: 'f-corners', st: 's-certified', a: Object.assign({}, (n.cz || {}).a || window.EDICTUM_PROBE.sp.defArms(n), { c: 'c-finger' }) });
    n.flag = Object.assign({}, n.flag, { e: 'e-finger' }); n.rpt = { s: 'leader:x', l: { s: 3, x: 33 } }; Q.commit(n); Q.render();
    const c = window.EDICTUM_PROBE.sp.cz(Q.S.nation); return { c: [c.te, c.tb, c.pn, c.cd, c.t, c.p, c.f, c.st, c.a && c.a.c, Q.S.nation.flag.e], worn: W.worn(Q.S.nation) }; });
  check(`${tag}: owned, every slot keeps its piece`, worn.c.join() === 'te-security,tb-perf,pn-frontier,cd-passport,t-documented,p-codelines,f-corners,s-certified,c-finger,e-finger' && worn.worn.length >= 11 && worn.worn.includes('rp-lanyard'), worn);
  const mine = await open('visahall'); await until(() => G(() => [...document.querySelectorAll('#ofe-pic image')].length > 5)); await sleep(700); await shot('office-edit');
  const saved = await G(() => { const E = window.EDICTUM_PROBE.OFE(), n = window.__game.S.nation, o = E.ofeOut(n), first = document.querySelector('.ofe-setc'); E.ofeSave(); const d = window.__game.S.nation.ofc.d || {}; return { dropped: o.dropped, first: first && first.textContent.replace(/\s+/g, ' ').trim().slice(0, 60), yours: /Yours/.test(first && first.textContent), f: d.f, wp: d.wp, wc: d.wc, p: (d.p || []).map(q => q[0]), worn: window.EDICTUM_PROBE.idc.worn(window.__game.S.nation).includes('of-visahall') }; });
  check(`${tag}: with the pack the whole hall is kept, first among the sets`, !!mine && saved.dropped === 0 && saved.f === 'visaterrazzo' && saved.wp === 'visapanel' && saved.wc === 'visagreen' && HALL.every(k => saved.p.includes(k)) && /^The Visa Hall\s*Shop/.test(saved.first) && saved.yours && saved.worn, saved);
  await G(() => { const E = window.EDICTUM_PROBE.OFE(); if (E.OFE.on) E.ofeExit(); }); await sleep(900); await shot('office');
  check(`${tag}: the leader at the desk wears the lanyard`, await G(() => window.EDICTUM_PROBE.OFC().ofcLook(window.__game.S.nation).x) === 33);
  await page.keyboard.press('Escape'); await until(() => G(() => !window.EDICTUM_PROBE.OFC().OFC.on), 3000);

  /* ── the real world map, near and far, and the poster made from it ── */
  await G(() => { location.hash = '#map'; }); await sleep(1100); await G(() => document.querySelector('[data-act="map-home"]')?.click()); await sleep(900);
  for (let k = 0; k < 3; k++) { await G(() => document.querySelector('[data-act="map-zoom"][data-d="1"]')?.click()); await sleep(400); }
  /* the paper is one fill of a tile, and the edge a filled white line with a dark one in it */
  const spy = () => G(async () => { const P = CanvasRenderingContext2D.prototype, f = P.fill, s = P.stroke, o = { tile: 0, edge: 0, line: 0 }; P.fill = function (...a) { if (this.fillStyle instanceof CanvasPattern) o.tile++; if (this.fillStyle === '#fffdf6' && a[0] instanceof Path2D) o.edge++; return f.apply(this, a); }; P.stroke = function (...a) { if (this.strokeStyle === '#1c2b4a' && a[0] instanceof Path2D) o.line++; return s.apply(this, a); };
    const t = performance.now(); document.querySelector('[data-act="map-home"]')?.click(); window.__game.render(); await new Promise(r => setTimeout(r, 1500)); P.fill = f; P.stroke = s; o.ms = Math.round(performance.now() - t); return o; });
  const near = await spy(); check(`${tag}: on the world map the land is security paper with a perforated edge`, near.tile > 0 && near.edge > 0 && near.line > 0, near); await shot('map');
  const poster = await G(async () => { const c = await window.EDICTUM_PROBE.idc.render('portrait', false); const g = c.getContext('2d'), at = (x, y) => [...g.getImageData(Math.round(c.width * x), Math.round(c.height * y), 1, 1).data].slice(0, 3); return { w: c.width, h: c.height, cover: at(.005, .5), foot: at(.03, .985) }; });
  check(`${tag}: the poster is an open passport: a wine-red cover round it and the machine's lines on white at the foot`, poster.w >= 1000 && poster.h > poster.w && poster.cover[0] > poster.cover[1] * 2 && poster.foot.every(v => v > 235), poster);

  /* ── the Nation page with all of it on ── */
  await G(() => { location.hash = '#nation'; window.__game.render(); }); await sleep(700); await G(() => scrollTo(0, 0)); await sleep(100);
  check(`${tag}: nothing wider than the screen on the Nation page`, await G(() => document.documentElement.scrollWidth - innerWidth) <= 0); await shot('nation');
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
const only = process.env.ONLY; /* desk or phone, for one of the two by itself */
await Promise.all([['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']].filter(a => !only || a[2] === only).map(a => run(...a).catch(e => check(`${a[2]}: ran to the end`, false, e.message))));
await browser.close(); server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
