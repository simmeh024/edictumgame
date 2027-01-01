// Christmas Day 2026 in a browser (game/parts/js/2026-12-29-christmas-day.js, docs/shop.md › The Christmas present): the
// edict lies on every desk from the player's own 25 December until the end of 7 January and opens by itself, gift-wrapped;
// pulling the bow shows it; it cannot be vetoed; its answer brings the present, a click opens that, and it leads to the
// Shop, where one pack is free. On a desk in dark with a linked sign-in, on a phone in light as a guest (who gives an
// email address), and once more asking for less motion. A guest buying a pack gives an address too.
//   python3 build.py && node test/christmas-day.mjs
// It serves public/ itself (the game's local mode, no emulators); the Shop's server answers through a stand-in for
// window.claude. The day is set by hand (window.EDICTUM_XD). Screenshots go to test/out/ (christmas-day-*.png).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 9000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }
const T = (y, m, d, h = 0, mi = 0) => new Date(y, m, d, h, mi).getTime();
const ON = ['founder', 'winterpack', 'sparpack', 'beastpack', 'sailpack', 'afripack', 'mayapack', 'idpack', 'orpack', 'tulippack', 'cartopack', 'cbpack', 'embpack', 'sagapack', 'retropack', 'medpack', 'floatpack', 'banqpack', 'glasspack', 'talepack'];
const CAT = JSON.parse(fs.readFileSync(new URL('../functions/shop-catalogue.json', import.meta.url), 'utf8')), NOT = CAT.xmasGift.not || [];
const PACKS = ON.filter(p => p !== 'founder' && !NOT.includes(p)).length;

async function start({ vp, theme, motion = 'no-preference', linked, at }) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: theme, reducedMotion: motion, hasTouch: vp.width < 700 }), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.clock.setSystemTime(at);
  await page.addInitScript(t => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_XD = t; try { localStorage.setItem('statehood.mlkopen.v1', '1'); } catch (e) {} }, at);
  await page.goto(BASE);
  await page.fill('#d-name', 'Novanna'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.XD);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(500);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  /* the server stood in for: what it was asked is kept in window.__asked, and it gives what is chosen or refuses */
  await page.evaluate(([sold, linked]) => {
    const G = window.__game, H = window.H = window.EDICTUM_PROBE.wp.shop(); window.__asked = [];
    const use = window.claude && window.claude.use ? window.claude.use.bind(window.claude) : null;
    Object.defineProperty(window, 'claude', { configurable: true, value: { ...(window.claude || {}), use: k => k !== 'shop' ? (use ? use(k) : null) : Promise.resolve({
      request: async d => { window.__asked.push(d);
        if (d.step === 'status') return H.cfg;
        if (d.step === 'xgift') { if (window.__refuse) throw Object.assign(new Error(window.__refuse), { code: 'xgift_chosen' }); setTimeout(() => window.__take({ xg: d.p, owns: { [d.p]: Date.now() } }), 50); return { ok: true, p: d.p }; }
        if (d.step === 'checkout') return { txn: 'txn_aaaaaaaaaaaa', env: 'fake', token: 't', email: d.email || '' };
        return { ok: true }; },
      checkout: async o => { window.__opened = o; return { opened: true }; } }) } });
    window.__take = doc => { Object.assign(H, { doc, cached: false }); G.render(); };
    H.cfg = { on: true, env: 'fake', now: Date.now(), prices: Object.fromEntries([...sold, 'giftvip', 'vip', 'vipyear'].map(p => [p, 'pri_' + p])) }; H.doc = {}; H.cached = false; H.statusAt = Date.now() + 1e9;
    G.S.mode = 'world'; G.S.google = linked ? 1 : 0;
  }, [ON, linked]);
  const decided = k => page.evaluate(k => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.dec = k; G.commit(n); G.render(); }, k);
  return { ctx, page, errors, decided, day: t => page.evaluate(t => { window.EDICTUM_XD = t; }, t) };
}
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const onDesk = p => p.evaluate(() => { window.__game.render(); const S = window.__game.S; return { open: S.openIssue || '', wrap: !!document.getElementById('xd-wrap'), xd: S.nation.xd || null }; });
/* the contrast of an element's words against the ground given, at least 4.5 to 1 */
const reads = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return 0; const rgb = c => { const v = c.match(/[\d.]+/g).map(Number); return /^color\(srgb/.test(c) ? v.map((x, i) => i < 3 ? x * 255 : x) : v; }, L = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  let g = e, bg = null; while (g && !bg) { const c = rgb(getComputedStyle(g).backgroundColor); if (c.length < 4 || c[3] === 1) bg = c; g = g.parentElement; } const a = L(rgb(getComputedStyle(e).color)), b = L(bg || [255, 255, 255]); return Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 10) / 10; }, sel);

