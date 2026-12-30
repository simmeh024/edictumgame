// What an edict's card promises is what the stockpile gets. The answer works on a copy of the nation, and the economy did
// not know the copy: "+1,441 timber at once" paid a handful, an income for some days came out just as small, and what
// the stockpile had made since the last save was lost with it (27 December 2026).
//   python3 build.py
//   node test/edict-amounts-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the test
// probe.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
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
async function until(f, ms = 15000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(100); } }
const num = s => +String(s).replace(/,/g, '');

const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
/* no daily desk: it is drawn by the nation's seed, and "Answer 4 edicts" ended with the fourth answer here and paid 5 goods in
   the same save, so a price of 28 looked like 23 (the browser tests of test/lib.mjs hold it back too) */
await page.addInitScript(() => { window.EDICTUM_NO_DESK = true; window.EDICTUM_PROBE = g => { window.G = g; }; });
await page.goto(BASE);
await page.fill('#d-name', 'Plankmere');
await page.click('#found-btn');
await page.waitForFunction(() => window.G && window.G.S.nation && window.G.S.view);
const act = (a, data = {}) => page.evaluate(([a, data]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, data); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
await page.evaluate(() => { location.hash = '#map'; });
await until(() => page.evaluate(() => window.G.S.view === 'map'));
await act('map-suggest'); await act('settle');
await until(() => page.evaluate(() => (window.G.S.nation.cities || []).length > 0));

/* a large nation with a big store, half a day after its last save: stores as given, one edict on the desk */
const ready = (id, stock, hours = 0) => page.evaluate(([id, stock, hours]) => {
  const G = window.G, now = Date.now(), n = G.clone(G.S.nation), c = n.cities[0];
  n.pop = 400; n.popAt = now; delete n.onb;
  if (!(c.b || []).some(b => b.k === 'warehouse')) c.b = (c.b || []).concat({ k: 'warehouse', s: now - 9e7, d: now - 8e7, a: 1, wl: 4, wr: 1 });
  n.stock = { food: 500, timber: 500, iron: 500, oil: 500, goods: 500, ...stock }; n.stockAt = now; n._stockSet = true;
  n.inbox = [{ id, at: now }]; n.issueClock = now; n.edi = []; n.jve = [];
  G.commit(n);
  if (hours) G.S.nation.stockAt = Date.now() - hours * 3600e3;
  G.S.view = 'issues'; G.S.openIssue = id; G.S.result = null; G.render();
}, [id, stock, hours]);
/* the promise on answer o's card, the answer pressed, and the stores it left */
async function press(id, o) {
  const btn = `.opts [data-act="answer"][data-id="${id}"][data-o="${o}"]`;
  await page.waitForSelector(btn);
  const said = await page.evaluate(sel => { const b = document.querySelector(sel).closest('.opt-b') || document.querySelector(sel).parentElement, p = b.querySelector('.opt-jve'); return p ? p.textContent : ''; }, btn);
  /* the stores read and the answer pressed in one go, so nothing the page does by itself comes in between */
  const was = await page.evaluate(([id, o]) => { const st = { ...window.G.S.nation.stock }, b = document.createElement('button'); b.dataset.act = 'answer'; b.dataset.id = id; b.dataset.o = String(o); document.body.appendChild(b); b.click(); b.remove(); return st; }, [id, o]);
  await until(() => page.evaluate(id => window.G.S.result && window.G.S.result.id === id, id));
  return { said, was, ...(await page.evaluate(() => ({ st: { ...window.G.S.nation.stock }, edi: window.G.S.nation.edi || [], jve: window.G.S.nation.jve || [], notes: (window.G.S.result.geo || []).filter(x => x[0] === 'Stockpile' || x[0] === 'Joint enterprise').map(x => x[1]) }))) };
}
/* a nation grown at a stroke is given its milestones' and achievements' gifts at its next saves: they come first, and the
   checks begin once the stores have stood still for a second and a half */
{
  await ready('sys-desks-for-planks', {});
  let last = '', since = Date.now();
  await until(async () => {
    const s = await page.evaluate(() => { const G = window.G; G.commit(G.clone(G.S.nation)); return JSON.stringify(Object.values(G.S.nation.stock).map(v => Math.round(v / 2))); });
    if (s !== last) { last = s; since = Date.now(); }
    return Date.now() - since > 1500;
  });
}
/* an answer may also earn a new achievement rank, which gives 15 iron and 15 goods (RANK_GIFT) with the same save: these
   edicts never touch iron, so its rise tells how much of the goods was that gift */
const gift = r => 15 * Math.round((r.st.iron - r.was.iron) / 15);
const near = (a, b, by) => Math.abs(a - b) <= by;

/* the player's own case: Desks for Planks, motion III */
{
  await ready('sys-desks-for-planks', {});
  const r = await press('sys-desks-for-planks', 2), m = r.said.match(/\+([\d,]+) timber at once[^+]*\+([\d,]+) goods at once/);
  check('the card names timber and goods at once', !!m, r.said);
  const T = m ? num(m[1]) : 0, g = m ? num(m[2]) : 0;
  check('…a large nation’s share, not the smallest amount there is', T > 40 && g > 40, { T, g });
  check('the timber on the card is in the stockpile', near(r.st.timber - r.was.timber, T, Math.max(2, T * 0.01)), { promised: T, got: r.st.timber - r.was.timber });
  check('the goods on the card are in the stockpile', near(r.st.goods - r.was.goods - gift(r), g, Math.max(2, g * 0.01)), { promised: g, got: r.st.goods - r.was.goods, gift: gift(r) });
  console.log('     ', JSON.stringify({ card: r.said, notes: r.notes, timber: [r.was.timber, r.st.timber], goods: [r.was.goods, r.st.goods] }));
}

/* what the stockpile made since the last save is kept when an edict pays into it */
{
  await ready('sys-desks-for-planks', {}, 12);
  const want = await page.evaluate(() => { const G = window.G, x = window.EDICTUM_PROBE.jve(), n = G.S.nation; return { food: n.stock.food + x.stockRates(n).food / 2, rate: x.stockRates(n).food }; });
  const r = await press('sys-desks-for-planks', 2);
  check('half a day of food since the last save is kept', want.rate > 5 && near(r.st.food, want.food, Math.max(1, want.rate * 0.02)), { want, got: r.st.food });
}

/* an income for some days: a day of it as the card says */
{
  await ready('ecn-wedding-return', {});
  const r = await press('ecn-wedding-return', 2), m = r.said.match(/goods \+([\d,.]+) a day for 5 days/i);
  check('an income on the card is the income that runs', !!m && r.edi.length === 1 && r.edi[0][0] === 'goods' && near(r.edi[0][1], num(m[1]), 0.11 + num(m[1]) * 0.01), { said: r.said, edi: r.edi });
}

/* a price is paid as the card says too */
{
  await ready('sys-wrong-number', {});
  const r = await press('sys-wrong-number', 1), m = r.said.match(/−([\d,]+) goods at once/);
  check('a price on the card is the price paid', !!m && near(r.was.goods - r.st.goods + gift(r), num(m[1]), 2), { said: r.said, paid: r.was.goods - r.st.goods, gift: gift(r) });
}

/* stores with little room, or none: the card says what will fit, and that is what comes */
{
  const cap = await page.evaluate(() => { const n = window.G.S.nation; return Math.max(...[n.whPeak || 0, 400]); });
  await ready('sys-desks-for-planks', { timber: cap - 20, goods: cap });
  const r = await press('sys-desks-for-planks', 2), m = r.said.match(/\+([\d,]+) timber at once \(all there is room for\)/);
  check('a nearly full store: the card names the room left', !!m && num(m[1]) <= 20 && /no room for more goods/i.test(r.said), { cap, said: r.said });
  check('…and that much comes in', !!m && near(r.st.timber - r.was.timber, num(m[1]), 1.1) && near(r.st.goods, r.was.goods, 0.5), { was: r.was, st: r.st });
}

/* a joint enterprise a partner has agreed to begins at the next save: it yields what the nation's own size gives, as the
   card reckons it (jveDay on the nation itself). There is no neighbour in the local mode, so the proposal is put in by hand */
{
  await ready('sys-desks-for-planks', {});
  const r = await page.evaluate(() => {
    const G = window.G, x = window.EDICTUM_PROBE.jve(), now = Date.now(), n = G.clone(G.S.nation), is = x.JVE_ISSUES.find(i => i.jv && i.jv.k === 'food' && i.o.some(o => o.jv === 1));
    const want = x.jveDay(G.S.nation, is, 1, 0, 1).v;
    n.jve = [{ i: is.id, w: 'a', to: 'someone', t: now - 6 * 3600e3, tm: 1, y: 1, d: now - 1000 }]; G.commit(n);
    const e = G.S.nation.jve[0]; return { want, began: !!e.s, v: e.v };
  });
  check('a joint enterprise yields what the card reckons', r.began && r.want > 3 && near(r.v, r.want, 0.11 + r.want * 0.01), r);
}

check('no page errors', errors.length === 0, errors);
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
