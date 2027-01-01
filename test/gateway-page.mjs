// The World Gateway page (30 December 2026; docs/world-gateway.md) in a browser: the way out of a nation without an Airport,
// with one of tier II and with a World Gateway; the retool on the Cities page; the links offered and standing and what they bring; the form
// for each kind; the arrivals, the regions and the passport; the Museum, the World page and How to play; a phone and the dark. What other
// players do is put on the page as the server would tell it: test/gateway-e2e.mjs goes through the server.
//   python3 build.py
//   node test/gateway-page.mjs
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
const S = (f, a) => page.evaluate(f, a);
const txt = sel => S(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
const shot = async n => page.screenshot({ path: path.join(OUT, 'gateway-' + n + '.png'), fullPage: true });
const port = o => edit(new Function('n', 'now', `const c=n.cities[0];c.b=c.b.filter(b=>b.k!=='airport')${o ? `.concat(Object.assign({k:'airport',s:now-9*864e5,d:now-8*864e5,a:1},${JSON.stringify(o)}))` : ''};n.stock={food:4000,timber:4000,iron:4000,oil:4000,goods:4000};n.stockAt=now;n._stockSet=true;`));
/* the links of the region, the state of the world and a nation of another region, as the server would tell them */
const put = (o = {}) => S(o => {
  const W = window.EDICTUM_PROBE.gateway(), G = window.__game, now = Date.now(), D = 864e5, me = G.myId(), cap = G.S.nation.cities[0].c, fl = i => ({ p: ['tri-v', 'bi-h', 'cross'][i % 3], c: ['#8c1d2f', '#f4efe2', '#1f3a5f'], e: 'none', ec: '#F2C230' }), week = Math.floor((now - 4 * D) / (7 * D));
  const L = (id, k, x) => { const d = { k, a: me, an: G.S.nation.name, ra: 'meridian', t: now - 3 * D, x: now + 2 * D, st: 'active', at: now - 3 * D, fl: {}, al: {}, sh: {}, gb: {}, ca: cap, ...x }; d.p = d.p || [d.a, d.b]; d.r = d.r || [d.ra, d.rb]; const o2 = d.a === me ? d.b : d.a; d.tr = { [me]: 40, [o2]: 62 }; d.g = { [me]: 1, [o2]: 1 }; d.sy = { [me]: now, [o2]: now }; d.fl[o2] = fl(id.length); d.al[o2] = { n: '', c: 4, b: 7, p: 2 }; const V = W.wgNorm(id, d); if (!V) throw new Error('bad ' + id); W.WG.docs.set(id, V); };
  W.WG.docs.clear(); W.WG.ready = true; W.WG.st = { n: { 'frostmarch|meridian': 11, 'ashen|meridian': 4, 'frostmarch|saffron': 6 }, cl: { 'coralreach|meridian': now + 9 * D }, w: week, fair: { rg: 'frostmarch', w: week }, help: { gina: { nm: 'Port Haverley', rg: 'emberisles', t: now - 5 * 36e5, n: 1 } }, op: o.open ? { meridian: now - D } : {} };
  if (o.links) {
    L(me + '_aaaaaa1', 'fly', { b: 'anna', bn: 'Skarholm', rb: 'frostmarch', cb: 5000, gb: { anna: { x: 'Lovely coast. Your seagulls stole my sandwich.', t: now - D } } }); L(me + '_aaaaaa2', 'deal', { b: 'bert', bn: 'Asherah', rb: 'ashen', ag: ['timber', 100], bg: ['iron', 80], cb: 4000 }); L(me + '_aaaaaa3', 'twin', { b: 'cleo', bn: 'Safrania', rb: 'saffron', cn: 'Karvethstad', dn: 'Port Amber', cb: 3000 });
    L('dora_aaaaaa4', 'cons', { a: 'dora', an: 'Coralia', ra: 'coralreach', b: me, bn: G.S.nation.name, rb: 'meridian', st: 'offered' }); L('erik_aaaaaa5', 'fly', { a: 'erik', an: 'Stormhavn', ra: 'stormwrack', b: me, bn: G.S.nation.name, rb: 'meridian', st: 'offered', ca: 4200, cb: cap });
    W.WG.docs.set('fay_aaaaaa6', W.wgNorm('fay_aaaaaa6', { k: 'fleet', a: 'fay', an: 'Mistrale', ra: 'mistral', p: ['fay', 'gus', me], r: ['mistral', 'greywater', 'meridian'], nm: 'Seven Seas Air', t: now - 4 * D, x: now + D, at: now - 2 * D, st: 'active', m: { fay: { nm: 'Mistrale', rg: 'mistral', ok: 1, c: 4000 }, gus: { nm: 'Greyhaven', rg: 'greywater', ok: 1, c: 4100 }, [me]: { nm: G.S.nation.name, rg: 'meridian', ok: 1, c: cap } }, fl: {}, al: {}, tr: {}, g: {}, sy: {}, gb: {} }));
  }
  W.WGP.nm.frostmarch = { L: [{ id: 'anna', name: 'Skarholm', pop: 9e6, t: now }, { id: 'nils', name: 'Vinterland', pop: 4e6, t: now }], at: now, busy: false, err: '' }; W.WGP.rec.nils = { n: { name: 'Vinterland', capital: 'Nordby', s: { tour: 55 }, inbox: [], cities: [{ c: 5100, nm: 'Nordby', b: [{ k: 'airport', d: now - D }] }, { c: 5200, nm: 'Isfjord', b: [] }], flag: fl(2) }, at: now, busy: false, err: '' };
  W.wgChanged(); G.render();
}, o);
const form = async (k, sel = {}) => { const on = await S(k => { const b = document.querySelector(`[data-wg="kind"][data-v="${k}"]`); if (!b) return null; if (b.getAttribute('aria-pressed') !== 'true') b.click(); return true; }, k); if (!on) return 'no button'; await sleep(200); for (const [f, v] of Object.entries(sel)) { await page.selectOption(`[data-wgf="${f}"]`, v); await sleep(250); } return txt('#wgp-form'); };

try {
  await page.goto(BASE); await page.fill('#d-name', 'Karveth'); await page.click('#found-btn'); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await edit(n => { delete n.onb; }); await go('map');
  const spots = await S(() => { const G = window.__game, M = G.MAP, T = G.territory(), out = []; for (let c = 3; c < M.N; c += 311) { if (M.T[c] !== 2 || T.owner[c] >= 0) continue; if (!G.MD.pickProblem(c, T)) out.push(c); if (out.length > 5) break; } return out; });
  for (const c of spots) { await S(c => { window.__game.S.mapPick = c; const b = document.createElement('button'); b.dataset.act = 'settle'; document.body.appendChild(b); b.click(); b.remove(); }, c); if (await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 3000)) break; }

  /* ── the way out ── */
  await go('gateway'); check('the page opens', await until(async () => /World Gateway/.test(await txt('.vh h1')) && !!(await page.$('.wgp-tabs')), 20000)); await put(); let r = await txt('.wgp-way'); check('without an Airport: what it takes, and nothing to start', /You need an Airport of tier II or better/.test(r) && !(await page.$('[data-wg="kind"]')), r);
  await port({ tr: 2, ln: 'eng' }); await sleep(300); r = await txt('.wgp-way'); check('tier II, nobody to fly through: it says so, and what a Gateway of one’s own takes', /No Gateway to fly through yet/.test(r) && /retool this Airport to an Intercontinental Airport first/.test(r), r);
  await put({ open: 1 }); await sleep(300); r = await txt('.wgp-way'); check('through the region’s own Gateway: one of each', /one link of each kind/.test(r) && /0 of 1/.test(await txt('.wgp-kinds')), r + (await txt('.wgp-kinds')));
  await port({ tr: 3, ln: 'hub', ug: 1 }); await put(); r = await txt('.wgp-way'); check('tier III after one upgrade: one more to go', /1 more upgrade of the Airport/.test(r), r); await port({ tr: 3, ln: 'hub', ug: 2 }); await sleep(300); r = await txt('.wgp-way'); check('after the second: it can be retooled, for 20 gold bars', /can become a World Gateway now/.test(r) && /20 gold bars/.test(r), r);
  const prob = await S(() => { const W = window.EDICTUM_PROBE.gateway(), n = window.__game.S.nation, c = n.cities[0], b = c.b.find(x => x.k === 'airport'), ct = { rec: { ...c, b: [b] } }, few = { rec: { ...c, b: [{ ...b, ug: 1 }] } }, two = { ...n, cities: [...n.cities, { c: 1, nm: 'Other', b: [{ k: 'airport', s: 1, d: 2, tr: 4, ln: 'hub' }] }] }; return [W.tierProblem(n, ct, 'airport', n.stock, Date.now()), W.tierProblem(n, few, 'airport', n.stock, Date.now()), W.tierProblem(two, ct, 'airport', n.stock, Date.now())].map(x => String(x || '')); }).catch(e => [String(e)]); check('the Cities page asks for the second upgrade, for gold, and allows one in a nation', !/first \d upgrades|five upgrades/i.test(prob[0]) && /20 gold more/i.test(prob[0]) && /first 2 upgrades/.test(prob[1]) && /A nation has one World Gateway, and yours is in Other/.test(prob[2]), prob);

  /* ── its links ── */
  await port({ tr: 4, ln: 'grand' }); await put({ links: 1 }); await sleep(400); r = await txt('.wgp-way'); check('its own Gateway: what it may start, and the World Fair', /Your Grand Gateway in /.test(r) && /up to 3 flights, 2 trades, 5 consulates/.test(r) && /The World Fair is in Frostmarch/.test(r), r); check('two offers to answer, counted on the tab', (await txt('#wgp-t-links')).includes('2') && (await S(() => document.querySelectorAll('.wgp-card.ask').length)) === 2);
  r = await S(() => [...document.querySelectorAll('.wgp-card')].map(e => e.textContent.replace(/\s+/g, ' ').trim())); const has = (a, re) => r.some(t => t.includes(a) && re.test(t)); check('no figure is missing', !r.some(t => /NaN|undefined|Infinity/.test(t)), r);
  check('a flight: goods, Tourism, oil and the air bridge', has('Skarholm', /Brings [\d.]+ goods a day and Tourism \+3\. It burns [\d.]+ oil a day\./) && has('Skarholm', /An air bridge halves its oil/), r); check('a trade: what really goes, and why it is less than agreed', has('Asherah', /You send [\d.]+ timber a day and get [\d.]+ iron a day/), r); check('a twin city, and a world airline with its members', has('Safrania', /\+3 mood in both/) && has('Seven Seas Air', /Brings 4 goods a day and Tourism \+2, with 3 members flying/), r);
  check('an offer over a closed lane can only be declined', has('Coralia', /The Council has closed the lane/) && (await S(() => { const c = [...document.querySelectorAll('.wgp-card.ask')].find(e => /Coralia/.test(e.textContent)); return !c.querySelector('[data-wg="yes"]') && !!c.querySelector('[data-wg="no"]'); })), r); check('who asks for help stands on the page', /Port Haverley/.test(await txt('#wgp-p')) && /1 of 3 aid flights have left/.test(await txt('#wgp-p'))); await shot('links');
  const e = await S(() => { const W = window.EDICTUM_PROBE.gateway(), F = W.wgOwnFx(), m = window.__game; return { goods: F.goods, tour: F.tour, oil: F.oil, out: F.out.timber, in: F.in.iron, mood: null }; }); check('the economy counts them', e.goods > 4 && e.tour === 3 + 2 + 2 && e.oil > 0 && e.out > 0 && Math.abs(e.in / e.out - 0.8) < 0.01, e);
  const parts = await S(() => { const W = window.EDICTUM_PROBE.gateway(), n = window.__game.S.nation; return ['goods', 'oil', 'iron', 'timber'].map(k => { const P = W.rbdParts(n, k); return [...(P && P.made || []), ...(P && P.used || [])].filter(x => /other regions/.test(x[0])).map(x => x[0]); }); }); check('and the stockpile’s breakdown names them', /Visitors from other regions/.test(parts[0]) && /Flights to other regions/.test(parts[1]) && /comes in/.test(parts[2]) && /goes out/.test(parts[3]), parts);

  /* ── the forms ── */
  r = await form('deal', { rg: 'frostmarch', to: 'nils' }); check('a trade’s form: both sides, the price, and why not here', /You send, a day/.test(r) && /They send, a day/.test(r) && /60 oil, 120 goods/.test(r) && /need the online game/.test(r), r); await shot('form'); await page.fill('[data-wgf="gn"]', '500'); await page.dispatchEvent('[data-wgf="gn"]', 'change'); await S(() => { window.__game.S.mode = 'world'; window.__game.render(); }); await sleep(250); r = await txt('#wgp-form'); check('two sides that are not worth the same are refused', /must be worth about the same/.test(r) && await S(() => document.querySelector('[data-wg="start"]').disabled), r.slice(-300)); await S(() => { window.__game.S.mode = 'local'; window.__game.render(); }); await sleep(200);
  r = await form('fly', { rg: 'frostmarch', to: 'nils' }); check('a flight’s form tells what it brings', /Vinterland\. Brings [\d.]+ goods a day and Tourism \+3/.test(r), r); r = await form('fleet'); check('a world airline’s form asks for a name and members', /Name of the airline/.test(r) && /Add to the airline/.test(r) && /300 goods/.test(r), r); await page.fill('[data-wgf="nm"]', 'Blue Star'); await page.selectOption('[data-wgf="rg"]', 'frostmarch'); await sleep(250); await page.selectOption('[data-wgf="to"]', 'nils'); await sleep(250); await page.click('[data-wg="addm"]'); await sleep(250); check('a member goes on the list, and the name stays', /Vinterland/.test(await txt('.wgp-mem')) && (await S(() => document.querySelector('[data-wgf="nm"]').value)) === 'Blue Star');
  await page.click('[data-wg="aid"]'); await sleep(250); r = await txt('#wgp-p'); check('help: what goes along, 500 at most', /Up to 500 units together/.test(r) && !!(await page.$('[data-wgf="a_food"]')), r.slice(0, 300));

  /* ── the other tabs ── */
  await page.click('#wgp-t-arrivals'); await sleep(250); r = await txt('#wgp-p'); check('arrivals: who lands from where, with which airline, and the guest book', /Skarholm\s*from Frostmarch/.test(r) && /Seven Seas Air/.test(r) && /seagulls stole my sandwich/.test(r), r); await shot('arrivals');
  await page.keyboard.press('ArrowRight'); await sleep(250); r = await txt('#wgp-p'); check('the arrow keys change tabs; regions: links, the bridge, the closed lane', /Air bridge: half the oil/.test(r) && /Closed by the Council until/.test(r) && /World Fair/.test(r), r.slice(0, 500)); check('regions that are not open are not in the table', !/Austral Ice/.test(r)); await shot('regions');
  await edit((n, now) => { n.psp = { frostmarch: now - 864e5, ashen: now }; n.gwx = { frostmarch: now }; }); await page.click('#wgp-t-passport'); await sleep(250); r = await txt('#wgp-p'); check('passport: two of 38', /2 of 38 regions/.test(r) && (await S(() => document.querySelectorAll('.wgp-stamps li:not(.no)').length)) === 2, r.slice(0, 200)); await shot('passport');

  /* ── elsewhere ── */
  await go('world'); r = await txt('.wgt'); check('the World page: the best connected regions', /Best connected regions/.test(r) && /Frostmarch/.test(r) && /17 links/.test(r), r); await go('museum'); await until(() => S(() => { const b = [...document.querySelectorAll('button,a')].find(b => b.textContent.trim() === 'World exports'); if (b) b.click(); return !!b; }), 8000); check('the Museum has the exports', await until(async () => /Ice-road lantern/.test(await S(() => document.body.textContent)), 8000)); await go('passport'); check('the nation’s passport tells of the stamps', await until(async () => /stamp/i.test(await S(() => document.querySelector('main,#app,body').textContent)), 5000)); await go('worldmap').catch(() => {});
  const notes = await S(() => window.__game.RGNX().notifItems(Date.now()).ev.filter(o => /^gw/.test(o.k)).map(o => o.txt)); check('the notices tell of the offers and the guest book', notes.some(t => /Stormhavn/.test(t)) && notes.some(t => /guest book/.test(t)), notes); const ach = await S(() => window.__game.UXP2().ACH.filter(a => /^gwy-/.test(a.id)).map(a => a.id)); check('eight achievements', ach.length === 8, ach);
  const req = await S(() => { const G = window.__game, L = (G.ISSUES || []).filter ? G.ISSUES : null; return L ? L.filter(i => /^gwy-/.test(i.id)).length : -1; }).catch(() => -1); check('thirty edicts, where the page shows them to a test', req === -1 || req === 30, req);

  /* ── a link that rests ── */
  await port({ tr: 3, ln: 'hub' }); await go('gateway'); await page.click('#wgp-t-links'); await sleep(300); r = await S(() => [...document.querySelectorAll('.wgp-card')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(t => /Skarholm/.test(t))[0]); check('without a way out a flight rests: why comes first, then what it would bring', /Rests: you have no Gateway to fly through now\.\s*Once it flies again: brings [\d.]+ goods a day/.test(r), r); await port({ tr: 4, ln: 'grand' }); await sleep(300);

  /* ── a phone, the dark, How to play ── */
  await go('gateway'); await page.click('#wgp-t-links'); await page.setViewportSize({ width: 390, height: 844 }); for (const k of ['links', 'arrivals', 'regions', 'passport']) { await page.click('#wgp-t-' + k); await sleep(300); check(`nothing wider than a phone: ${k}`, await S(() => document.documentElement.scrollWidth <= innerWidth + 1), await S(() => document.documentElement.scrollWidth)); } await page.click('#wgp-t-links'); await sleep(250); await shot('phone');
  await page.emulateMedia({ colorScheme: 'dark' }); await S(() => { document.documentElement.dataset.theme = 'dark'; window.__game.render(); }); await page.setViewportSize({ width: 1280, height: 900 }); await sleep(500); await shot('dark');
  const help = await S(async () => { const P = window.EDICTUM_PROBE; await P.lazy().lzLoad('help'); location.hash = '#help/gateway'; await new Promise(f => setTimeout(f, 900)); return document.querySelector('main, #app, body').textContent; }); check('How to play explains it', /World Gateway/.test(help) && /air bridge/i.test(help) && /World Fair/.test(help));
  check('no page errors', errors.length === 0, errors);
} catch (e) { console.log('FAIL', e && e.stack || e); failed++; await shot('failed').catch(() => {}); } finally { await browser.close(); server.close(); }
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
