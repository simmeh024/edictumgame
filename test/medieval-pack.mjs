import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Medieval Pack in the browser, on the page as built, with no Firestore (a local game) and the clock at 12:00 UTC on
// 4 January 2027: its thirty-two pieces drawn by the game's own code; its card and its page in the Shop, every piece with
// its picture and its line; worn, each in its own slot; the indenture's cut edge; the words inside the bar of the market
// cross's stamp; the Scriptorium in Redecorate, tried on by a nation without the pack (and not saved) and kept by one with
// it; Danse Macabre in the Anthem Studio, closed and then open; the strips and the wall on the world map itself; and none of
// it named anywhere while the Shop does not sell it. Light on a desktop and dark on a phone, side by side.
//   python3 build.py && node test/medieval-pack.mjs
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
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'functions', 'shop-catalogue.json'), 'utf8')).products.medpack;
const HALL = ['c_scriptlaby', 's_scriptsettle', 'd_scripttable', 'l_scriptwheel', 'm_scriptcat'];

async function run(theme, viewport, tag) {
  const phone = tag === 'phone', ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  const shot = async n => { await G(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.screenshot({ path: path.join(OUT, `medieval-pack-${tag}-${n}.png`) }); }, G = (f, x) => page.evaluate(f, x);
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', phone ? 'Port Candle' : 'Norvheim'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await G(() => { location.hash = '#map'; }); await sleep(600);
  await G(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => G(() => (window.__game.S.nation.cities || []).length > 0));
  /* an office to furnish and an open Anthem Studio, as an older nation has */
  await G(t => { const Q = window.__game, n = Q.clone(Q.S.nation); delete n.onb; n.ofc = { r: 'oval', t }; n.anthU = t - 864e5; n.anthP = 0; Q.commit(n); Q.render(); location.hash = '#nation'; }, NOW); await sleep(300);
  const own = on => G(([on, t]) => { const W = window.EDICTUM_PROBE.md; W.shop().doc = on ? { owns: { medpack: t } } : { owns: {} }; W.enumShop(); window.__game.render(); }, [on, NOW - 864e5]);
  const sells = on => G(on => { const H = window.EDICTUM_PROBE.md.shop(), S = window.__game.S; S.mode = on ? 'world' : 'local'; S.google = on ? 1 : 0; H.cfg = { on: true, env: 'live', now: Date.now(), prices: Object.assign({ tulippack: 'pri_t' }, on ? { medpack: 'pri_m' } : {}) }; H.statusAt = Date.now() + 1e9; }, on);

  /* ── not sold yet: the office, the hall and the pack are nowhere to be read ── */
  await own(false); await G(() => { const H = window.EDICTUM_PROBE.md.shop(); H.cfg = { on: true, env: 'live', now: Date.now(), prices: { tulippack: 'pri_t' } }; });
  await until(() => G(() => { const E = window.EDICTUM_PROBE.OFE(); return !!E.ofcDecGet() && !!E.OFC_DEC.j; }));
  const before = await G(() => { const E = window.EDICTUM_PROBE.OFE(); E.ofeOpen(''); E.OFE.tab = 'sets'; return true; });
  const hid = await until(() => G(() => document.querySelectorAll('.ofe-setc').length && [...document.querySelectorAll('.ofe-setc b')].map(b => b.textContent)));
  const tabs = {};
  for (const t of ['floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) { await page.click(`.ofe-tabs [data-ofe="tab"][data-v="${t}"]`); await sleep(60); tabs[t] = await G(() => (document.querySelector('#ofc-st') || document.body).innerHTML.match(/(?:\b._)script|scripttiles|scriptvine|scriptstone/g)?.length || 0); }
  check(`${tag}: before the Shop sells it, no Scriptorium in Redecorate`, before && hid && !hid.includes('The Scriptorium') && Object.values(tabs).every(v => !v), { hid, tabs });
  await G(() => window.EDICTUM_PROBE.OFE().ofeExit()); await sleep(100); await page.keyboard.press('Escape'); await until(() => G(() => !window.EDICTUM_PROBE.OFC().OFC.on), 3000);

  /* ── every piece, drawn by the game ── */
  await own(true);
  /* the words in old letters stand on the page before the pictures come, and are filled in with them */
  await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.md, d = document.createElement('div'); d.id = 'md-wait'; d.hidden = true; d.innerHTML = W.piece('in-bearer', n, 1) + W.piece('lg-md-mark', n, 1) + W.stamp('s-marketcross', n); document.body.appendChild(d); });
  check(`${tag}: the pack's drawings come`, !!await until(() => G(() => !!window.EDICTUM_PROBE.md.art())));
  const said = await G(() => { const d = document.getElementById('md-wait'), o = [...d.querySelectorAll('path[data-md]')].map(e => [e.dataset.md, e.getAttribute('d').length]); d.remove(); return o; });
  check(`${tag}: “Let the bearer pass”, “By my mark” and the market cross's stamp get their words with the pictures`, said.map(x => x[0]).join() === 'L,bearer,mark,cross,cried' && said.every(x => x[1] > 150), said);
  await until(() => G(() => /svg|img/.test(window.EDICTUM_PROBE.md.piece('pb-drummer', window.__game.S.nation, 1))));
  const art = await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.md, o = { bad: [], names: W.names(), ids: W.ids() };
    for (const id of W.ids()) for (const big of [0, 1]) { let h; try { h = W.piece(id, n, big); } catch (e) { h = 'ERR ' + e.message; } if (!h || /^ERR |undefined|NaN/.test(h)) o.bad.push([id, big, String(h).slice(0, 120)]); }
    const safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
    o.arms = safe(() => W.arms({ s: 'tracery', d: 'plain', t: ['azure', 'or'], c: 'c-oakcat', ct: 'or', m: 0, on: 1 })); o.flag = safe(() => W.flag({ ...n.flag, p: 'mantling', e: 'e-drumcat' })); o.framed = safe(() => W.framed('f-abbey', W.flag(n.flag)));
    o.land = safe(() => W.land(n, { big: 1, te: 'te-strips', tb: 'tb-castle' })); o.stamp = safe(() => W.stamp('s-marketcross', n)); o.letter = safe(() => W.letter(n, 'Our ships carry your grain.')); o.coin = safe(() => W.coin(n, { met: 'champleve', shape: 'siege' })); o.note = safe(() => W.note(n)); o.med = safe(() => W.med(n, { w: 42 }));
    return o; });
  /* the Tracery shield: two to eight charges, with a bordure or without, keep inside its glass rim (and off the bordure) */
  const rim = await G(() => { const X = window.EDICTUM_PROBE.AST(), W = window.EDICTUM_PROBE.md, NS = 'http://www.w3.org/2000/svg', h = document.createElementNS(NS, 'svg'); h.setAttribute('viewBox', '0 0 100 120'); h.style.cssText = 'position:absolute;left:-999px;width:100px;height:120px'; document.body.appendChild(h);
    const inner = document.createElementNS(NS, 'path'), g = document.createElementNS(NS, 'g'); inner.setAttribute('d', W.kit.quat(11.5, .8)); g.innerHTML = X.czDivBody('bordure', '#000', X.czShieldPath('tracery')); h.append(inner, g); const bd = g.firstElementChild, out = []; let least = 1;
    for (const d of ['plain', 'bordure']) for (const [cn, ca] of [[2, ''], [2, 'pale'], [2, 'bend'], [2, 'chief'], [2, 'resp'], [3, ''], [3, 'fess'], [3, 'pale'], [3, 'bend'], [3, 'chief'], [5, ''], [6, ''], [8, '']]) { const a = X.czCleanArms({ s: 'tracery', d, t: ['azure', 'or'], c: 'c-star', ct: 'or', cn, ca, m: 0, on: 1 });
      for (const [x, y, k] of X.czChargeSpots(a)) { least = Math.min(least, k); if (![[0, -1], [1, 0], [0, 1], [-1, 0], [.78, .78], [-.78, .78], [.78, -.78], [-.78, -.78]].every(([u, v]) => { const p = new DOMPoint(x + u * 46 * k, y + v * 46 * k); return inner.isPointInFill(p) && !(d === 'bordure' && bd.isPointInFill(p)); })) { out.push([d, cn, ca, +x.toFixed(1), +y.toFixed(1), +k.toFixed(3)]); break; } } }
    h.remove(); return { out, least: +least.toFixed(3) }; });
  check(`${tag}: two to eight charges stand inside the Tracery's rim, and off its bordure`, !rim.out.length && rim.least > .06, rim);
  check(`${tag}: all thirty-four pieces draw, small and large, with nothing undefined`, art.ids.length === 34 && !art.bad.length, art.bad);
  const parts = Object.entries(art).filter(([, v]) => typeof v === 'string');
  check(`${tag}: and so do the arms, the flag, its frame, the land, the stamp, a letter and the money`, parts.length === 9 && parts.every(([, v]) => v.length > 400 && !/^ERR |undefined|NaN/.test(v)), parts.map(([k, v]) => [k, v.length, v.slice(0, 60)]));
  check(`${tag}: their names`, JSON.stringify(art.names) === JSON.stringify({ sh: 'Tracery', ch: 'a seated cat, crowned with oak leaves', pat: 'Mantling', cu: 'The Exchequer', met: 'Champlevé Enamel', shape: 'Siege piece', emb: 'Drumming Cat', w42: 'Mail coif', w43: 'Oak-leaf crown', look: 'Mappa Mundi' }), art.names);

  /* the indenture: cut along a wave at the top, its margin painted down the left, the words clear of both */
  const pap = await G(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:360px'; d.innerHTML = window.EDICTUM_PROBE.md.letter(window.__game.S.nation, 'Our ships carry your grain.'); document.body.appendChild(d); const b = d.querySelector('.lp-i-indenture'), c = b && getComputedStyle(b), t = b && b.querySelector('p:not(.dm-note-h)'), B = b && b.getBoundingClientRect(), T = t && t.getBoundingClientRect(), w = b && b.querySelector('.ls-md-rider'), o = c && { pics: (c.backgroundImage + getComputedStyle(b, '::before').backgroundImage + getComputedStyle(b, '::after').backgroundImage).split('url(').length - 1, left: Math.round(T.left - B.left), top: Math.round(T.top - B.top), wax: !!w && w.getBoundingClientRect().width > 10 }; d.remove(); return o; });
  check(`${tag}: a letter's indenture has its painted margin, the words clear of it and of the cut edge`, !!pap && pap.pics >= 2 && pap.left >= 40 && pap.top >= 30 && pap.wax, pap);
  /* the stamp: the words cut out of the bar lie inside it (their outline was once placed from the bar's corner, over it) */
  const bar = await G(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:500px'; d.innerHTML = window.EDICTUM_PROBE.md.stamp('s-marketcross', window.__game.S.nation); document.body.appendChild(d); const p = d.querySelector('path[fill-rule="evenodd"]'), a = p.getBBox(), q = p.cloneNode(); q.setAttribute('d', p.getAttribute('d').replace(/Z[^]*$/, 'Z')); p.after(q); const b = q.getBBox(); d.remove(); return [a, b].map(r => [r.x, r.y, r.width, r.height].map(Math.round)); });
  check(`${tag}: the market cross's words lie inside their bar`, bar[0].join() === bar[1].join(), bar);

  /* ── the Shop: the card, the page and every piece on it ── */
  await own(false); await sells(true); await G(() => { location.hash = '#shop'; window.__game.render(); });
  await page.waitForSelector('.shop-cd[data-p="medpack"]', { timeout: 9000 });
  await until(() => G(() => { const i = document.querySelector('.shop-cd[data-p="medpack"] .shp-bg'); return i && i.complete && i.naturalWidth > 0; }));
  const card = await G(() => { const c = document.querySelector('.shop-cd[data-p="medpack"]'); c.scrollIntoView({ block: 'center' }); return { t: c.textContent.replace(/\s+/g, ' '), pics: c.querySelectorAll('.shp-a').length, scene: c.querySelector('.shp-bg')?.naturalWidth || 0 }; });
  check(`${tag}: its card: the scene, three pieces and €1.99`, /Medieval Pack/.test(card.t) && /€1\.99/.test(card.t) && card.pics === 3 && card.scene > 0, card);
  await sleep(250); await shot('shop');
  await G(() => document.querySelector('.shop-cd-open[data-p="medpack"]').click()); await page.waitForSelector('.shop-dr .shop-medpack');
  await until(() => G(() => [...document.querySelectorAll('.shop-dr img')].every(i => i.complete)));
  const pg = await G(() => { const d = document.querySelector('.shop-dr'), tiles = [...d.querySelectorAll('.shp-tile')];
    return { n: tiles.length, names: new Set(tiles.map(x => x.title)).size, words: [...d.querySelectorAll('.shp-words li')].filter(l => /: .{8,}\.$/.test(l.textContent)).length, cut: d.scrollWidth - d.clientWidth,
      bad: tiles.filter(x => { const a = x.querySelector('.shp-a'); return !a || !a.children.length || /undefined|NaN/.test(a.innerHTML); }).map(x => x.dataset.id),
      small: tiles.filter(x => { const r = x.querySelector('.shp-a').firstElementChild?.getBoundingClientRect(), b = x.getBoundingClientRect(); return !r || r.width < 14 || r.height < 6 || r.right > b.right + 3 || r.left < b.left - 3; }).map(x => x.dataset.id),
      chips: [...d.querySelectorAll('.shp-chip')].map(c => c.textContent), buy: d.querySelectorAll('[data-act="shop-buy"][data-p="medpack"]').length }; });
  check(`${tag}: its page: thirty-four pictures, names and lines, each inside its tile`, pg.n === 34 && pg.names === 34 && pg.words === 34 && !pg.bad.length && !pg.small.length && pg.cut <= 0 && pg.buy === 1, pg);
  /* one by one in the large picture: inside it, and none empty */
  const big = [];
  for (const id of CAT.grants) {
    await G(id => { const H = window.EDICTUM_PROBE.md.shop(); H.pc = id; H.at = 'all'; window.__game.render(); const t = document.querySelector(`.shop-dr .shp-tile[data-id="${id}"]`); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }, id);
    await until(() => G(() => [...document.querySelectorAll('.shp-pv img')].every(i => i.complete)), 3000);
    const r = await G(id => { const v = document.querySelector('.shp-pv'), a = v.querySelector('.shp-a'), c = a && a.firstElementChild, B = v.getBoundingClientRect(), b = c && c.getBoundingClientRect(); return { id, on: document.querySelector('.shp-tile[aria-pressed="true"]')?.dataset.id, w: b && Math.round(b.width), h: b && Math.round(b.height), out: !b || b.left < B.left - 2 || b.right > B.right + 2 || b.top < B.top - 2 || b.bottom > B.bottom + 2, pic: [...v.querySelectorAll('.sg-pic')].map(i => i.naturalWidth), lines: (() => { const e = v.querySelector('.hero-name'); if (!e) return 0; const R = document.createRange(); R.selectNodeContents(e); return new Set([...R.getClientRects()].map(q => Math.round(q.top / 8))).size; })() }; }, id);
    big.push(r); if (['of-scriptorium', 'an-macabre', 'cd-margin', 'in-bearer', 'mo-cathedral', 'np-scroll', 'lp-i-indenture', 'pl-mappa', 'pb-drummer', 'rp-coif', 'm-initial', 'cs-siege', 'ps-tollgate', 's-marketcross', 'tb-castle', 'p-vinescroll'].includes(id)) { await sleep(120); await page.locator('.shop-dr').screenshot({ path: path.join(OUT, `medieval-pack-${tag}-piece-${id}.png`) }); }
  }
  check(`${tag}: each of them large in the preview, inside it`, big.every(x => x.on === x.id && x.w > 40 && x.h > 14 && !x.out), big.filter(x => x.on !== x.id || !(x.w > 40 && x.h > 14) || x.out));
  check(`${tag}: the nation's name whole, on one line of its card`, big.find(x => x.id === 'cd-margin').lines === 1, big.find(x => x.id === 'cd-margin'));
  check(`${tag}: the Scriptorium and the Danse Macabre as pictures`, big.find(x => x.id === 'of-scriptorium').pic[0] === 1120 && big.find(x => x.id === 'an-macabre').pic[0] === 1120, big.filter(x => x.pic.length));
  check(`${tag}: nothing wider than the screen`, await G(() => document.documentElement.scrollWidth - innerWidth) <= 0);
  await page.keyboard.press('Escape'); await until(() => G(() => !document.querySelector('.shop-dr')));

  /* ── the Scriptorium, tried on without the pack: shown, marked, with the way to the Shop, and not saved ── */
  const open = async set => { await G(set => window.EDICTUM_PROBE.OFE().ofeOpen(set), set); return until(() => G(() => { const O = window.EDICTUM_PROBE.OFE().OFE; return O.on && !!document.querySelector('.ofe-setc') && O.d.p.map(q => q.k); })); };
  const tried = await open('scripthall'), c1 = await G(() => { const c = [...document.querySelectorAll('.ofe-setc')].find(x => x.querySelector('b').textContent === 'The Scriptorium'); return { t: c && c.textContent.replace(/\s+/g, ' '), shop: !!(c && c.querySelector('[data-ofe="shop"][data-v="scripthall"]')), lead: document.querySelector('.ofe-hint').textContent, out: window.EDICTUM_PROBE.OFE().ofeOut(window.__game.S.nation) }; });
  check(`${tag}: without the pack the Scriptorium can be tried on, its card leading to the Shop`, !!tried && HALL.every(k => tried.includes(k)) && c1.shop && /Shop/.test(c1.t) && /Not yours/.test(c1.t) && /one from the Shop/.test(c1.lead), { tried, c1 });
  check(`${tag}: and none of it would be saved, the room as it was`, c1.out.d === null && c1.out.dropped > 0, c1.out);
  await G(() => document.querySelector('.ofe-setc [data-ofe="shop"][data-v="scripthall"]').click());
  check(`${tag}: “See the pack” leaves Redecorate for its page in the Shop, open on the Scriptorium`, !!await until(() => G(() => !!document.querySelector('.shop-dr .shop-medpack') && document.querySelector('.shp-tile[aria-pressed="true"]')?.dataset.id === 'of-scriptorium' && !window.EDICTUM_PROBE.OFC().OFC.on)), await G(() => location.hash));
  await page.keyboard.press('Escape'); check(`${tag}: Escape closes it`, !!await until(() => G(() => !document.querySelector('.shop-dr')), 3000));

  /* ── owned: worn in every slot, the Scriptorium kept ── */
  await own(true);
  const worn = await G(() => { const Q = window.__game, W = window.EDICTUM_PROBE.md, n = Q.clone(Q.S.nation);
    n.cz = Object.assign({}, n.cz || {}, { te: 'te-strips', tb: 'tb-castle', pn: 'pn-keep', cd: 'cd-margin', t: 't-besieged', p: 'p-vinescroll', f: 'f-abbey', st: 's-marketcross', ins: 'in-bearer', np: 'np-scroll', mo: 'mo-cathedral', m: 'm-initial',
      a: Object.assign({}, (n.cz || {}).a || window.EDICTUM_PROBE.sp.defArms(n), { s: 'tracery', c: 'c-oakcat' }) });
    n.flag = Object.assign({}, n.flag, { p: 'mantling', e: 'e-drumcat' }); n.mapc = '#1F2F8F'; Q.commit(n); Q.render();
    const c = window.EDICTUM_PROBE.sp.cz(Q.S.nation); return { c: [c.te, c.tb, c.pn, c.cd, c.t, c.p, c.f, c.st, c.ins, c.np, c.mo, c.m, c.a && c.a.s, c.a && c.a.c, Q.S.nation.flag.p, Q.S.nation.flag.e], worn: W.worn(Q.S.nation) }; });
  check(`${tag}: owned, every slot keeps its piece`, worn.c.join() === 'te-strips,tb-castle,pn-keep,cd-margin,t-besieged,p-vinescroll,f-abbey,s-marketcross,in-bearer,np-scroll,mo-cathedral,m-initial,tracery,c-oakcat,mantling,e-drumcat' && worn.worn.length >= 16 && worn.worn.includes('hx-lapis'), worn);
  const mine = await open('scripthall'); await until(() => G(() => [...document.querySelectorAll('#ofe-pic image')].length > 5)); await sleep(900); await shot('office-edit');
  const saved = await G(() => { const E = window.EDICTUM_PROBE.OFE(), n = window.__game.S.nation, o = E.ofeOut(n), first = document.querySelector('.ofe-setc'); E.ofeSave(); const d = window.__game.S.nation.ofc.d || {}; return { dropped: o.dropped, first: first && first.textContent.replace(/\s+/g, ' ').trim(), f: d.f, wp: d.wp, wc: d.wc, p: (d.p || []).map(q => q[0]), worn: window.EDICTUM_PROBE.md.worn(window.__game.S.nation).includes('of-scriptorium') }; });
  check(`${tag}: with the pack the whole Scriptorium is kept, first among the sets`, !!mine && saved.dropped === 0 && saved.f === 'scripttiles' && saved.wp === 'scriptvine' && saved.wc === 'scriptstone' && HALL.every(k => saved.p.includes(k)) && /^The Scriptorium\s*Shop/.test(saved.first) && /Yours/.test(saved.first) && saved.worn, saved);
  await G(() => { const E = window.EDICTUM_PROBE.OFE(); if (E.OFE.on) E.ofeExit(); }); await sleep(900); await shot('office');
  const other = await G(() => { const E = window.EDICTUM_PROBE.OFE(), Q = window.__game, n = Q.S.nation; const v = E.ofcView(n, E.OFC_DEC.j, E.ofcDecOf(n)); window.EDICTUM_PROBE.md.shop().doc = { owns: {} }; window.EDICTUM_PROBE.md.enumShop(); const w = E.ofcView(n, E.OFC_DEC.j, E.ofcDecOf(n)); const m = Q.clone(n); return [new Set(v.p.map(q => q[0]).filter(k => /^._script/.test(k))).size, /_script/.test(JSON.stringify(w)), /_script/.test(JSON.stringify(E.ofcView(m, E.OFC_DEC.j, E.ofcDecOf(m))))]; });
  check(`${tag}: a room shows none of it once the pack is not the nation's, nor for a nation the server does not vouch for`, other[0] === 5 && !other[1] && !other[2], other);

  /* ── Danse Macabre: closed without the pack, open with it, and it plays its own band ── */
  await own(false); await page.keyboard.press('Escape'); await G(() => { location.hash = '#nation'; window.__game.render(); });
  await G(() => window.EDICTUM_PROBE.AN().anStOpen()); await until(() => page.$('#an-st:not([hidden]) [data-an="set"][data-f="st"][data-v="macabre"]'));
  const shut = await G(() => { const b = document.querySelector('[data-an="set"][data-f="st"][data-v="macabre"]'); return { lk: b.classList.contains('lk'), t: b.title, g: [...document.querySelectorAll('.an-seg-g')].map(x => x.textContent) }; });
  check(`${tag}: Danse Macabre is in the Studio, closed, and says where it comes from`, shut.lk && /comes with the Medieval Pack in the Shop/.test(shut.t) && shut.g.includes('Medieval Pack'), shut);
  await own(true); await G(() => { const A = window.EDICTUM_PROBE.AN(); A.anStClose(); A.anStOpen(); }); await until(() => page.$('#an-st:not([hidden]) [data-an="set"][data-f="st"][data-v="macabre"]:not(.lk)'));
  await page.click('[data-an="set"][data-f="st"][data-v="macabre"]'); await sleep(250);
  const hall = await until(() => G(() => { const A = window.EDICTUM_PROBE.AN(), d = A.AN.d; if (!d || d.st !== 'macabre') return null; const a = window.EdictumAnthem && window.EdictumAnthem.compose({ s: 7, v: 2, st: 'macabre', mo: 'playful', k: 2, sc: 'minor', bpm: 132, du: 45, ins: ['strings', 'kit', 'bassgtr', 'mandolin', 'harp'] });
    return a && { bpm: d.bpm, sub: document.getElementById('an-st-sub').textContent, roles: a.roles, band: A.anBandOf('macabre', false) }; }));
  check(`${tag}: with the pack it opens: 132 a minute, a fiddle over the bones and the bass, a band without the Club's`, !!hall && hall.bpm === 132 && /A fiddle in a quick three/.test(hall.sub) && hall.roles.strings === 'lead' && [...hall.band].sort().join() === 'bassgtr,harp,kit,mandolin,strings', hall);
  await shot('studio');
  await own(false); await sells(false); await G(() => { const A = window.EDICTUM_PROBE.AN(); A.AN.d.st = 'folk'; A.anStClose(); A.anStOpen(); }); await sleep(250);
  check(`${tag}: and it is not named while the Shop does not sell it`, await G(() => !!document.querySelector('[data-an="set"][data-f="st"]') && !document.querySelector('[data-an="set"][data-f="st"][data-v="macabre"]')));
  await G(() => window.EDICTUM_PROBE.AN().anStClose());

  /* ── where it all shows ── */
  await own(true); await G(() => { document.getElementById('an-st')?.setAttribute('hidden', ''); location.hash = '#nation'; window.__game.render(); }); await sleep(700); await G(() => scrollTo(0, 0)); await sleep(100);
  check(`${tag}: nothing wider than the screen on the Nation page`, await G(() => document.documentElement.scrollWidth - innerWidth) <= 0); await shot('nation');
  /* the flag and the shield side by side, the parade under them, and the words keep their room; Potentia under the serial number */
  const shield = on => G(on => { const Q = window.__game, n = Q.clone(Q.S.nation); n.cz.a.on = on; Q.commit(n); Q.render(); }, on);
  await shield(1); await until(() => G(() => !!document.querySelector('.hero.cd-margin.cz-wa .cz-harms svg')), 3000); await page.locator('.hero.cd-margin').first().screenshot({ path: path.join(OUT, `medieval-pack-${tag}-nation-arms.png`) });
  const room = await G(() => { const h = document.querySelector('.hero.cd-margin'), t = h && h.querySelector('.hero-name').parentElement.getBoundingClientRect(); if (!h) return null; const I = h.querySelector('.hero-in'), f = I.firstElementChild.getBoundingClientRect(), a = getComputedStyle(I, '::after'), s = h.querySelector('.id-ser').getBoundingClientRect(), p = h.querySelector('.hero-potentia').getBoundingClientRect();
    return { arms: h.classList.contains('cz-wa'), card: h.clientWidth, words: Math.round(t.width), high: h.clientHeight, parade: Math.round(parseFloat(a.width)), flags: Math.round(f.width), under: p.top >= s.bottom, right: Math.round(s.right - p.right) }; });
  check(`${tag}: Margin Parade with arms on the card: the words keep their room`, !!room && room.arms && room.words >= (phone ? 200 : room.card * .4), room);
  check(`${tag}: the parade as wide as the flag and the shield, under them, and Potentia under the serial number`, !!room && Math.abs(room.parade - room.flags) <= 2 && room.under && (phone || Math.abs(room.right) <= 6) && room.high < (phone ? 860 : 520), room); await shield(0);
  await G(() => { location.hash = '#map'; }); await sleep(1100);
  /* close on the capital: the ploughed strips, the wall round them, the keep */
  await G(() => document.querySelector('[data-act="map-home"]')?.click()); await sleep(900);
  for (let k = 0; k < 4; k++) { await G(() => document.querySelector('[data-act="map-zoom"][data-d="1"]')?.click()); await sleep(450); }
  await sleep(600);
  /* both are on the map itself, not only in the Shop's picture: the fills of the wall's red and blue roofs and the strokes of
     the furrows are counted as the map draws the land */
  const land = await G(async () => { const P = CanvasRenderingContext2D.prototype, f = P.fill, k = P.stroke, o = { roof: 0, furrow: 0 }; P.fill = function (p) { if (p instanceof Path2D && /^#(c9341b|2f4fa3)$/i.test(this.fillStyle)) o.roof++; return f.apply(this, arguments); }; P.stroke = function (p) { if (p instanceof Path2D && this.strokeStyle === '#fff6d8') o.furrow++; return k.apply(this, arguments); }; document.querySelector('[data-act="map-home"]')?.click(); window.__game.render(); await new Promise(r => setTimeout(r, 1500)); P.fill = f; P.stroke = k; return o; });
  check(`${tag}: the castle wall and the ploughed strips lie on the world map`, land.roof >= 2 && land.furrow >= 7, land);
  await shot('map');
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
await Promise.all([run('light', { width: 1280, height: 900 }, 'desk'), run('dark', { width: 390, height: 844 }, 'phone')].map((p, i) => p.catch(e => check(`${['desk', 'phone'][i]}: ran to the end`, false, e.message))));
await browser.close(); server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