const DESK = { width: 1280, height: 900 }, PHONE = { width: 390, height: 844 };
const RUNS = [
  { tag: 'desk', vp: DESK, theme: 'dark', linked: true, opt: 3, pack: 'sagapack' },
  { tag: 'phone', vp: PHONE, theme: 'light', linked: false, opt: 0, pack: 'medpack' },
  { tag: 'still', vp: DESK, theme: 'light', motion: 'reduce', linked: true, opt: 1, pack: 'idpack' },
].filter(r => !process.env.XD_RUN || process.env.XD_RUN.split(',').includes(r.tag));
for (const r of RUNS) {
  const { tag } = r, eve = T(2026, 11, 24, 23, 58), noon = T(2026, 11, 25, 12), t = await start({ ...r, at: noon }), p = t.page, shot = k => p.screenshot({ path: path.join(OUT, `christmas-day-${tag}-${k}.png`) });

  /* ── when ── */
  await t.day(eve); await t.decided(3); await sleep(2600);
  check(`${tag}: nothing on Christmas Eve`, !(await onDesk(p)).open);
  await t.day(noon); await t.decided(0); await sleep(2600);
  check(`${tag}: a nation that has decided nothing yet is left to its first edict`, !(await onDesk(p)).open);
  await t.decided(3);
  check(`${tag}: on the 25th the edict opens by itself, still wrapped`, await until(async () => { const d = await onDesk(p); return d.open === 'xmas-parcel' && d.wrap; }), await onDesk(p));
  const wrapped = await p.evaluate(() => ({ tag: document.querySelector('.xd-tag').textContent, bow: document.querySelector('.xd-bow').getBoundingClientRect().width, lights: document.querySelectorAll('.xd-garland .xd-gb').length, q: !!document.querySelector('.issue-q') }));
  check(`${tag}: paper, a bow to pull, its label, a string of lights, and the text not shown yet`, /To Novanna/.test(wrapped.tag) && /Do not open until the 25th/.test(wrapped.tag) && wrapped.bow >= 200 && wrapped.lights >= 40 && !wrapped.q, wrapped);
  check(`${tag}: nothing wider than the screen`, await wide(p) <= 0, await wide(p));
  await shot('1-wrapped');

  /* ── the edict ── */
  await p.click('.xd-bow'); await p.waitForSelector('.paper.edict.xd .opts');
  const ed = await p.evaluate(() => ({ h: document.querySelector('.paper.edict.xd .h1').textContent, opts: document.querySelectorAll('.paper.edict.xd .opt').length, scene: !!document.querySelector('.xd-scene svg'), veto: document.querySelectorAll('.paper.edict.xd [data-act="dismiss"]').length, snow: document.querySelectorAll('.xd-scene .xd-snow i').length, holes: /\{[A-Z]+\}/.test(document.querySelector('.paper.edict.xd').textContent), focus: document.activeElement?.className }));
  check(`${tag}: the bow pulled: the story, the snowy steps, four answers, no veto, every name filled in`, ed.h === 'Do Not Open Until the 25th' && ed.opts === 4 && ed.scene && !ed.veto && ed.snow > 20 && !ed.holes && /h1/.test(ed.focus), ed);
  const inks = []; for (const s of ['.paper.edict.xd .h1', '.paper.edict.xd .issue-q', '.paper.edict.xd .opt:nth-child(1) .btn', '.paper.edict.xd .opt:nth-child(2) .btn', '.paper.edict.xd .opt:nth-child(3) .btn', '.paper.edict.xd .opt:nth-child(4) .btn', '.paper.edict.xd .opt-b p']) inks.push([s, await reads(p, s)]);
  check(`${tag}: every word on it reads in ${r.theme}`, inks.every(x => x[1] >= 4.5), inks);
  check(`${tag}: nothing wider than the screen, unwrapped`, await wide(p) <= 0, await wide(p));
  await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'dismiss'; b.dataset.id = 'xmas-parcel'; document.body.appendChild(b); b.click(); b.remove(); });
  check(`${tag}: a veto is refused`, (await onDesk(p)).open === 'xmas-parcel');
  await sleep(300); await p.evaluate(() => window.scrollTo(0, 0)); await shot('2-edict');
  await p.evaluate(() => document.querySelector('.paper.edict.xd .opts').scrollIntoView()); await sleep(200); await shot('3-answers');

  /* ── the answer and the present ── */
  await p.click(`.paper.edict.xd [data-act="answer"][data-o="${r.opt}"]`);
  const saved = await until(() => p.evaluate(() => window.__game.S.nation.xd));
  check(`${tag}: the answer is kept in n.xd`, saved && saved.k === r.opt + 1 && !saved.o, saved);
  await until(() => p.evaluate(() => document.getElementById('xdp')));
  const box = await p.evaluate(() => ({ t: document.getElementById('xdp-h')?.textContent, tap: document.getElementById('xdp-tap')?.textContent, focus: document.activeElement?.id, fx: document.getElementById('xdp-d')?.textContent, got: document.getElementById('xdp-got')?.textContent, holes: /\{[A-Z]+\}/.test(document.getElementById('xdp')?.textContent || '') }));
  check(`${tag}: the present stands there shut, in focus, with nothing given away`, box.focus === 'xdp-box' && /Click the present/.test(box.tap) && box.got === '' && box.fx.length > 40 && !box.holes, box);
  await sleep(500); await shot('4-present');
  await p.click('#xdp-box'); if (tag !== 'still') { await sleep(420); await shot('5-opening'); }
  await p.waitForSelector('#xdp.got #xdp-go'); if (tag !== 'still') { await sleep(700); await shot('5-dealt'); }
  await until(() => p.evaluate(() => document.querySelectorAll('.xdp-art svg').length === 5)); await sleep(1900);
  const got = await p.evaluate(() => { const g = document.getElementById('xdp-got').getBoundingClientRect(), b = document.getElementById('xdp-go').getBoundingClientRect(); return { h: document.querySelector('.xdp-big').textContent, p: document.getElementById('xdp-got').textContent, o: !!window.__game.S.nation.xd.o, focus: document.activeElement?.id, cards: [...document.querySelectorAll('.xdp-card')].filter(c => c.querySelector('.xdp-art svg') && c.querySelector('b').textContent).length, own: new Set([...document.querySelectorAll('.xdp-art')].map(a => a.innerHTML)).size, seen: b.top >= 0 && b.bottom <= innerHeight && g.left >= 0 && g.right <= innerWidth }; });
  check(`${tag}: opened: “Choose a free pack from the Shop”, ${PACKS} of them, until 7 January; five shown as their own Par Pari cards`, got.h === 'Choose a free pack from the Shop' && got.p.includes(`${PACKS} are waiting for you, until 7 January`) && got.o && got.focus === 'xdp-go' && got.cards === 5 && got.own === 5 && got.seen, got);
  await shot('6-reveal');

  /* ── the Shop ── */
  await p.click('#xdp-go'); await p.waitForSelector('.xd-banner');
  await until(() => p.evaluate(() => { const i = [...document.querySelectorAll('.shp .shp-bg')]; return i.length > 5 && i.every(x => x.complete); }));
  const shop = await p.evaluate(() => ({ take: [...document.querySelectorAll('.shop-cd .xd-take')].map(b => b.dataset.p), cards: document.querySelectorAll('.shop-cd').length, h: document.getElementById('xd-bn-h').textContent, big: [...document.querySelectorAll('.xd-take')].every(b => b.offsetHeight >= 36), not: [...document.querySelectorAll('.shop-cd-open')].map(b => b.dataset.p) }));
  check(`${tag}: in the Shop “Take it free” is on every pack, never on the Founder’s Package or a gift of the Club`, shop.take.length === PACKS && !shop.take.includes('founder') && !shop.take.includes('giftvip') && shop.big, shop);
  check(`${tag}: a pack that came out while the present was still being chosen is there to buy, not to take, and the present says so`, NOT.length > 0 && NOT.every(k => shop.not.includes(k) && !shop.take.includes(k) && got.p.includes(`The ${CAT.products[k].name} is new and not part of the present.`)), { NOT, shown: shop.not, p: got.p.slice(-300) });
  check(`${tag}: nothing wider than the screen, in the Shop`, await wide(p) <= 0, await wide(p));
  await shot('7-shop');
  if (tag === 'phone') { /* a guest buys with an address; the Club needs a sign-in */
    await p.evaluate(() => document.querySelector('.shop-cd-open[data-p="retropack"]').click()); await p.waitForSelector('.shop-dr .shop-retropack'); await until(() => p.evaluate(() => !document.querySelector('.shop-dr').getAnimations().some(a => a.playState === 'running')));
    const both = await p.evaluate(() => [...document.querySelectorAll('.shop-dr .xd-take,.shop-dr [data-act="shop-buy"]')].map(b => b.dataset.act + ':' + b.dataset.p));
    check('phone: a pack’s window has both, free first', both[0] === 'xd-take:retropack' && both.includes('shop-buy:retropack'), both);
    await shot('8-pack'); await p.click('.shop-dr [data-act="shop-buy"][data-p="retropack"]'); await p.waitForSelector('#gml');
    await p.keyboard.press('Escape'); check('phone: Escape closes the address window and leaves the pack’s open', await p.evaluate(() => !document.getElementById('gml') && !!document.querySelector('.shop-dr')));
    await p.click('.shop-dr [data-act="shop-buy"][data-p="retropack"]'); await p.waitForSelector('#gml'); await sleep(200); await shot('8-guest-mail');
    await p.click('#gml-go'); const none = await p.evaluate(() => document.getElementById('gml-m-e').textContent);
    await p.fill('#gml-m', 'pat@'); await p.click('#gml-go'); const bad = await p.evaluate(() => document.getElementById('gml-m-e').textContent);
    check('phone: a guest who buys is asked for an address, and a wrong one is said so', none === 'Enter your email address.' && /does not look like an email/.test(bad) && !(await p.evaluate(() => window.__asked.some(a => a.step === 'checkout'))), { none, bad });
    await p.fill('#gml-m', 'pat@example.com'); await p.click('#gml-go');
    const buy = await until(() => p.evaluate(() => window.__opened && { a: window.__asked.find(a => a.step === 'checkout'), o: window.__opened.email }));
    check('phone: the address goes to the server with the pack, and to Paddle’s checkout', buy && buy.a.product === 'retropack' && buy.a.email === 'pat@example.com' && buy.o === 'pat@example.com', buy);
    await p.evaluate(() => { window.H.open = null; window.H.busy = ''; window.__asked = []; const b = document.createElement('button'); b.dataset.act = 'shop-buy'; b.dataset.p = 'vip'; document.body.appendChild(b); b.click(); b.remove(); }); await sleep(300);
    const club = await p.evaluate(() => ({ gml: !!document.getElementById('gml'), err: window.H.err, asked: window.__asked.length, say: document.querySelector('.shop-err')?.textContent }));
    check('phone: the Club asks for a linked sign-in and says why', !club.gml && club.err === 'link' && !club.asked && /renews by itself/.test(club.say || ''), club);
    await p.evaluate(() => { window.H.err = ''; window.H.after = null; window.H.dr = ''; document.querySelectorAll('dialog[open]').forEach(d => d.close()); window.__game.render(); });
  }
  if (tag === 'desk') { /* from the pack's own window */
    await p.evaluate(k => document.querySelector(`.shop-cd-open[data-p="${k}"]`).click(), r.pack); await p.waitForSelector(`.shop-dr .xd-take[data-p="${r.pack}"]`); await sleep(500); await shot('8-pack'); await p.click(`.shop-dr .xd-take[data-p="${r.pack}"]`);
  } else await p.evaluate(k => document.querySelector(`.shop-cd .xd-take[data-p="${k}"]`).click(), r.pack);
  await p.waitForSelector('#xdt');
  const ask = await p.evaluate(() => ({ h: document.getElementById('xdt-h').textContent, mail: document.getElementById('xdt-m')?.value, final: /choice is final/.test(document.getElementById('xdt-d').textContent) }));
  check(`${tag}: it asks before it gives${r.linked ? '' : ', with the guest’s address filled in'}`, /^Take the .+\?$/.test(ask.h) && ask.final && (r.linked ? ask.mail === undefined : ask.mail === 'pat@example.com'), ask);
  await sleep(200); await shot('9-ask');
  await p.evaluate(() => { window.__refuse = 'You have already chosen your Christmas present: the Saga Pack.'; }); await p.click('#xdt-ok');
  check(`${tag}: a refusal is said in the window, and it can be tried again`, await until(() => p.evaluate(() => /already chosen/.test(document.getElementById('xdt-err')?.textContent || '') && !document.getElementById('xdt-ok').disabled)));
  await p.evaluate(() => { window.__refuse = ''; }); await p.click('#xdt-ok'); await p.waitForSelector('#xdt-cz');
  const sent = await p.evaluate(() => window.__asked.filter(a => a.step === 'xgift').slice(-1)[0]);
  check(`${tag}: the choice goes to the server${r.linked ? '' : ' with the address'}`, sent.p === r.pack && (r.linked ? sent.email === undefined : sent.email === 'pat@example.com'), sent);
  await sleep(250); await shot('10-yours');
  await p.click('#xdt-no'); await sleep(400);
  if (tag === 'desk') { check('desk: the pack’s window now says it is owned, as the present', await p.evaluate(() => /Your Christmas present/.test(document.querySelector('.shop-dr')?.textContent || '') && !document.querySelector('.shop-dr [data-act="shop-buy"][data-p="sagapack"]'))); await p.keyboard.press('Escape'); await until(() => p.evaluate(() => !document.querySelector('.shop-dr'))); }
  const after = await p.evaluate(() => ({ take: document.querySelectorAll('.xd-take').length, bn: !!document.querySelector('.xd-banner') }));
  check(`${tag}: one pack only: the banner and the other buttons are gone`, !after.take && !after.bn, after);

  /* ── another visit ── */
  await p.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.xd.o; window.EDICTUM_PROBE.XD().XD.later = false; window.EDICTUM_PROBE.XD().XD.done = ''; window.__take({}); G.S.result = null; G.commit(n); location.hash = '#overview'; });
  check(`${tag}: a present left shut comes back on the next visit`, await until(() => p.evaluate(() => !!document.getElementById('xdp-box'))));
  await p.keyboard.press('Escape'); await sleep(2500);
  check(`${tag}: “Later” leaves it until the next visit`, !(await p.evaluate(() => !!document.getElementById('xdp'))));
  await p.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); n.xd.o = 1; G.commit(n); location.hash = '#edicts'; }); await sleep(500);
  check(`${tag}: until it is chosen, the desk says the present is waiting`, await until(() => p.evaluate(() => !!document.querySelector('.xd-note [data-act="xd-shop"]'))));
  /* every pack owned: the box says thank you, and nothing leads to an empty choice */
  await p.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.xd.o; G.commit(n); window.__take({ owns: Object.fromEntries(window.EDICTUM_PROBE.XD().xdPacks().map(k => [k, 1])) }); window.EDICTUM_PROBE.XD().xdShow(); });
  await p.click('#xdp-box'); await p.waitForSelector('#xdp-ok');
  check(`${tag}: a nation with every pack is thanked instead`, await p.evaluate(() => /already own every pack/.test(document.querySelector('.xdp-big').textContent) && !document.getElementById('xdp-go')));
  await p.click('#xdp-ok');
  await t.day(T(2027, 0, 8, 0, 1));
  await p.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.xd; const X = window.EDICTUM_PROBE.XD(); X.XD.went = false; G.commit(n); G.render(); });
  await sleep(2400); check(`${tag}: from 8 January it no longer comes`, !(await onDesk(p)).open);
  check(`${tag}: no errors on the page`, !t.errors.length, t.errors.slice(0, 5));
  await t.ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} FAILED` : 'all ok');
process.exit(failed ? 1 : 0);
