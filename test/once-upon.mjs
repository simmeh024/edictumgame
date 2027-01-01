import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Once Upon a Nation Pack in the browser, on the page as built, with no Firestore (a local game) and the clock at 12:00 UTC on
// 10 January 2027: its thirty-five pieces drawn by the game's own code; its card and its page in the Shop, every piece with
// its picture and its line; worn, each in its own slot; the letter paper's words clear of the wood along its foot; the charges on
// the pages of the book; the pop-up poster; the Gingerbread Cabinet in Redecorate, tried on by a nation without the pack (and not
// saved) and kept by one with it; the Midnight Galop in the Anthem Studio, closed and then open; the meadow and the briar on the
// world map itself; and none of it named anywhere while the Shop does not sell it. Light on a desktop and dark on a phone, side by side.
//   python3 build.py && node test/once-upon.mjs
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
const NOW = Date.UTC(2027, 0, 10, 12);
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'functions', 'shop-catalogue.json'), 'utf8')).products.talepack;
const HALL = ['c_oupep', 's_oubed', 'd_ouchoc', 'l_oupump', 'm_oufrog'];

async function run(theme, viewport, tag) {
  const phone = tag === 'phone', ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  const shot = async n => { await G(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.screenshot({ path: path.join(OUT, `once-upon-${tag}-${n}.png`) }); }, G = (f, x) => page.evaluate(f, x);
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
  const own = on => G(([on, t]) => { const W = window.EDICTUM_PROBE.ou; W.shop().doc = on ? { owns: { talepack: t } } : { owns: {} }; W.enumShop(); window.__game.render(); }, [on, NOW - 864e5]);
  const sells = on => G(on => { const H = window.EDICTUM_PROBE.ou.shop(), S = window.__game.S; S.mode = on ? 'world' : 'local'; S.google = on ? 1 : 0; H.cfg = { on: true, env: 'live', now: Date.now(), prices: Object.assign({ tulippack: 'pri_t' }, on ? { talepack: 'pri_m' } : {}) }; H.statusAt = Date.now() + 1e9; }, on);

  /* ── not sold yet: the office, the hall and the pack are nowhere to be read ── */
  await own(false); await G(() => { const H = window.EDICTUM_PROBE.ou.shop(); H.cfg = { on: true, env: 'live', now: Date.now(), prices: { tulippack: 'pri_t' } }; });
  await until(() => G(() => { const E = window.EDICTUM_PROBE.OFE(); return !!E.ofcDecGet() && !!E.OFC_DEC.j; }));
  const before = await G(() => { const E = window.EDICTUM_PROBE.OFE(); E.ofeOpen(''); E.OFE.tab = 'sets'; return true; });
  const hid = await until(() => G(() => document.querySelectorAll('.ofe-setc').length && [...document.querySelectorAll('.ofe-setc b')].map(b => b.textContent)));
  const tabs = {};
  for (const t of ['floor', 'walls', 'carpet', 'sofa', 'desk', 'lamp', 'more']) { await page.click(`.ofe-tabs [data-ofe="tab"][data-v="${t}"]`); await sleep(60); tabs[t] = await G(() => (document.querySelector('#ofc-st') || document.body).innerHTML.match(/\b._ou(?:pep|bed|choc|pump|frog|trail|oven|wheel|bears|stalk|slip)|outiles|ouicing|ouginger/g)?.length || 0); }
  check(`${tag}: before the Shop sells it, no Gingerbread Cabinet in Redecorate`, before && hid && !hid.includes('The Gingerbread Cabinet') && Object.values(tabs).every(v => !v), { hid, tabs });
  await G(() => window.EDICTUM_PROBE.OFE().ofeExit()); await sleep(100); await page.keyboard.press('Escape'); await until(() => G(() => !window.EDICTUM_PROBE.OFC().OFC.on), 3000);

  /* ── every piece, drawn by the game ── */
  await own(true);
  /* drawn before the page with the pictures is here: a stand-in, never a hole */
  const early = await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.ou; return W.ids().map(id => { let h; try { h = W.piece(id, n, 1); } catch (e) { h = 'ERR ' + e.message; } return /^ERR |undefined|NaN/.test(String(h)) ? [id, String(h).slice(0, 120)] : 0; }).filter(Boolean); });
  check(`${tag}: before its pictures have come, no piece breaks`, !early.length, early);
  check(`${tag}: the pack's drawings come`, !!await until(() => G(() => !!window.EDICTUM_PROBE.ou.art())));
  await until(() => G(() => /svg|img/.test(window.EDICTUM_PROBE.ou.piece('pb-threebears', window.__game.S.nation, 1))));
  const art = await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.ou, o = { bad: [], names: W.names(), ids: W.ids() };
    for (const id of W.ids()) for (const big of [0, 1]) { let h; try { h = W.piece(id, n, big); } catch (e) { h = 'ERR ' + e.message; } if (!h || /^ERR |undefined|NaN/.test(h)) o.bad.push([id, big, String(h).slice(0, 120)]); }
    const safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
    o.arms = safe(() => W.arms({ s: 'storybook', d: 'plain', t: ['azure', 'or'], c: 'c-frogprince', ct: 'or', m: 0, on: 1 })); o.flag = safe(() => W.flag({ ...n.flag, p: 'mattresses', e: 'e-glassslipper' })); o.framed = safe(() => W.framed('f-mirrormirror', W.flag(n.flag)));
    o.land = safe(() => W.land(n, { big: 1, te: 'te-toadstool', tb: 'tb-briar' })); o.stamp = safe(() => W.stamp('s-happily', n)); o.letter = safe(() => W.letter(n, 'Our ships carry your grain.')); o.coin = safe(() => W.coin(n, { met: 'strawgold', shape: 'magicbean' })); o.note = safe(() => W.note(n)); o.med = safe(() => W.med(n, { w: 73, x: 56 }));
    return o; });
  /* the Open Storybook: two to eight charges, with a bordure or without, keep on its pages (and off the bordure) */
  const rim = await G(() => { const X = window.EDICTUM_PROBE.AST(), W = window.EDICTUM_PROBE.ou, NS = 'http://www.w3.org/2000/svg', h = document.createElementNS(NS, 'svg'); h.setAttribute('viewBox', '0 0 100 120'); h.style.cssText = 'position:absolute;left:-999px;width:100px;height:120px'; document.body.appendChild(h);
    const inner = document.createElementNS(NS, 'path'), g = document.createElementNS(NS, 'g'); inner.setAttribute('d', W.well); g.innerHTML = X.czDivBody('bordure', '#000', X.czShieldPath('storybook')); h.append(inner, g); const bd = g.firstElementChild, out = []; let least = 1;
    for (const d of ['plain', 'bordure']) for (const [cn, ca] of [[2, ''], [2, 'pale'], [2, 'bend'], [2, 'chief'], [2, 'resp'], [3, ''], [3, 'fess'], [3, 'pale'], [3, 'bend'], [3, 'chief'], [5, ''], [6, ''], [8, '']]) { const a = X.czCleanArms({ s: 'storybook', d, t: ['azure', 'or'], c: 'c-star', ct: 'or', cn, ca, m: 0, on: 1 });
      for (const [x, y, k] of X.czChargeSpots(a)) { least = Math.min(least, k); if (![[0, -1], [1, 0], [0, 1], [-1, 0], [.78, .78], [-.78, .78], [.78, -.78], [-.78, -.78]].every(([u, v]) => { const p = new DOMPoint(x + u * 46 * k, y + v * 46 * k); return inner.isPointInFill(p) && !(d === 'bordure' && bd.isPointInFill(p)); })) { out.push([d, cn, ca, +x.toFixed(1), +y.toFixed(1), +k.toFixed(3)]); break; } } }
    h.remove(); return { out, least: +least.toFixed(3) }; });
  check(`${tag}: two to eight charges stand on the pages of the book, and off its bordure`, !rim.out.length && rim.least > .06, rim);
  check(`${tag}: all thirty-five pieces draw, small and large, with nothing undefined`, art.ids.length === 35 && !art.bad.length, art.bad);
  const parts = Object.entries(art).filter(([, v]) => typeof v === 'string');
  check(`${tag}: and so do the arms, the flag, its frame, the land, the stamp, a letter and the money`, parts.length === 9 && parts.every(([, v]) => v.length > 400 && !/^ERR |undefined|NaN/.test(v)), parts.map(([k, v]) => [k, v.length, v.slice(0, 60)]));
  check(`${tag}: their names`, JSON.stringify(art.names) === JSON.stringify({ sh: 'Open storybook', ch: 'a frog with a crown on its head and a numbered ticket in its hands', pat: 'Twenty Mattresses', cu: 'Spinning Wheel', met: 'Straw into Gold', shape: 'Magic bean', emb: 'Glass Slipper', w72: 'Grandmother’s bonnet', w73: 'Red hood', x56: 'Growing nose', look: 'Pop-Up Book' }), art.names);

  /* on the money: the wheels on both sides and both ways up, and the bean's own edge on both sides of a coin */
  const cash = await G(() => { const n = window.__game.S.nation, W = window.EDICTUM_PROBE.ou, o = {}; for (const or of ['', 'v']) { const a = W.note(n, { pat: 'spinwheel', or }), b = W.note(n, { pat: 'guilloche', or }); o['note' + or] = [a.length, /undefined|NaN/.test(a), a !== b]; } for (const back of [0, 1]) { const a = W.coin(n, { met: 'strawgold', shape: 'magicbean' }, back), b = W.coin(n, { met: 'gold', shape: 'round' }, back); o['coin' + back] = [a.length, /undefined|NaN|<!--bean-->/.test(a), a !== b && a.includes('M39.7')]; } return o; });
  check(`${tag}: the wheels on a note and the bean of straw and gold, both sides`, Object.values(cash).every(v => v[0] > 1500 && !v[1] && v[2]), cash);

  /* the letter paper: its picture, the words clear of its border and of the wood along its foot, and the apple on it */
  const pap = await G(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:360px'; d.innerHTML = window.EDICTUM_PROBE.ou.letter(window.__game.S.nation, 'Our ships carry your grain.'); document.body.appendChild(d); const b = d.querySelector('.lp-i-chapter'), c = b && getComputedStyle(b), t = b && b.querySelector('p:not(.dm-note-h)'), B = b && b.getBoundingClientRect(), T = t && t.getBoundingClientRect(), w = b && b.querySelector('.ls-ou-apple'), o = c && { pics: (c.backgroundImage + getComputedStyle(b, '::before').backgroundImage + getComputedStyle(b, '::after').backgroundImage).split('url(').length - 1, left: Math.round(T.left - B.left), top: Math.round(T.top - B.top), foot: Math.round(B.bottom - T.bottom), wax: !!w && w.getBoundingClientRect().width > 10 }; d.remove(); return o; });
  check(`${tag}: a letter on Chapter One has its picture, the words clear of the border and the wood, and its apple`, !!pap && pap.pics >= 2 && pap.left >= 14 && pap.top >= 14 && pap.foot >= 50 && pap.wax, pap);
  /* the passport's coach: the country's name on it whatever its length */
  const um = await G(() => ['Oz', 'Norvheim', 'The Free Isles of Karveskan', 'The Commonwealth of Greater Valemont'].map(nm => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:600px'; d.innerHTML = '<svg viewBox="0 0 122 66" width="600" height="325">' + window.EDICTUM_PROBE.ou.pass({ sh: 'ps-pumpkin', bd: 'pb-single', ink: 'pi-blue', ic: '', t1: nm, t2: 'WELCOME ASHORE', nm }, Date.now()) + '</svg>'; document.body.appendChild(d); const g = d.querySelector('svg'), B = g.getBoundingClientRect(), A = [...g.querySelectorAll('text')], arcs = A.filter(t => t.querySelector('textPath')), room = arcs.map(t => g.querySelector(t.querySelector('textPath').getAttribute('href')).getTotalLength() - t.getComputedTextLength()), flat = A.filter(t => !arcs.includes(t)).map(t => t.getBoundingClientRect()).every(r => r.left >= B.left - 1 && r.right <= B.right + 1); const o = [nm, A.length, room.every(r => r >= 0) && flat, room.map(r => +r.toFixed(1)), /undefined|NaN/.test(d.innerHTML), A.map(t => t.textContent).join('|')]; d.remove(); return o; }));
  check(`${tag}: on the passport, the coach keeps its words, whatever the name's length`, um.every(x => x[1] >= 1 && x[2] && !x[4]), um);

  /* the poster: the book in three shapes, the nation standing up in it, and the map's own things back when it is done */
  const post = {};
  for (const sh of phone ? ['portrait'] : ['portrait', 'wide', 'square']) post[sh] = await G(async sh => { const c = await window.EDICTUM_PROBE.ou.render(sh, false); if (!c || !c.getContext) return null; const g = c.getContext('2d'), at = (x, y) => [...g.getImageData(Math.round(x * c.width), Math.round(y * c.height), 1, 1).data].slice(0, 3); const P = window.EDICTUM_PROBE.ou.art().pst; let reds = 0; for (let y = .02; y < .98; y += .02) { const [r, gg, b] = at(.022 + .002 * (y > .5), y); if (r > 110 && gg < 70 && b < 80) reds++; } return { w: c.width, h: c.height, corner: at(.004, .004), reds, on: !!P.on, url: window.__shot === sh ? '' : (window.__shot = sh, c.toDataURL('image/png')) }; }, sh);
  for (const [k, v] of Object.entries(post)) if (v && v.url) { fs.writeFileSync(path.join(OUT, `once-upon-${tag}-poster-${k}.png`), Buffer.from(v.url.split(',')[1], 'base64')); v.url = v.url.length; }
  check(`${tag}: the Pop-Up Book is a poster: the night round it and the red of its cover, in every shape`, Object.values(post).every(v => v && v.w > 300 && v.h > 300 && v.corner[2] > v.corner[0] && v.corner[2] > 60 && !v.on && v.url > 50000), post);

  /* ── the Shop: the card, the page and every piece on it ── */
  await own(false); await sells(true); await G(() => { location.hash = '#shop'; window.__game.render(); });
  await page.waitForSelector('.shop-cd[data-p="talepack"]', { timeout: 9000 });
  await until(() => G(() => { const i = document.querySelector('.shop-cd[data-p="talepack"] .shp-bg'); return i && i.complete && i.naturalWidth > 0; }));
  const card = await G(() => { const c = document.querySelector('.shop-cd[data-p="talepack"]'); c.scrollIntoView({ block: 'center' }); return { t: c.textContent.replace(/\s+/g, ' '), pics: c.querySelectorAll('.shp-a').length, scene: c.querySelector('.shp-bg')?.naturalWidth || 0 }; });
  check(`${tag}: its card: the scene, three pieces and €1.99`, /Once Upon a Nation Pack/.test(card.t) && /€1\.99/.test(card.t) && card.pics === 3 && card.scene > 0, card);
  await sleep(250); await shot('shop');
  await G(() => document.querySelector('.shop-cd-open[data-p="talepack"]').click()); await page.waitForSelector('.shop-dr .shop-talepack');
  await until(() => G(() => [...document.querySelectorAll('.shop-dr img')].every(i => i.complete)));
  const pg = await G(() => { const d = document.querySelector('.shop-dr'), tiles = [...d.querySelectorAll('.shp-tile')];
    return { n: tiles.length, names: new Set(tiles.map(x => x.title)).size, words: [...d.querySelectorAll('.shp-words li')].filter(l => /: .{8,}\.$/.test(l.textContent)).length, cut: d.scrollWidth - d.clientWidth,
      bad: tiles.filter(x => { const a = x.querySelector('.shp-a'); return !a || !a.children.length || /undefined|NaN/.test(a.innerHTML); }).map(x => x.dataset.id),
      small: tiles.filter(x => { const r = x.querySelector('.shp-a').firstElementChild?.getBoundingClientRect(), b = x.getBoundingClientRect(); return !r || r.width < 14 || r.height < 6 || r.right > b.right + 3 || r.left < b.left - 3; }).map(x => x.dataset.id),
      chips: [...d.querySelectorAll('.shp-chip')].map(c => c.textContent), buy: d.querySelectorAll('[data-act="shop-buy"][data-p="talepack"]').length }; });
  check(`${tag}: its page: thirty-five pictures, names and lines, each inside its tile`, pg.n === 35 && pg.names === 35 && pg.words === 35 && !pg.bad.length && !pg.small.length && pg.cut <= 0 && pg.buy === 1, pg);
  /* one by one in the large picture: inside it, and none empty */
  const big = [];
  for (const id of CAT.grants) {
    await G(id => { const H = window.EDICTUM_PROBE.ou.shop(); H.pc = id; H.at = 'all'; window.__game.render(); const t = document.querySelector(`.shop-dr .shp-tile[data-id="${id}"]`); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }, id);
    await until(() => G(() => [...document.querySelectorAll('.shp-pv img')].every(i => i.complete)), 3000);
    const r = await G(id => { const v = document.querySelector('.shp-pv'), a = v.querySelector('.shp-a'), c = a && a.firstElementChild, B = v.getBoundingClientRect(), b = c && c.getBoundingClientRect(); return { id, on: document.querySelector('.shp-tile[aria-pressed="true"]')?.dataset.id, w: b && Math.round(b.width), h: b && Math.round(b.height), out: !b || b.left < B.left - 2 || b.right > B.right + 2 || b.top < B.top - 2 || b.bottom > B.bottom + 2, pic: [...v.querySelectorAll('.sg-pic')].map(i => i.naturalWidth), lines: (() => { const e = v.querySelector('.hero-name'); if (!e) return 0; const R = document.createRange(); R.selectNodeContents(e); return new Set([...R.getClientRects()].map(q => Math.round(q.top / 8))).size; })() }; }, id);
    big.push(r); if (['of-gingerbread', 'an-galop', 'cd-faraway', 'in-midnight', 'mo-cowcame', 'np-covers', 'lp-i-chapter', 'pl-popbook', 'pb-threebears', 'rp-redhood', 'm-braid', 'cs-magicbean', 'ps-pumpkin', 's-happily', 'tb-briar', 'te-toadstool', 'f-mirrormirror', 'sh-storybook', 'pn-beanstalk'].includes(id)) { await sleep(120); await page.locator('.shop-dr').screenshot({ path: path.join(OUT, `once-upon-${tag}-piece-${id}.png`) }); }
  }
  check(`${tag}: each of them large in the preview, inside it`, big.every(x => x.on === x.id && x.w > 40 && x.h > 14 && !x.out), big.filter(x => x.on !== x.id || !(x.w > 40 && x.h > 14) || x.out));
  check(`${tag}: the nation's name whole, on one line of its card`, big.find(x => x.id === 'cd-faraway').lines === 1, big.find(x => x.id === 'cd-faraway'));
  check(`${tag}: the Gingerbread Cabinet and the Midnight Galop as pictures`, big.find(x => x.id === 'of-gingerbread').pic[0] === 1120 && big.find(x => x.id === 'an-galop').pic[0] === 1120, big.filter(x => x.pic.length));
  check(`${tag}: nothing wider than the screen`, await G(() => document.documentElement.scrollWidth - innerWidth) <= 0);
  await page.keyboard.press('Escape'); await until(() => G(() => !document.querySelector('.shop-dr')));

  /* ── the Gingerbread Cabinet, tried on without the pack: shown, marked, with the way to the Shop, and not saved ── */
  const open = async set => { await G(set => window.EDICTUM_PROBE.OFE().ofeOpen(set), set); return until(() => G(() => { const O = window.EDICTUM_PROBE.OFE().OFE; return O.on && !!document.querySelector('.ofe-setc') && O.d.p.map(q => q.k); })); };
  const tried = await open('gingercabinet'), c1 = await G(() => { const c = [...document.querySelectorAll('.ofe-setc')].find(x => x.querySelector('b').textContent === 'The Gingerbread Cabinet'); return { t: c && c.textContent.replace(/\s+/g, ' '), shop: !!(c && c.querySelector('[data-ofe="shop"][data-v="gingercabinet"]')), lead: document.querySelector('.ofe-hint').textContent, out: window.EDICTUM_PROBE.OFE().ofeOut(window.__game.S.nation) }; });
  check(`${tag}: without the pack the Gingerbread Cabinet can be tried on, its card leading to the Shop`, !!tried && HALL.every(k => tried.includes(k)) && c1.shop && /Shop/.test(c1.t) && /Not yours/.test(c1.t) && /one from the Shop/.test(c1.lead), { tried, c1 });
  check(`${tag}: and none of it would be saved, the room as it was`, c1.out.d === null && c1.out.dropped > 0, c1.out);
  await G(() => document.querySelector('.ofe-setc [data-ofe="shop"][data-v="gingercabinet"]').click());
  check(`${tag}: “See the pack” leaves Redecorate for its page in the Shop, open on the Gingerbread Cabinet`, !!await until(() => G(() => !!document.querySelector('.shop-dr .shop-talepack') && document.querySelector('.shp-tile[aria-pressed="true"]')?.dataset.id === 'of-gingerbread' && !window.EDICTUM_PROBE.OFC().OFC.on)), await G(() => location.hash));
  await page.keyboard.press('Escape'); check(`${tag}: Escape closes it`, !!await until(() => G(() => !document.querySelector('.shop-dr')), 3000));

  /* ── owned: worn in every slot, the Gingerbread Cabinet kept ── */
  await own(true);
  const worn = await G(() => { const Q = window.__game, W = window.EDICTUM_PROBE.ou, n = Q.clone(Q.S.nation);
    n.cz = Object.assign({}, n.cz || {}, { te: 'te-toadstool', tb: 'tb-briar', pn: 'pn-beanstalk', cd: 'cd-faraway', t: 't-everafter', p: 'p-breadcrumbs', f: 'f-mirrormirror', st: 's-happily', ins: 'in-midnight', np: 'np-covers', mo: 'mo-cowcame', m: 'm-braid',
      a: Object.assign({}, (n.cz || {}).a || window.EDICTUM_PROBE.sp.defArms(n), { s: 'storybook', c: 'c-frogprince' }) });
    n.flag = Object.assign({}, n.flag, { p: 'mattresses', e: 'e-glassslipper' }); n.mapc = '#51FBEA'; Q.commit(n); Q.render();
    const c = window.EDICTUM_PROBE.sp.cz(Q.S.nation); return { c: [c.te, c.tb, c.pn, c.cd, c.t, c.p, c.f, c.st, c.ins, c.np, c.mo, c.m, c.a && c.a.s, c.a && c.a.c, Q.S.nation.flag.p, Q.S.nation.flag.e], worn: W.worn(Q.S.nation) }; });
  check(`${tag}: owned, every slot keeps its piece`, worn.c.join() === 'te-toadstool,tb-briar,pn-beanstalk,cd-faraway,t-everafter,p-breadcrumbs,f-mirrormirror,s-happily,in-midnight,np-covers,mo-cowcame,m-braid,storybook,c-frogprince,mattresses,e-glassslipper' && worn.worn.length >= 16 && worn.worn.includes('hx-fairyglass'), worn);
  const mine = await open('gingercabinet'); await until(() => G(() => [...document.querySelectorAll('#ofe-pic image')].length > 5)); await sleep(900); await shot('office-edit');
  const saved = await G(() => { const E = window.EDICTUM_PROBE.OFE(), n = window.__game.S.nation, o = E.ofeOut(n), first = document.querySelector('.ofe-setc'); E.ofeSave(); const d = window.__game.S.nation.ofc.d || {}; return { dropped: o.dropped, first: first && first.textContent.replace(/\s+/g, ' ').trim(), f: d.f, wp: d.wp, wc: d.wc, p: (d.p || []).map(q => q[0]), worn: window.EDICTUM_PROBE.ou.worn(window.__game.S.nation).includes('of-gingerbread') }; });
  check(`${tag}: with the pack the whole Gingerbread Cabinet is kept, first among the sets`, !!mine && saved.dropped === 0 && saved.f === 'outiles' && saved.wp === 'ouicing' && saved.wc === 'ouginger' && HALL.every(k => saved.p.includes(k)) && /^The Gingerbread Cabinet\s*Shop/.test(saved.first) && /Yours/.test(saved.first) && saved.worn, saved);
  await G(() => { const E = window.EDICTUM_PROBE.OFE(); if (E.OFE.on) E.ofeExit(); }); await sleep(900); await shot('office');
  const other = await G(() => { const E = window.EDICTUM_PROBE.OFE(), Q = window.__game, n = Q.S.nation; const v = E.ofcView(n, E.OFC_DEC.j, E.ofcDecOf(n)); window.EDICTUM_PROBE.ou.shop().doc = { owns: {} }; window.EDICTUM_PROBE.ou.enumShop(); const w = E.ofcView(n, E.OFC_DEC.j, E.ofcDecOf(n)); const m = Q.clone(n); return [new Set(v.p.map(q => q[0]).filter(k => /^._ou(pep|bed|choc|pump|frog)$/.test(k))).size, /_ou(pep|bed|choc|pump|frog)/.test(JSON.stringify(w)), /_ou(pep|bed|choc|pump|frog)/.test(JSON.stringify(E.ofcView(m, E.OFC_DEC.j, E.ofcDecOf(m))))]; });
  check(`${tag}: a room shows none of it once the pack is not the nation's, nor for a nation the server does not vouch for`, other[0] === 5 && !other[1] && !other[2], other);

  /* ── the Midnight Galop: closed without the pack, open with it, and it plays its own band ── */
  await own(false); await page.keyboard.press('Escape'); await G(() => { location.hash = '#nation'; window.__game.render(); });
  await G(() => window.EDICTUM_PROBE.AN().anStOpen()); await until(() => page.$('#an-st:not([hidden]) [data-an="set"][data-f="st"][data-v="galop"]'));
  const shut = await G(() => { const b = document.querySelector('[data-an="set"][data-f="st"][data-v="galop"]'); return { lk: b.classList.contains('lk'), t: b.title, g: [...document.querySelectorAll('.an-seg-g')].map(x => x.textContent) }; });
  check(`${tag}: The Midnight Galop is in the Studio, closed, and says where it comes from`, shut.lk && /comes with the Once Upon a Nation Pack in the Shop/.test(shut.t) && shut.g.includes('Once Upon a Nation Pack'), shut);
  await own(true); await G(() => { const A = window.EDICTUM_PROBE.AN(); A.anStClose(); A.anStOpen(); }); await until(() => page.$('#an-st:not([hidden]) [data-an="set"][data-f="st"][data-v="galop"]:not(.lk)'));
  await page.click('[data-an="set"][data-f="st"][data-v="galop"]'); await sleep(250);
  const hall = await until(() => G(() => { const A = window.EDICTUM_PROBE.AN(), d = A.AN.d; if (!d || d.st !== 'galop') return null; const a = window.EdictumAnthem && window.EdictumAnthem.compose({ s: 21, v: 2, st: 'galop', mo: 'playful', k: 2, sc: 'major', bpm: 152, du: 45, ins: ['harp', 'strings', 'harpsi', 'bassgtr', 'flute', 'kit'] });
    return a && { bpm: d.bpm, sub: document.getElementById('an-st-sub').textContent, roles: a.roles, band: A.anBandOf('galop', false) }; }));
  check(`${tag}: with the pack it opens: 152 a minute, home before the clock has struck twelve, a band without the Club's`, !!hall && hall.bpm === 152 && /home before the clock has struck twelve/.test(hall.sub) && hall.roles.harp === 'lead' && [...hall.band].sort().join() === 'bassgtr,flute,harp,harpsi,kit,strings', hall);
  await shot('studio');
  await own(false); await sells(false); await G(() => { const A = window.EDICTUM_PROBE.AN(); A.AN.d.st = 'folk'; A.anStClose(); A.anStOpen(); }); await sleep(250);
  check(`${tag}: and it is not named while the Shop does not sell it`, await G(() => !!document.querySelector('[data-an="set"][data-f="st"]') && !document.querySelector('[data-an="set"][data-f="st"][data-v="galop"]')));
  await G(() => window.EDICTUM_PROBE.AN().anStClose());

  /* ── where it all shows ── */
  await page.keyboard.press('Escape'); await own(true); await sells(true); await G(() => { document.getElementById('an-st')?.setAttribute('hidden', ''); location.hash = '#nation'; window.__game.render(); }); await sleep(700); await G(() => scrollTo(0, 0)); await sleep(100);
  /* the card on the nation's own page is a tall one: the hills and the castle along its foot, every word above them; the motto in the braid */
  const cd = await G(() => { const h = document.querySelector('.hero.cd-faraway'); if (!h) return null; h.scrollIntoView({ block: 'start' }); const I = h.querySelector('.hero-in'), H = h.getBoundingClientRect(), pics = ['', '::before', '::after'].map(p => getComputedStyle(h, p || null).backgroundImage).join().split('url(').length - 1, ink = [...I.querySelectorAll('.hero-name, .hero-motto, .hero-title, .hero-sub')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height), cut = [...I.querySelectorAll('*')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height && (r.right > H.right + 1 || r.left < H.left - 1)).length; return { w: Math.round(H.width), h: Math.round(H.height), pics, cut, z: getComputedStyle(I).zIndex, name: Math.round(I.querySelector('.hero-name').getBoundingClientRect().width), low: Math.max(...ink.map(r => Math.round(H.bottom - r.bottom))) }; });
  const mot = await G(() => { const n = window.__game.S.nation, own = document.querySelector('.hero .hero-motto.mf-braid'); return { own: own && own.textContent.trim(), pencil: !!own?.querySelector('[data-act="cz-jump"]'), motto: n.motto }; });
  check(`${tag}: the motto on its page stands in the Golden Braid without quotation marks, the pencil beside it`, mot.own === mot.motto && mot.pencil, mot);
  check(`${tag}: on the nation's page the card has its picture, and nothing sticks out of it`, !!cd && cd.pics >= 1 && !cd.cut && cd.name > 100, cd);
  await sleep(300); await G(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.locator('.hero.cd-faraway').first().screenshot({ path: path.join(OUT, `once-upon-${tag}-card.png`) }); await G(() => scrollTo(0, 0));
  check(`${tag}: nothing wider than the screen on the Nation page`, await G(() => document.documentElement.scrollWidth - innerWidth) <= 0); await shot('nation');
  await G(() => { location.hash = '#map'; }); await sleep(1100);
  /* close on the capital: the meadow, the briar round it, the beanstalk */
  await G(() => document.querySelector('[data-act="map-home"]')?.click()); await sleep(900);
  for (let k = 0; k < 4; k++) { await G(() => document.querySelector('[data-act="map-zoom"][data-d="1"]')?.click()); await sleep(450); }
  await sleep(600);
  /* both are on the map itself, not only in the Shop's picture: the page's own finish and border are asked for by the map as it draws the land */
  const land = await G(async () => { const P = CanvasRenderingContext2D.prototype, o = { tile: 0, leaf: 0 }, cp = P.createPattern, k = P.stroke, f = P.fill, green = c => /^#(2c6b41|4f9a4a|7cb342|8cc63f|1f4d2e)$/.test(String(c).toLowerCase()); P.createPattern = function () { o.tile++; return cp.apply(this, arguments); }; P.stroke = function (p) { if (p instanceof Path2D && green(this.strokeStyle)) o.leaf++; return k.apply(this, arguments); }; P.fill = function (p) { if (p instanceof Path2D && green(this.fillStyle)) o.leaf++; return f.apply(this, arguments); }; document.querySelector('[data-act="map-home"]')?.click(); window.__game.render(); await new Promise(r => setTimeout(r, 1500)); P.createPattern = cp; P.stroke = k; P.fill = f; return o; });
  check(`${tag}: the meadow and the briar lie on the world map`, land.leaf >= 1, land);
  await shot('map');
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
await Promise.all([run('light', { width: 1280, height: 900 }, 'desk'), run('dark', { width: 390, height: 844 }, 'phone')].map((p, i) => p.catch(e => check(`${['desk', 'phone'][i]}: ran to the end`, false, e.message))));
await browser.close(); server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
