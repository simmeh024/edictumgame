// The Chancery Club's pack a month and the arms in its seal (docs/shop.md › A pack every paid month), in a browser: what a
// month holds beside Join for a nation that is no member, the choice on the Club tab, in the strip, in the bell and on a
// pack's own page, a refusal and a pack taken, what shows after it, free days of the Club, and the seal with the nation's
// arms or the quill, beside the name and in a neighbour's line; on a wide page and a phone, light and dark.
//   python3 build.py
//   node test/club-pack-e2e.mjs
// It serves public/ itself (the game in its local mode, no emulators); the Shop's answers are stood in for through the test
// probe. Screenshots go to test/out/ (club-pack-*.png).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = process.env.PUB || path.join(ROOT, 'public'), OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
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
/* 26 January 2027, 12:00 UTC: the Season Pass is on sale; the members' month runs from the 10th */
const NOW = Date.UTC(2027, 0, 26, 12), S0 = Date.UTC(2027, 0, 10), E0 = Date.UTC(2027, 1, 10), DAY = 864e5;
const PACKS = ['glasspack', 'banqpack', 'floatpack', 'medpack', 'retropack', 'sagapack', 'sparpack', 'beastpack', 'sailpack', 'afripack', 'mayapack', 'idpack', 'orpack', 'tulippack', 'cartopack', 'cbpack', 'embpack'];
const MEMBER = { vip: { from: S0, until: E0, status: 'active', plan: 'month', renews: E0, cancelAt: 0, n: 1, m: 0, f: [S0], runs: [{ s: S0, e: E0 }], per: [{ s: S0, e: E0, k: 'txn_a' }] }, owns: {}, picks: { [S0]: 'p-moire' } };

async function start(viewport, theme, tag) {
  const phone = viewport.width < 700, ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone }), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE); await page.fill('#d-name', 'Eternia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.cpk);
  await page.evaluate(packs => {
    const G = window.__game, n = G.clone(G.S.nation); delete n.onb;
    n.cz = { ...(n.cz || {}), a: { s: 'heater', d: 'plain', t: ['azure', 'or'], c: 'c-lion', ct: 'or', m: 0, on: 1 } }; G.commit(n);
    const H = window.H = window.EDICTUM_PROBE.cpk.shop(); window.asked = [];
    G.S.mode = 'world'; G.S.google = 1;
    H.cfg = { on: true, env: 'live', now: Date.now(), prices: Object.fromEntries([...packs, 'signpack', 'founder', 'pppass', 'giftvip', 'vip', 'vipyear'].map(p => [p, 'pri_' + p])) }; H.doc = {}; H.cached = false; H.statusAt = Date.now() + 1e9;
    const say = async d => { window.asked.push(d);
      if (window.refuse) { const e = window.refuse; window.refuse = null; throw Object.assign(new Error(e[1]), { code: e[0] }); }
      if (d.step === 'cpack') { const o = H.doc.vip.per.find(p => p.k && !(H.doc.packs || {})[p.k]); H.doc = { ...H.doc, packs: { ...(H.doc.packs || {}), [o.k]: { p: d.p, t: Date.now() } }, owns: { ...H.doc.owns, [d.p]: Date.now() } }; window.EDICTUM_PROBE.ns.enumShop(); return { ok: true, p: d.p, month: o.k }; }
      if (d.step === 'seal' && typeof d.q === 'boolean') { H.doc = { ...H.doc, sealq: d.q || undefined }; return { ok: true, q: d.q }; }
      return { ok: true }; };
    const use = window.claude && window.claude.use ? window.claude.use.bind(window.claude) : null;
    Object.defineProperty(window, 'claude', { configurable: true, value: { ...(window.claude || {}), use: k => k !== 'shop' ? (use ? use(k) : null) : Promise.resolve({ request: say, checkout: async () => ({ opened: true }), close() {} }) } });
    location.hash = '#shop';
  }, PACKS);
  await page.waitForSelector('.shp .shop-cd');
  /* the clock stands still, so the first notice would stay for ever and the next wait behind it */
  await page.evaluate(() => { const x = document.querySelector('#toast .toast-x'); if (x) x.click(); });
  const set = o => page.evaluate(o => { Object.assign(window.H, o); window.EDICTUM_PROBE.ns.enumShop(); window.__game.render(); }, o);
  const shot = async (n, sel) => { await until(() => page.evaluate(() => [...document.querySelectorAll('.cpk .shp-bg,.shop-dr .shp-bg')].every(i => i.complete)), 4000); const f = path.join(OUT, `club-pack-${tag}-${n}.png`); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };
  return { ctx, page, errors, set, phone, tag, shot, E: (f, a) => page.evaluate(f, a) };
}
const wide = t => t.E(() => document.documentElement.scrollWidth - innerWidth);
const click = (t, sel) => t.E(sel => { const b = document.querySelector(sel); if (!b) throw new Error('no ' + sel); b.click(); }, sel);

