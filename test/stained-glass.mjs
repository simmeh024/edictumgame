import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Stained Glass Pack in the browser, on the page as built, with no Firestore (a local game) and the clock at 12:00 UTC on
// 4 January 2027: its thirty-five pieces drawn by the game's own code; its card and its page in the Shop, every piece with
// its picture and its line; worn, each in its own slot; the letter paper's words clear of its border and its window; the words
// round the passport's window; the charges in the well of the shield; Saint Pending and the glass thread on both sides and both
// ways up of a note; the Chapel of Records in Redecorate, tried on by a nation without the pack (and not saved) and kept by one
// with it; the panes and the lead on the world map itself; and none of it named anywhere while the Shop does not sell it.
// Light on a desktop and dark on a phone, side by side.
//   python3 build.py && node test/stained-glass.mjs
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
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'functions', 'shop-catalogue.json'), 'utf8')).products.glasspack;
const HALL = ['c_vtrunner', 's_vtstall', 'd_vtglazier', 'l_vtcandle', 'm_vttort'];

async function run(theme, viewport, tag) {
  const phone = tag === 'phone', ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  const shot = async n => { await G(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.screenshot({ path: path.join(OUT, `stained-glass-${tag}-${n}.png`) }); }, G = (f, x) => page.evaluate(f, x);
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', phone ? 'Port Candle' : 'Norvheim'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await G(() => { location.hash = '#map'; }); await sleep(600);
  await G(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => G(() => (window.__game.S.nation.cities || []).length > 0));
  /* an office to furnish, as an older nation has */
  await G(t => { const Q = window.__game, n = Q.clone(Q.S.nation); delete n.onb; n.ofc = { r: 'oval', t }; Q.commit(n); Q.render(); location.hash = '#nation'; }, NOW); await sleep(300);
  const own = on => G(([on, t]) => { const W = window.EDICTUM_PROBE.vt; W.shop().doc = on ? { owns: { glasspack: t } } : { owns: {} }; W.enumShop(); window.__game.render(); }, [on, NOW - 864e5]);
  const sells = on => G(on => { const H = window.EDICTUM_PROBE.vt.shop(), S = window.__game.S; S.mode = on ? 'world' : 'local'; S.google = on ? 1 : 0; H.cfg = { on: true, env: 'live', now: Date.now(), prices: Object.assign({ tulippack: 'pri_t' }, on ? { glasspack: 'pri_m' } : {}) }; H.statusAt = Date.now() + 1e9; }, on);

  /* ── not sold yet: the office, the hall and the pack are nowhere to be read ── */
  await own(false); await G(() => { const H = window.EDICTUM_PROBE.vt.shop(); H.cfg = { on: true, env: 'live', now: Date.now(), prices: { tulippack: 'pri_t' } }; });
  await until(() => G(() => { const E = window.EDICTUM_PROBE.OFE(); return !!E.ofcDecGet() && !!E.OFC_DEC.j; }));
  const before = await G(() => { const E = window.EDICTUM_PROBE.OFE(); E.ofeOpen(''); E.OFE.tab = 'sets'; return true; });
  const hid = await until(() => G(() => document.querySelectorAll('.ofe-setc').length && [...document.querySelectorAll('.ofe-setc b')].map(b => b.textContent)));
  const tabs = {};
  for (const t of ['floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) { await page.click(`.ofe-tabs [data-ofe="tab"][data-v="${t}"]`); await sleep(60); tabs[t] = await G(() => (document.querySelector('#ofc-st') || document.body).innerHTML.match(/\b._vt[a-z]+|vtflags|vtlights|vtstone/g)?.length || 0); }
  check(`${tag}: before the Shop sells it, no Chapel of Records in Redecorate`, before && hid && !hid.includes('The Chapel of Records') && Object.values(tabs).every(v => !v), { hid, tabs });
  await G(() => window.EDICTUM_PROBE.OFE().ofeExit()); await sleep(100); await page.keyboard.press('Escape'); await until(() => G(() => !window.EDICTUM_PROBE.OFC().OFC.on), 3000);

  /* ── every piece, drawn by the game ── */
  await own(true);
  /* the lettered words stand on the page before the pictures come, and are filled in with them */
  await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.vt, d = document.createElement('div'); d.id = 'vt-wait'; d.hidden = true; d.innerHTML = W.piece('lg-vt-goodlight', n, 1) + W.stamp('s-clear', n) + W.piece('in-heldup', n, 1) + W.piece('ps-windowseat', n, 1); document.body.appendChild(d); });
  const waits = await G(() => [...document.querySelectorAll('#vt-wait g[data-vts], #vt-wait g[data-vtg^="held"]')].map(e => e.innerHTML.length));
  check(`${tag}: the pack's drawings come`, !!await until(() => G(() => !!window.EDICTUM_PROBE.vt.art())));
  const [said, filled] = await G(() => { const d = document.getElementById('vt-wait'), o = [...d.querySelectorAll('path[data-vt]')].map(e => [e.dataset.vt, e.getAttribute('d').length]); d.vtg = [...d.querySelectorAll('g[data-vts], g[data-vtg^="held"]')].map(e => [e.innerHTML.length, /undefined|NaN|\u0001|\u0002/.test(e.innerHTML), !!e.querySelector('mask')]); d.remove(); return [o, d.vtg]; });
  check(`${tag}: “Yours, in a good light” and the decree's stamp get their words with the pictures`, ['yours', 'good', 'perfectly', 'clear'].every(k => said.some(x => x[0] === k)) && said.every(x => x[1] > 150), said);
  check(`${tag}: the entry stamp and the pane in the passport wait for the pictures too, and are drawn when they come`, waits.length >= 2 && filled.length === waits.length && filled.every(x => x[0] > 600 && !x[1]) && filled.some(x => x[2]), { waits, filled });
  await until(() => G(() => /svg|img/.test(window.EDICTUM_PROBE.vt.piece('pb-peacock', window.__game.S.nation, 1))));
  const art = await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.vt, o = { bad: [], names: W.names(), ids: W.ids() };
    for (const id of W.ids()) for (const big of [0, 1]) { let h; try { h = W.piece(id, n, big); } catch (e) { h = 'ERR ' + e.message; } if (!h || /^ERR |undefined|NaN/.test(h)) o.bad.push([id, big, String(h).slice(0, 120)]); }
    const safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
    o.arms = safe(() => W.arms({ s: 'quatrelight', d: 'plain', t: ['azure', 'or'], c: 'c-saintpending', ct: 'or', m: 0, on: 1 })); o.flag = safe(() => W.flag({ ...n.flag, p: 'rosewindow', e: 'e-windowmoth' })); o.framed = safe(() => W.framed('f-rubycobalt', W.flag(n.flag)));
    o.land = safe(() => W.land(n, { big: 1, te: 'te-panes', tb: 'tb-jewellead' })); o.stamp = safe(() => W.stamp('s-clear', n)); o.letter = safe(() => W.letter(n, 'Our ships carry your grain.')); o.coin = safe(() => W.coin(n, { met: 'goldruby', shape: 'lancet' })); o.note = safe(() => W.note(n)); o.med = safe(() => W.med(n, { w: 49, x: 36 }));
    return o; });
  /* the Quatrefoil Light: two to eight charges, with a bordure or without, keep in its glass (and off the bordure) */
  const rim = await G(() => { const X = window.EDICTUM_PROBE.AST(), W = window.EDICTUM_PROBE.vt, NS = 'http://www.w3.org/2000/svg', h = document.createElementNS(NS, 'svg'); h.setAttribute('viewBox', '0 0 100 120'); h.style.cssText = 'position:absolute;left:-999px;width:100px;height:120px'; document.body.appendChild(h);
    const inner = document.createElementNS(NS, 'path'), g = document.createElementNS(NS, 'g'); inner.setAttribute('d', W.well); g.innerHTML = X.czDivBody('bordure', '#000', X.czShieldPath('quatrelight')); h.append(inner, g); const bd = g.firstElementChild, out = []; let least = 1;
    for (const d of ['plain', 'bordure']) for (const [cn, ca] of [[2, ''], [2, 'pale'], [2, 'bend'], [2, 'chief'], [2, 'resp'], [3, ''], [3, 'fess'], [3, 'pale'], [3, 'bend'], [3, 'chief'], [5, ''], [6, ''], [8, '']]) { const a = X.czCleanArms({ s: 'quatrelight', d, t: ['azure', 'or'], c: 'c-star', ct: 'or', cn, ca, m: 0, on: 1 });
      for (const [x, y, k] of X.czChargeSpots(a)) { least = Math.min(least, k); if (![[0, -1], [1, 0], [0, 1], [-1, 0], [.78, .78], [-.78, .78], [.78, -.78], [-.78, -.78]].every(([u, v]) => { const p = new DOMPoint(x + u * 46 * k, y + v * 46 * k); return inner.isPointInFill(p) && !(d === 'bordure' && bd.isPointInFill(p)); })) { out.push([d, cn, ca, +x.toFixed(1), +y.toFixed(1), +k.toFixed(3)]); break; } } }
    h.remove(); return { out, least: +least.toFixed(3) }; });
  check(`${tag}: two to eight charges stand in the well of the window, and off its bordure`, !rim.out.length && rim.least > .06, rim);
  check(`${tag}: all thirty-seven pieces draw, small and large, with nothing undefined`, art.ids.length === 37 && !art.bad.length, art.bad);
  const parts = Object.entries(art).filter(([, v]) => typeof v === 'string');
  check(`${tag}: and so do the arms, the flag, its frame, the land, the stamp, a letter and the money`, parts.length === 9 && parts.every(([, v]) => v.length > 400 && !/^ERR |undefined|NaN/.test(v)), parts.map(([k, v]) => [k, v.length, v.slice(0, 60)]));
  check(`${tag}: their names`, JSON.stringify(art.names) === JSON.stringify({ sh: 'Quatrefoil light', ch: 'a tortoise with a halo, a quill in one hand and an in-tray in the other', pat: 'Rose Window', cu: 'Rosace', strip: 'Glass Thread', por: 'The patron of paperwork', met: 'Gold Ruby', shape: 'Lancet', emb: 'Moth at the Window', w49: 'Borrowed halo', x36: 'Rose-tinted spectacles', look: 'The East Window' }), art.names);

  /* on the money: Saint Pending and the glass thread, front and back, lying and standing, and a small one */
  const cash = await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.vt, o = {}; for (const or of ['', 'v']) for (const [k, f] of [['front', W.note], ['back', W.noteb]]) for (const mini of k === 'front' ? [0, 1] : [0]) { const at = (por, strip) => f(n, { pat: 'rosace', por, strip, or }, mini ? { mini: 1 } : {}), a = at('patron', 6), b = at('seal', 6), c = at('patron', 5), d = at('patron', 0); o[k + (or || 'h') + mini] = [a.length, /undefined|NaN/.test(a), a !== b, a !== c, a.split('#2a2140').length - d.split('#2a2140').length]; } return o; });
  check(`${tag}: Saint Pending and the glass thread are on the money, both ways up`, Object.entries(cash).every(([k, v]) => v[0] > 3000 && !v[1] && (k.startsWith('back') || v[2]) && v[3]), cash);

  /* the letter paper: the window on its left, its light over the sheet, the words clear of it and the seal on it */
  const pap = await G(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:360px'; d.innerHTML = window.EDICTUM_PROBE.vt.letter(window.__game.S.nation, 'Our ships carry your grain.'); document.body.appendChild(d); const b = d.querySelector('.lp-i-afternoon'), c = b && getComputedStyle(b), t = b && b.querySelector('p:not(.dm-note-h)'), B = b && b.getBoundingClientRect(), T = t && t.getBoundingClientRect(), w = b && b.querySelector('.ls-vt-bullseye'), o = c && { pics: (c.backgroundImage + getComputedStyle(b, '::before').backgroundImage + getComputedStyle(b, '::after').borderImageSource).split('url(').length - 1, left: Math.round(T.left - B.left), top: Math.round(T.top - B.top), foot: Math.round(B.bottom - T.bottom), wax: !!w && w.getBoundingClientRect().width > 10 }; d.remove(); return o; });
  check(`${tag}: a letter in the Afternoon Light has its picture, the words clear of the border, and its seal`, !!pap && pap.pics >= 1 && pap.left >= 14 && pap.top >= 14 && pap.foot >= 12 && pap.wax, pap);
  /* the passport's window: long names stay in its border */
  const um = await G(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:600px'; document.body.appendChild(d); const o = []; for (const nm of ['Oz', 'Norvheim', 'The Free Isles of Karveskan', 'The Commonwealth of Greater Valemont']) { d.innerHTML = '<svg viewBox="0 0 122 66" width="600" height="325">' + window.EDICTUM_PROBE.vt.pass({ sh: 'ps-windowseat', bd: 'pb-single', ink: 'pi-blue', ic: '', t1: nm, t2: 'WELCOME ASHORE', nm }, Date.now()) + '</svg>'; const g = d.querySelector('svg'), A = [...g.querySelectorAll('text')], T = A.filter(t => t.querySelector('textPath')), room = T.map(t => g.querySelector(t.querySelector('textPath').getAttribute('href')).getTotalLength() - t.getComputedTextLength()); o.push([nm, A.length, room.every(r => r >= 0), room.map(r => +r.toFixed(1)), A.map(t => t.textContent).join('|')]); } d.remove(); return o; });
  check(`${tag}: on the passport, the words stay in the window's border, whatever the name's length`, um.every(x => x[1] >= 4 && x[2]), um);

  /* ── the Shop: the card, the page and every piece on it ── */
  await own(false); await sells(true); await G(() => { location.hash = '#shop'; window.__game.render(); });
  await page.waitForSelector('.shop-cd[data-p="glasspack"]', { timeout: 9000 });
  await until(() => G(() => { const i = document.querySelector('.shop-cd[data-p="glasspack"] .shp-bg'); return i && i.complete && i.naturalWidth > 0; }));
  const card = await G(() => { const c = document.querySelector('.shop-cd[data-p="glasspack"]'); c.scrollIntoView({ block: 'center' }); return { t: c.textContent.replace(/\s+/g, ' '), pics: c.querySelectorAll('.shp-a').length, scene: c.querySelector('.shp-bg')?.naturalWidth || 0 }; });
  check(`${tag}: its card: the scene, three pieces and €1.99`, /Stained Glass Pack/.test(card.t) && /€1\.99/.test(card.t) && card.pics === 3 && card.scene > 0, card);
  await sleep(250); await shot('shop');
  await G(() => document.querySelector('.shop-cd-open[data-p="glasspack"]').click()); await page.waitForSelector('.shop-dr .shop-glasspack');
  await until(() => G(() => [...document.querySelectorAll('.shop-dr img')].every(i => i.complete)));
  const pg = await G(() => { const d = document.querySelector('.shop-dr'), tiles = [...d.querySelectorAll('.shp-tile')];
    return { n: tiles.length, names: new Set(tiles.map(x => x.title)).size, words: [...d.querySelectorAll('.shp-words li')].filter(l => /: .{8,}\.$/.test(l.textContent)).length, cut: d.scrollWidth - d.clientWidth,
      bad: tiles.filter(x => { const a = x.querySelector('.shp-a'); return !a || !a.children.length || /undefined|NaN/.test(a.innerHTML); }).map(x => x.dataset.id),
      small: tiles.filter(x => { const r = x.querySelector('.shp-a').firstElementChild?.getBoundingClientRect(), b = x.getBoundingClientRect(); return !r || r.width < 14 || r.height < 6 || r.right > b.right + 3 || r.left < b.left - 3; }).map(x => x.dataset.id),
      chips: [...d.querySelectorAll('.shp-chip')].map(c => c.textContent), buy: d.querySelectorAll('[data-act="shop-buy"][data-p="glasspack"]').length }; });
  check(`${tag}: its page: thirty-seven pictures, names and lines, each inside its tile`, pg.n === 37 && pg.names === 37 && pg.words === 37 && !pg.bad.length && !pg.small.length && pg.cut <= 0 && pg.buy === 1, pg);
  /* one by one in the large picture: inside it, and none empty */
  const big = [];
  for (const id of CAT.grants) {
    await G(id => { const H = window.EDICTUM_PROBE.vt.shop(); H.pc = id; H.at = 'all'; window.__game.render(); const t = document.querySelector(`.shop-dr .shp-tile[data-id="${id}"]`); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }, id);
    await until(() => G(() => [...document.querySelectorAll('.shp-pv img')].every(i => i.complete)), 3000);
    const r = await G(id => { const v = document.querySelector('.shp-pv'), a = v.querySelector('.shp-a'), c = a && a.firstElementChild, B = v.getBoundingClientRect(), b = c && c.getBoundingClientRect(); return { id, on: document.querySelector('.shp-tile[aria-pressed="true"]')?.dataset.id, w: b && Math.round(b.width), h: b && Math.round(b.height), out: !b || b.left < B.left - 2 || b.right > B.right + 2 || b.top < B.top - 2 || b.bottom > B.bottom + 2, pic: [...v.querySelectorAll('.sg-pic')].map(i => i.naturalWidth), lines: (() => { const e = v.querySelector('.hero-name'); if (!e) return 0; const R = document.createRange(); R.selectNodeContents(e); return new Set([...R.getClientRects()].map(q => Math.round(q.top / 8))).size; })() }; }, id);
    big.push(r); if (['of-chapel', 'cd-nave', 'in-heldup', 'mo-earthlight', 'np-leadlight', 'lp-i-afternoon', 'pl-eastwindow', 'pb-peacock', 'rp-halo', 'm-donor', 'cs-lancet', 'ps-windowseat', 's-clear', 'tb-jewellead', 'p-grisaille', 'cv-patron', 'cx-glassthread'].includes(id)) { await sleep(120); await page.locator('.shop-dr').screenshot({ path: path.join(OUT, `stained-glass-${tag}-piece-${id}.png`) }); }
  }
  check(`${tag}: each of them large in the preview, inside it`, big.every(x => x.on === x.id && x.w > 40 && x.h > 14 && !x.out), big.filter(x => x.on !== x.id || !(x.w > 40 && x.h > 14) || x.out));
  check(`${tag}: the nation's name whole, on one line of its card`, big.find(x => x.id === 'cd-nave').lines === 1, big.find(x => x.id === 'cd-nave'));
  check(`${tag}: the Chapel of Records as a picture`, big.find(x => x.id === 'of-chapel').pic[0] === 1120, big.filter(x => x.pic.length));
  check(`${tag}: nothing wider than the screen`, await G(() => document.documentElement.scrollWidth - innerWidth) <= 0);
  await page.keyboard.press('Escape'); await until(() => G(() => !document.querySelector('.shop-dr')));

  /* ── the Chapel of Records, tried on without the pack: shown, marked, with the way to the Shop, and not saved ── */
  const open = async set => { await G(set => window.EDICTUM_PROBE.OFE().ofeOpen(set), set); return until(() => G(() => { const O = window.EDICTUM_PROBE.OFE().OFE; return O.on && !!document.querySelector('.ofe-setc') && O.d.p.map(q => q.k); })); };
  const tried = await open('glasschapel'), c1 = await G(() => { const c = [...document.querySelectorAll('.ofe-setc')].find(x => x.querySelector('b').textContent === 'The Chapel of Records'); return { t: c && c.textContent.replace(/\s+/g, ' '), shop: !!(c && c.querySelector('[data-ofe="shop"][data-v="glasschapel"]')), lead: document.querySelector('.ofe-hint').textContent, out: window.EDICTUM_PROBE.OFE().ofeOut(window.__game.S.nation) }; });
  check(`${tag}: without the pack the Chapel of Records can be tried on, its card leading to the Shop`, !!tried && HALL.every(k => tried.includes(k)) && c1.shop && /Shop/.test(c1.t) && /Not yours/.test(c1.t) && /one from the Shop/.test(c1.lead), { tried, c1 });
  check(`${tag}: and none of it would be saved, the room as it was`, c1.out.d === null && c1.out.dropped > 0, c1.out);
  await G(() => document.querySelector('.ofe-setc [data-ofe="shop"][data-v="glasschapel"]').click());
  check(`${tag}: “See the pack” leaves Redecorate for its page in the Shop, open on the Chapel of Records`, !!await until(() => G(() => !!document.querySelector('.shop-dr .shop-glasspack') && document.querySelector('.shp-tile[aria-pressed="true"]')?.dataset.id === 'of-chapel' && !window.EDICTUM_PROBE.OFC().OFC.on)), await G(() => location.hash));
  await page.keyboard.press('Escape'); check(`${tag}: Escape closes it`, !!await until(() => G(() => !document.querySelector('.shop-dr')), 3000));

  /* ── owned: worn in every slot, the Chapel of Records kept ── */
  await own(true);
  const worn = await G(() => { const Q = window.__game, W = window.EDICTUM_PROBE.vt, n = Q.clone(Q.S.nation);
    n.cz = Object.assign({}, n.cz || {}, { te: 'te-panes', tb: 'tb-jewellead', pn: 'pn-glassspire', cd: 'cd-nave', t: 't-semitransparent', p: 'p-grisaille', f: 'f-rubycobalt', st: 's-clear', ins: 'in-heldup', np: 'np-leadlight', mo: 'mo-earthlight', m: 'm-donor',
      a: Object.assign({}, (n.cz || {}).a || window.EDICTUM_PROBE.sp.defArms(n), { s: 'quatrelight', c: 'c-saintpending' }) });
    n.flag = Object.assign({}, n.flag, { p: 'rosewindow', e: 'e-windowmoth' }); n.mapc = '#CAD8F6'; Q.commit(n); Q.render();
    const c = window.EDICTUM_PROBE.sp.cz(Q.S.nation); return { c: [c.te, c.tb, c.pn, c.cd, c.t, c.p, c.f, c.st, c.ins, c.np, c.mo, c.m, c.a && c.a.s, c.a && c.a.c, Q.S.nation.flag.p, Q.S.nation.flag.e], worn: W.worn(Q.S.nation) }; });
  check(`${tag}: owned, every slot keeps its piece`, worn.c.join() === 'te-panes,tb-jewellead,pn-glassspire,cd-nave,t-semitransparent,p-grisaille,f-rubycobalt,s-clear,in-heldup,np-leadlight,mo-earthlight,m-donor,quatrelight,c-saintpending,rosewindow,e-windowmoth' && worn.worn.length >= 16 && worn.worn.includes('hx-opaline'), worn);
  const mine = await open('glasschapel'); await until(() => G(() => [...document.querySelectorAll('#ofe-pic image')].length > 5)); await sleep(900); await shot('office-edit');
  const saved = await G(() => { const E = window.EDICTUM_PROBE.OFE(), n = window.__game.S.nation, o = E.ofeOut(n), first = document.querySelector('.ofe-setc'); E.ofeSave(); const d = window.__game.S.nation.ofc.d || {}; return { dropped: o.dropped, first: first && first.textContent.replace(/\s+/g, ' ').trim(), f: d.f, wp: d.wp, wc: d.wc, p: (d.p || []).map(q => q[0]), worn: window.EDICTUM_PROBE.vt.worn(window.__game.S.nation).includes('of-chapel') }; });
  check(`${tag}: with the pack the whole Chapel of Records is kept, first among the sets`, !!mine && saved.dropped === 0 && saved.f === 'vtflags' && saved.wp === 'vtlights' && saved.wc === 'vtstone' && HALL.every(k => saved.p.includes(k)) && /^The Chapel of Records\s*Shop/.test(saved.first) && /Yours/.test(saved.first) && saved.worn, saved);
  await G(() => { const E = window.EDICTUM_PROBE.OFE(); if (E.OFE.on) E.ofeExit(); }); await sleep(900); await shot('office');
  const other = await G(() => { const E = window.EDICTUM_PROBE.OFE(), Q = window.__game, n = Q.S.nation; const v = E.ofcView(n, E.OFC_DEC.j, E.ofcDecOf(n)); window.EDICTUM_PROBE.vt.shop().doc = { owns: {} }; window.EDICTUM_PROBE.vt.enumShop(); const w = E.ofcView(n, E.OFC_DEC.j, E.ofcDecOf(n)); const m = Q.clone(n); return [new Set(v.p.map(q => q[0]).filter(k => /^._vt/.test(k))).size, /_vt[a-z]/.test(JSON.stringify(w)), /_vt[a-z]/.test(JSON.stringify(E.ofcView(m, E.OFC_DEC.j, E.ofcDecOf(m))))]; });
  check(`${tag}: a room shows none of it once the pack is not the nation's, nor for a nation the server does not vouch for`, other[0] === 5 && !other[1] && !other[2], other);

  /* ── where it all shows ── */
  await page.keyboard.press('Escape'); await own(true); await G(() => { location.hash = '#nation'; window.__game.render(); }); await sleep(700); await G(() => scrollTo(0, 0)); await sleep(100);
  /* the card on the nation's own page is a tall one: the windows along its foot, every word on the wall above them */
  const cd = await G(() => { const h = document.querySelector('.hero.cd-nave'); if (!h) return null; h.scrollIntoView({ block: 'start' }); const I = h.querySelector('.hero-in'), H = h.getBoundingClientRect(), a = getComputedStyle(h, '::after'), sea = parseFloat((/auto ([\d.]+)px/.exec(a.backgroundSize) || [])[1]), R = document.createRange(); R.selectNodeContents(I); const low = Math.max(...[...I.querySelectorAll('*')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height).map(r => r.bottom)); return { w: Math.round(H.width), h: Math.round(H.height), sea: Math.round(sea), share: +((H.bottom - low) / sea).toFixed(2), z: getComputedStyle(I).zIndex, bg: a.backgroundImage.includes('url('), name: Math.round(I.querySelector('.hero-name').getBoundingClientRect().width) }; });
  const mot = await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.vt, own = document.querySelector('.hero .hero-motto.mf-donor'), t = h => { const d = document.createElement('div'); d.innerHTML = h; return d.querySelector('.hero-motto')?.textContent.trim(); }; return { own: own && own.textContent.trim(), pencil: !!own?.querySelector('[data-act="cz-jump"]'), packs: ['m-initial', 'm-curtain', 'm-specials', 'm-donor'].map(m => t(W.hero(n, { m }))), motto: n.motto }; });
  check(`${tag}: the motto on its page stands in the panel without quotation marks, the pencil beside it`, mot.own === mot.motto && mot.pencil && mot.packs.every(x => x === mot.motto), mot);
  check(`${tag}: on the nation's page the windows are at the foot of its card, and every word is above them`, !!cd && cd.bg && cd.z === '1' && cd.sea >= 150 && cd.sea < cd.h * .6 && cd.share > .85 && cd.name > 120, cd);
  await sleep(300); await G(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.locator('.hero.cd-nave').first().screenshot({ path: path.join(OUT, `stained-glass-${tag}-card.png`) }); await G(() => scrollTo(0, 0));
  check(`${tag}: nothing wider than the screen on the Nation page`, await G(() => document.documentElement.scrollWidth - innerWidth) <= 0); await shot('nation');
  await G(() => { location.hash = '#map'; }); await sleep(1100);
  /* close on the capital: the panes, the jewelled lead round them, the spire */
  await G(() => document.querySelector('[data-act="map-home"]')?.click()); await sleep(900);
  for (let k = 0; k < 4; k++) { await G(() => document.querySelector('[data-act="map-zoom"][data-d="1"]')?.click()); await sleep(450); }
  await sleep(600);
  /* both are on the map itself, not only in the Shop's picture: the lead between the panes and the jewels in the lead round them, as the map
     draws the land */
  const land = await G(async () => { const P = CanvasRenderingContext2D.prototype, k = P.stroke, o = { pane: 0, lead: 0, gem: 0 }; P.stroke = function (p) { if (p instanceof Path2D) { const c = String(this.strokeStyle).toLowerCase(); if (c === '#17131f') o.lead++; if (c === '#e2263d' || c === '#3b78ee' || c === '#ffc02e') o.gem++; } return k.apply(this, arguments); }; const f = P.fill; P.fill = function (p) { if (p instanceof Path2D && String(this.fillStyle).toLowerCase() === '#ffffff' && Math.abs(this.globalAlpha - .46) < .01) o.pane++; return f.apply(this, arguments); }; document.querySelector('[data-act="map-home"]')?.click(); window.__game.render(); await new Promise(r => setTimeout(r, 1500)); P.fill = f; P.stroke = k; return o; });
  check(`${tag}: the panes and the jewelled lead lie on the world map`, land.lead >= 2 && land.gem >= 3 && land.pane >= 1, land);
  await shot('map');
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
await Promise.all([run('light', { width: 1280, height: 900 }, 'desk'), run('dark', { width: 390, height: 844 }, 'phone')].map((p, i) => p.catch(e => check(`${['desk', 'phone'][i]}: ran to the end`, false, e.message))));
await browser.close(); server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
