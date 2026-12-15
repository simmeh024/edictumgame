// Order a parade, in the browser (3 December 2026): the card under the Mandate on the Government page, what it
// takes from the stores, the weariness it lifts off a nation held past breaking, the mood it leaves in the cities
// and the week before the next one. Light and dark.
//   python3 build.py
//   node test/parade-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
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
const near = (a, b, e = 0.5) => Math.abs(a - b) < e;
async function until(f, ms = 10000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a founded, settled nation */
async function start(theme, viewport) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Ledgermere');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
  const act = (a, data = {}) => page.evaluate(([a, data]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, data); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
  await go('map');
  await act('map-suggest'); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
  await page.evaluate(() => { for (const b of document.querySelectorAll('[role="dialog"] button')) if (/^(Later|I have saved it)$/i.test(b.textContent.trim())) b.click(); });
  return { ctx, page, errors, go, act };
}
/* full stores and a full mandate, so the parade is paid for out of what the test put there */
const stock = (page, v) => page.evaluate(v => {
  const G = window.__game, n = G.clone(G.S.nation), now = Date.now();
  n.stock = { food: v, timber: v, iron: v, oil: v, goods: v }; n.stockAt = now; n._stockSet = true;
  n.mdt = { v: 10, t: now };
  G.commit(n); G.render();
}, v);
/* a nation worn down to v and held in the war past the point its people will bear */
const wear = (page, v) => page.evaluate(v => {
  const G = window.__game, n = G.clone(G.S.nation), now = Date.now();
  n.wwy = v; n.wwyAt = now; n.wwo = now;
  G.commit(n); G.render();
  return { wwy: G.S.nation.wwy, wwo: !!G.S.nation.wwo };
}, v);
/* the mood of the nation's own cities now */
const moods = page => page.evaluate(() => {
  const G = window.__game, C = G.CSITE(), T = C.territory(), mi = T.byId[G.NPX().myId()];
  return C.cityState(T).all.filter(c => c.active && c.hi === mi).map(c => [c.nm, c.mood]);
});
const plan = page => page.evaluate(() => {
  const P = window.EDICTUM_PROBE.pd.plan();
  return { cost: { ...P.cost }, short: [...P.short], wait: P.wait, md: P.md, c: P.c, ww: P.ww, ok: P.ok };
});
/* the figures and the stores at the top of Government Actions, beside what the stores really hold */
const figs = page => page.evaluate(() => {
  const el = document.getElementById('gv-act-figs'); if (!el) return null;
  const G = window.__game, st = G.GB().stockNow(G.S.nation, Date.now());
  return {
    labels: [...el.querySelectorAll('.fig .lbl')].map(x => x.textContent.trim()),
    values: [...el.querySelectorAll('.fig .fig-v')].map(x => x.innerText.replace(/\s+/g, ' ').trim()),
    subs: [...el.querySelectorAll('.fig > .fig-s')].map(x => x.innerText.replace(/\s+/g, ' ').trim()),
    meter: !!el.querySelector('.ww-m'),
    stock: [...document.querySelectorAll('#gv-p-actions .stk-i')].map(b => [b.dataset.r, b.querySelector('[data-live="stk3"]').textContent, String(Math.floor(st[b.dataset.r] + 1e-6))]),
    short: [...document.querySelectorAll('#gv-p-actions .stk-i.stk-short')].map(b => b.dataset.r),
  };
});
const card = page => page.evaluate(() => {
  const el = document.getElementById('gv-pd');
  return el ? { text: el.innerText.replace(/\s+/g, ' ').trim(), cost: [...el.querySelectorAll('.ww-cost')].map(d => [...d.querySelectorAll('div')].map(x => x.innerText.replace(/\s+/g, ' ').trim())) } : null;
});

/* ── the card, the order and the week after it ── */
{
  const { page, errors, go, act } = await start('light', { width: 1280, height: 1000 });
  await stock(page, 5000);
  await go('government');
  const tabs = await page.evaluate(() => [...document.querySelectorAll('.gv-tab')].map(b => b.id));
  check('Government Actions is a tab of its own, next to Laws', tabs.slice(-2).join() === 'gv-tab-laws,gv-tab-actions', tabs);
  const label = await page.evaluate(() => { const b = document.getElementById('gv-tab-actions'); return b ? b.textContent.trim() : null; });
  check('and it is called Government Actions', label === 'Government Actions', label);
  const where = await page.evaluate(() => ({ overview: !!document.querySelector('#gv-p-overview #gv-pd'), actions: !!document.querySelector('#gv-p-actions #gv-pd'),
    link: (() => { for (const li of document.querySelectorAll('#gv-md .gv-md-c li')) if (/Order a parade/.test(li.textContent)) { const b = li.querySelector('button'); return b ? [b.dataset.v, b.textContent.trim(), li.querySelector('b').textContent] : null; } return null; })() }));
  check('the parade card left the Overview for the new tab', !where.overview && where.actions, where);
  check('the Mandate card lists it at 2, sending a reader to Government Actions', !!where.link && where.link[0] === 'actions' && where.link[1] === 'Government Actions' && where.link[2] === '2', where.link);
  await page.click('#gv-tab-actions'); await sleep(250);
  const shown = await page.evaluate(() => { const el = document.getElementById('gv-pd'); return { tab: document.getElementById('gv').dataset.tab, seen: !!el && el.offsetParent !== null, hash: location.hash }; });
  check('clicking the tab shows the parade', shown.tab === 'actions' && shown.seen && shown.hash === '#government/actions', shown);
  const f0 = await figs(page);
  check('the tab opens on the mandate, war weariness and the next parade', f0 && f0.labels.join() === 'Mandate,War weariness,Next parade'
    && /^10 of 10/.test(f0.values[0]) && /^0 of 100/.test(f0.values[1]) && f0.values[2] === 'Ready' && f0.meter, f0);
  check('and the stores of every material, as many as there are', f0 && f0.stock.length === 5 && f0.stock.every(([r, v, want]) => v === want), f0 && f0.stock);
  await page.locator('#gv').screenshot({ path: path.join(OUT, 'gov-actions-tab-light.png') });
  const c0 = await card(page);
  check('the parade has its card on the Government page', !!c0 && /A parade/.test(c0.text), c0 && c0.text.slice(0, 80));
  check('the card says what the parade takes and what it gives', !!c0 && c0.cost.length === 2 && c0.cost[0].length === 3, c0 && c0.cost);

  const P0 = await plan(page);
  check('a third of a day’s food, oil and goods', P0.cost.food > 0 && P0.cost.oil > 0 && P0.cost.goods > 0, P0.cost);
  check('the figures on the card are the figures in the plan',
    !!c0 && c0.cost[0].join(' ').includes(String(P0.cost.food)) && c0.cost[0].join(' ').includes(String(P0.cost.goods)), c0 && c0.cost[0]);
  check('it costs 2 mandate and can be ordered', P0.c === 2 && P0.ok === true, P0);

  /* worn down to 110, which only an overrule can hold */
  const w = await wear(page, 110);
  check('a nation can be held at 110 by an overrule', near(w.wwy, 110) && w.wwo, w);
  const P1 = await plan(page);
  check('at 110 the parade lifts 50 points', P1.ww === 50, P1.ww);
  const c1 = await card(page);
  check('and the card says so', /−50|-50/.test(c1.text), c1.text.slice(0, 400));
  const f1 = await figs(page);
  check('and the weariness figure reads 110 of the 120 an overrule holds', !!f1 && /^110 of 120/.test(f1.values[1]), f1 && f1.values);
  await go('war');
  const lever = await page.evaluate(() => { const el = document.getElementById('ww-card'); return el ? el.innerText.replace(/\s+/g, ' ') : ''; });
  check('the war office names the parade among the ways down', /parade/i.test(lever), lever.slice(0, 300));
  /* its link opens the Government page on the new tab */
  await page.click('#ww-card [data-gv-tab="actions"]');
  await until(() => page.evaluate(() => window.__game.S.view === 'government')); await sleep(400);
  const jumped = await page.evaluate(() => { const g = document.getElementById('gv'), el = document.getElementById('gv-pd'); return { view: window.__game.S.view, tab: g && g.dataset.tab, seen: !!el && el.offsetParent !== null }; });
  check('and its link opens Government Actions', jumped.view === 'government' && jumped.tab === 'actions' && jumped.seen, jumped);

  const before = { st: await page.evaluate(() => ({ ...window.__game.GB().stockNow(window.__game.S.nation, Date.now()) })), moods: await moods(page) };
  await act('pd-ask'); await sleep(250);
  const asked = await card(page);
  check('it asks before it spends', /Order the parade\?/.test(asked.text), asked.text.slice(0, 200));
  await act('pd-order'); await sleep(600);

  const after = await page.evaluate(() => {
    const G = window.__game, n = G.S.nation;
    return { st: { ...G.GB().stockNow(n, Date.now()) }, wwy: n.wwy || 0, wwo: !!n.wwo, pdb: n.pdb ? { ...n.pdb } : null, pdk: !!n.pdk,
      mdt: n.mdt ? n.mdt.v : null, log: (n.log || []).filter(l => l.k === 'parade').length, happy: n.s.happy };
  });
  check('the stores paid for it', near(before.st.food - after.st.food, P1.cost.food, 2) && near(before.st.goods - after.st.goods, P1.cost.goods, 2),
    { food: [before.st.food, after.st.food, P1.cost.food], goods: [before.st.goods, after.st.goods, P1.cost.goods] });
  check('weariness fell by 50, to 60', near(after.wwy, 60), after.wwy);
  check('and the overrule handed back the room it borrowed', after.wwo === false, after.wwo);
  check('the mandate paid 2 of its 10', near(after.mdt, 8, 0.2), after.mdt);
  check('the parade is on the record and in the log', !!after.pdb && after.pdb.v === 8 && after.pdk && after.log === 1, after);
  const m2 = await moods(page);
  const lift = m2.map(([nm, v], i) => v - (before.moods[i] ? before.moods[i][1] : 0));
  check('every city of its own is 8 happier', m2.length > 0 && lift.every(d => d === 8), { before: before.moods, after: m2 });

  const P2 = await plan(page);
  check('no second parade this week', P2.ok === false && P2.wait > 6 * 864e5, { ok: P2.ok, days: P2.wait / 864e5 });
  const c2 = await card(page);
  check('and the card says when the next one may be ordered', /One parade a week/.test(c2.text), c2.text.slice(-200));
  const btn = await page.evaluate(() => { const b = document.querySelector('[data-act="pd-ask"]'); return b ? b.disabled : null; });
  check('the button is out of reach until then', btn === true, btn);
  const f2 = await figs(page);
  check('and the figures at the top count down to it, with weariness at 60', !!f2 && /\d+ ?d/.test(f2.values[2]) && f2.values[2] !== 'Ready' && /^60 of 100/.test(f2.values[1]), f2 && f2.values);

  await page.evaluate(() => { const el = document.getElementById('gv-pd'); if (el) el.scrollIntoView({ block: 'center' }); });
  await sleep(300);
  await page.locator('#gv-pd').screenshot({ path: path.join(OUT, 'parade-card-light.png') });
  check('no page errors', errors.length === 0, errors);
}

/* ── the same card in the dark, and on a phone ── */
{
  const { page, errors, go } = await start('dark', { width: 390, height: 900 });
  await stock(page, 5000);
  await wear(page, 120);
  await go('government');
  await page.click('#gv-tab-actions'); await sleep(300);
  const P = await plan(page);
  check('at the ceiling of 120 the parade lifts 60', P.ww === 60, P.ww);
  const c = await card(page);
  check('the card is drawn on a phone too', !!c && /A parade/.test(c.text), c && c.text.slice(0, 80));
  await page.evaluate(() => { const el = document.getElementById('gv-pd'); if (el) el.scrollIntoView({ block: 'center' }); });
  await sleep(300);
  await page.locator('#gv-pd').screenshot({ path: path.join(OUT, 'parade-card-dark.png') });
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
  await page.locator('#gv-act').screenshot({ path: path.join(OUT, 'gov-actions-figs-dark.png') });
  /* nearly empty stores: the strip marks what a parade is short of, and the figure says so */
  await stock(page, 10); await sleep(300);
  const f = await figs(page);
  const want = await page.evaluate(() => { const P = window.EDICTUM_PROBE.pd.plan(); return ['food', 'oil', 'goods'].filter(r => 10 < P.cost[r]); });
  check('with the stores low, the strip marks what a parade is short of', !!f && want.length > 0 && f.short.join() === want.join(), { short: f && f.short, want });
  check('and the next-parade figure names it', !!f && f.values[2] === 'Ready' && /^Short of/.test(f.subs[f.subs.length - 1] || ''), f && f.subs);
  check('no page errors in the dark', errors.length === 0, errors);
}

/* ── a parade ordered on a save two days old: at peace weariness falls 10 a day (WW_PEACE), so 50 saved then is 30 now,
   and a 40-point parade leaves nothing. Stamping the clock at the parade used to keep the 20 points the peace had taken
   off (10 left instead of none) */
{
  const { page, errors } = await start('light', { width: 1280, height: 1000 });
  await stock(page, 5000);
  const r = await page.evaluate(() => {
    const G = window.__game, n = G.S.nation, now = Date.now();
    n.wwy = 50; n.wwyAt = now - 2 * 864e5; delete n.wwo;
    const cut = window.EDICTUM_PROBE.pd.plan().ww;
    window.EDICTUM_PROBE.pd.order();
    return { cut, wwy: G.S.nation.wwy || 0, pdk: !!G.S.nation.pdk };
  });
  check('a parade on a stale save keeps the fall since that save', r.pdk && r.cut === 40 && near(r.wwy, 0), r);
  check('no page errors on the stale save', errors.length === 0, errors);
}

await browser.close();
server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