async function look(viewport, theme, tag) {
  const t = await start(viewport, theme, tag), { E, set } = t;
  /* ── no member: what a month holds, by the Join button ── */
  await set({ tab: 'club' }); await until(() => E(() => document.querySelector('.crm-page .cpk-worth,.shp-club .cpk-worth')));
  let r = await E(() => { const w = [...document.querySelectorAll('.cpk-worth')], b = document.querySelector('.shp-club [data-act="shop-buy"]'), s = document.querySelector('.cpk'); return { n: w.length, t: w[0] && w[0].innerText, above: w[0] && w[0].getBoundingClientRect().bottom <= b.getBoundingClientRect().top, gap: b.getBoundingClientRect().top - w[0].getBoundingClientRect().bottom, size: parseFloat(getComputedStyle(w[0].querySelector('li')).fontSize), cpk: s && s.innerText, strip: 0, packs: document.querySelectorAll('.cpk-grid [data-act="shop-open"]').length, perk: document.querySelector('.shp-perks').innerText }; });
  check(`${tag}: no member: a pack and the Season Pass with their own prices and their sum, right above Join`, r.n === 1 && /A pack of your choice/.test(r.t) && /most are €1\.99 on their own/.test(r.t) && /The Par Pari Season Pass/.test(r.t) && /€2\.49 on its own/.test(r.t) && /Together €4\.48/.test(r.t) && /€4\.99 a month/.test(r.t) && r.above && r.gap < 60 && r.size >= 14, r);
  check(`${tag}: and the seventeen packs to look at, a pack first among the perks`, /A pack of your choice, every paid month/.test(r.cpk) && r.packs === 17 && /^1\s*pack of your choice each paid month/.test(r.perk), r);
  check(`${tag}: nothing runs off the page`, await wide(t) <= 0, await wide(t)); await t.shot('join', '.crm-buy');
  await set({ tab: 'packs' }); r = await E(() => document.querySelector('.shp-strip.club')?.innerText); check(`${tag}: the Shop's Club strip says so`, /€4\.99 a month, with a pack of your choice each time/.test(r), r);

  /* ── a member with the month's choice open ── */
  await set({ doc: MEMBER }); r = await E(() => document.querySelector('.shp-strip.club')?.innerText); check(`${tag}: a member: the strip says a pack is waiting`, /Your January pack is waiting/.test(r) && /Choose one of 17 packs/.test(r), r);
  r = await E(() => window.EDICTUM_PROBE.cpk.open(window.H.doc.vip, Date.now()).length); check(`${tag}: one choice open`, r === 1, r);
  await click(t, '.shp-strip.club'); await until(() => E(() => document.querySelector('.cpk [data-act="cpk-pick"]')));
  r = await E(() => { const c = document.querySelector('.shp-club'), g = [...document.querySelectorAll('.cpk [data-act="cpk-pick"]')], k = document.querySelector('[data-act="cpk-take"]'); return { first: c.firstElementChild.className, h: document.querySelector('#cpk-h').textContent, n: g.length, cols: getComputedStyle(document.querySelector('.cpk-grid')).gridTemplateColumns.split(' ').length, tall: Math.min(...g.map(b => b.getBoundingClientRect().height)), off: k.disabled, l: k.textContent, over: g.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.dataset.p), worth: document.querySelectorAll('.cpk-worth').length }; });
  check(`${tag}: the choice comes first: seventeen packs, two or more to a row, none taken yet`, r.first === 'cpk' && r.h === 'Choose your January pack' && r.n === 17 && r.cols >= 2 && r.tall >= 44 && r.off && r.l === 'Choose a pack' && !r.over.length && !r.worth, r);
  await click(t, '.cpk [data-p="floatpack"]');
  r = await until(() => E(() => { const b = document.querySelector('.cpk [data-p="floatpack"]'), k = document.querySelector('[data-act="cpk-take"]'), q = k.getBoundingClientRect(); return b.getAttribute('aria-pressed') === 'true' && document.activeElement === b && { focus: true, l: k.textContent, on: !k.disabled, say: document.querySelector('.cpk-take p').innerText, seen: k.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)) }; }));
  check(`${tag}: pressed: it is marked, keeps the focus, and can be taken from where one is on the page`, r && r.on && r.focus && r.l === 'Take the Floating World Pack' && /See all 34 pieces/.test(r.say) && r.seen, r);
  check(`${tag}: and still nothing runs off`, await wide(t) <= 0); await E(() => document.querySelector('.cpk').scrollIntoView({ block: 'start' })); await t.shot('choose');

  /* ── a pack's own page: take it rather than pay ── */
  await set({ dr: 'medpack' }); r = await until(() => E(() => { const b = document.querySelector('.shop-dr .cpk-bar'); return b && { t: b.innerText, buy: !!document.querySelector('.shop-dr [data-act="shop-buy"]'), seen: (q => b.contains(document.elementFromPoint(q.left + q.width / 2, q.bottom - 14)))(b.getBoundingClientRect()), gap: Math.round(document.querySelector('.shp-pk').getBoundingClientRect().bottom - document.querySelector('.shp-bar').getBoundingClientRect().bottom) }; }));
  check(`${tag}: a pack's page offers it with the Club, above the price`, r && /Your January pack is still to choose/.test(r.t) && /Take it with the Club/.test(r.t) && r.buy && r.seen, r); await t.shot('pack');
  await set({ dr: 'signpack' }); r = await E(() => !!document.querySelector('.shop-dr .cpk-bar')); check(`${tag}: the Signature Set does not`, r === false); await set({ dr: '' });

  /* ── refused, then taken ── */
  await E(() => { window.refuse = ['owned', 'You already own the Floating World Pack. Choose another pack.']; }); await click(t, '.cpk-take [data-act="cpk-take"]');
  r = await until(() => E(() => { const x = document.querySelector('.shp').innerText; return /You already own the Floating World Pack\. Choose another pack/.test(x) && !document.querySelector('.cpk-take [data-act="cpk-take"]').disabled; })); check(`${tag}: a refusal is said, and the choice stays`, !!r);
  for (let i = 0; i < 12 && await E(() => { const x = document.querySelector('#toast:not([hidden]) .toast-x'); if (x) x.click(); return !!x; }); i++) await sleep(60);
  await E(() => { window.H.err = ''; }); await click(t, '.cpk-take [data-act="cpk-take"]');
  r = await until(() => E(() => { const c = document.querySelector('.cpk'); return c && /For this month you chose the Floating World Pack/.test(c.innerText) && { asked: window.asked.filter(d => d.step === 'cpack').pop(), t: c.innerText, toast: document.getElementById('toast')?.innerText, err: window.H.err }; }));
  check(`${tag}: taken: the server is asked once more, the page says what was chosen and when the next comes`, r && r.asked.p === 'floatpack' && /10 February 2027/.test(r.t) && /^The Floating World Pack is yours for good\. Wear all of it at once/.test(r.toast) && /Wear it all/.test(r.toast) && !r.err, r);
  await set({ tab: 'mine' }); r = await E(() => document.querySelector('.shp-row[data-p="floatpack"]')?.innerText); check(`${tag}: under Mine: chosen with the Club`, /Chosen with the Chancery Club/.test(r || ''), r);
  await set({ dr: 'medpack' }); r = await E(() => !!document.querySelector('.shop-dr .cpk-bar')); check(`${tag}: and no pack offers itself again this month`, r === false); await set({ dr: '' });

  /* ── the seal: the arms, the quill ── */
  await set({ tab: 'club' }); await until(() => E(() => document.querySelector('.club-wax')));
  const Q = 'M9.6,17C10.2,13.2';
  r = await E(Q => ({ w: [...document.querySelectorAll('.club-wax button')].map(b => [b.textContent.trim(), b.getAttribute('aria-pressed'), b.innerHTML.includes(Q), b.getBoundingClientRect().height]), top: document.querySelector('.shp-mem svg').outerHTML.includes(Q) }), Q);
  check(`${tag}: the seal shows the arms, with the quill to choose instead`, r.w.length === 2 && r.w[0][1] === 'true' && !r.w[0][2] && r.w[1][1] === 'false' && r.w[1][2] && r.w.every(x => x[3] >= 44) && !r.top, r);
  await E(() => document.querySelector('.club-wax').scrollIntoView({ block: 'center' })); await t.shot('seal');
  await click(t, '.club-wax [data-q="1"]'); r = await until(() => E(Q => document.querySelector('.club-wax [data-q="1"]')?.getAttribute('aria-pressed') === 'true' && { asked: window.asked.pop(), top: document.querySelector('.shp-mem svg').outerHTML.includes(Q) }, Q)); check(`${tag}: the quill chosen`, r && r.asked.q === true && r.top, r);
  await click(t, '.club-wax [data-q="0"]'); await until(() => E(Q => !document.querySelector('.shp-mem svg').outerHTML.includes(Q), Q));
  await E(() => { location.hash = '#nation'; }); r = await until(() => E(Q => { const s = document.querySelector('.club-seal'); return s && { q: s.innerHTML.includes(Q), w: s.querySelector('svg').getBoundingClientRect().width, paths: s.querySelectorAll('path').length }; }, Q));
  check(`${tag}: beside the nation's name, in its arms`, r && !r.q && r.w >= 14 && r.paths > 3, r); await E(() => document.querySelector('.club-seal').scrollIntoView({ block: 'center' })); await t.shot('name');
  r = await E(Q => { const P = window.EDICTUM_PROBE.cpk, n = window.__game.S.nation, no = { ...n, cz: { ...n.cz, a: { ...n.cz.a, on: 0 } } }; return { on: !!P.arms(n), off: P.arms(no), svg: P.seal('csl-grand', P.arms(n)).includes(Q) }; }, Q); check(`${tag}: a nation that shows no arms has the quill`, r.on && r.off === null && !r.svg, r);

  /* ── free days: the Club, and no pack ── */
  await E(() => { location.hash = '#shop'; }); await until(() => E(() => document.querySelector('.shp')));
  await set({ tab: 'club', doc: { ...MEMBER, vip: { ...MEMBER.vip, plan: 'founder', renews: 0, per: [{ s: S0, e: E0 }] } } });
  r = await until(() => E(() => document.querySelector('.cpk') && { t: document.querySelector('.cpk').innerText, pick: document.querySelectorAll('[data-act="cpk-pick"]').length })); check(`${tag}: a founder's free days say that the first paid month brings one`, r && /Free days of the Club bring no pack/.test(r.t) && !r.pick, r);
  /* every pack owned: no promise of one */
  await set({ doc: { owns: Object.fromEntries(PACKS.map(p => [p, NOW - DAY])) } }); r = await until(() => E(() => { const c = document.querySelector('.shp-club'); return c && !/pack of your choice/i.test(c.innerText.replace(/Everything the Club includes[\s\S]*/, '')) && !document.querySelector('.cpk-worth'); })); check(`${tag}: a nation with every pack is promised none`, !!r);
  check(`${tag}: no errors on the page`, !t.errors.length, t.errors); await t.ctx.close();
}
await Promise.all([look({ width: 1280, height: 860 }, 'light', 'wide'), look({ width: 375, height: 760 }, 'dark', 'phone')]);
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all good'); process.exit(failed ? 1 : 0);
