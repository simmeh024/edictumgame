// The edicts that give an Airport more gates (1 January 2027, docs/gate-edicts.md), driven in a browser: each of the ten on
// the desk names an Airport of the nation's own and says under two of its answers how many gates it will have; a vote adds
// them; the result page, the Air routes page, the Cities page and a reload show them; and a nation whose Airports are full
// is not asked again.
//   python3 build.py
//   node test/gate-edicts-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { vote } from './vote.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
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
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' }), page = await ctx.newPage(), errors = [];
page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; window.EDICTUM_GUIDE_OFF = true; window.EDICTUM_NO_CRISIS = true; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 9000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }
const S = (f, a) => page.evaluate(f, a);
const edit = (fn, a) => page.evaluate(([src, a]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), a, G); G.commit(n); G.render(); }, [fn.toString(), a]);
const go = async v => { await S(v => { location.hash = '#' + v; }, v); await until(() => S(v => window.__game.S.view === v, v)); await sleep(400); };
const txt = sel => S(s => [...document.querySelectorAll(s)].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '), sel);
const shot = n => page.screenshot({ path: path.join(OUT, 'gate-edicts-' + n + '.png'), fullPage: true });
const gates = () => S(() => window.__game.S.nation.cities.map(c => { const b = (c.b || []).find(b => b.k === 'airport'); return b ? [c.nm, b.tr || 1, b.gx || 0] : null; }).filter(Boolean));
const open = async id => { await S(() => { window.__game.S.result = null; }); await edit((n, now, id) => { n.inbox = [{ id, at: now - 6e5 }]; n.issueClock = now - 6e4; }, id); await go('edicts'); await S(id => { const b = document.querySelector(`.issue-card[data-id="${id}"]`); if (b) b.click(); }, id); return until(() => page.$('.paper.edict .ed-ttl h1')); };

try {
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.fill('#d-name', 'Karveth'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.EDC);
  await edit(n => { delete n.onb; }); await go('map');
  await S(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => S(() => (window.__game.S.nation.cities || []).length > 0));
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  const ids = await S(() => window.EDICTUM_PROBE.EDC().ISSUES.filter(i => /^gat-/.test(i.id)).map(i => i.id)), may = () => S(() => window.EDICTUM_PROBE.EDC().ISSUES.filter(i => /^gat-/.test(i.id) && i.req(window.__game.S.nation)).length);
  check('ten edicts', ids.length === 10, ids); check('none for a nation without an Airport', await may() === 0);

  /* three cities, two with an Airport: one of tier I, one a Passenger Terminal */
  const hexes = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), n = window.__game.S.nation, i = T.list.findIndex(x => x.n === n), M = window.__game.MAP, own = []; for (let c = 0; c < M.N; c++) if (T.owner[c] === i && c !== n.cities[0].c && M.T[c] >= 2) own.push(c); return [own[0], own[own.length - 1]]; });
  await edit((n, now, hexes) => { const P = o => Object.assign({ k: 'airport', s: now - 9 * 864e5, d: now - 8 * 864e5, a: 1 }, o); n.dec = 300; n.pop = 48; n.popAt = now; n.founded = now - 40 * 864e5; n.stock = { food: 4000, timber: 4000, iron: 4000, oil: 4000, goods: 4000 }; n.stockAt = now; n._stockSet = true;
    n.cities.push({ id: 'cv0', c: hexes[0], nm: 'Velden', t: now - 9 * 864e5, b: [P({})] }, { id: 'cv1', c: hexes[1], nm: 'Tarsk', t: now - 9 * 864e5, b: [P({ tr: 2, ln: 'passenger' })] }); }, hexes);
  check('all ten once it has one', await may() === 10, await gates());
  await until(() => S(() => window.EDICTUM_PROBE.EDC().ISSUES.filter(i => /^gat-/.test(i.id)).every(i => i.q.includes('{APT}'))), 20000);

  /* each edict on the desk */
  const seen = new Set(), bad = []; let pic = 0;
  for (const id of ids) {
    await open(id); const e = await S(() => ({ q: document.querySelector('.paper.edict').textContent.replace(/\s+/g, ' '), o: [...document.querySelectorAll('.paper.edict .opts > li')].map(l => [l.querySelector('.opt-b>p').textContent, (l.querySelector('.opt-jve') || {}).textContent || '']), w: document.documentElement.scrollWidth <= innerWidth }));
    const want = await S(id => window.EDICTUM_PROBE.EDC().ISSUE_BY_ID[id].o.map(o => o.e.gate || 0), id), city = /Tarsk/.test(e.q) ? 'Tarsk' : 'Velden', t = city === 'Tarsk' ? 2 : 1; seen.add(city);
    const lines = want.map((g, i) => g ? e.o[i][1].replace(/^⇄/, '').startsWith(`${g === 1 ? 'One more gate' : 'Two more gates'} at the Airport in ${city} (${t} → ${t + g})`) : !/gate/.test(e.o[i][1]));
    if (/[{}]|undefined|NaN/.test(e.q) || e.o.length !== 3 || lines.includes(false) || !e.w || /Tarsk/.test(e.q) && /Velden/.test(e.q)) bad.push([id, city, lines, e.o.map(o => o[1])]); if (pic++ < 2) await shot('desk-' + pic);
  }
  check('each of the ten names one Airport, and two answers say how many gates it will have', !bad.length, bad); check('not always the same Airport', seen.size === 2, [...seen]);

  /* a vote for two gates at the Airport of tier I */
  const mine = await S(() => { const A = window.EDICTUM_PROBE.EDC(); return A.ISSUES.filter(i => /^gat-/.test(i.id)).map(i => [i.id, i.o.findIndex(o => o.e.gate === 2)]); });
  let done = null; for (const [id, o] of mine) { await open(id); if (/Velden/.test(await txt('.paper.edict'))) { done = [id, o]; await vote(page, id, o); break; } }
  await until(() => page.$('.paper.result')); let r = await txt('.paper.result');
  check('the result page tells of the gates, and its headline of the same city', /Two more gates at the Airport in Velden\. It has 3 now, so 3 routes can start there\./.test(r) && !/Tarsk|[{}]/.test(r), r); await shot('result');
  check('they are on the building', JSON.stringify(await gates()) === JSON.stringify([['Velden', 1, 2], ['Tarsk', 2, 0]]), await gates());
  const fx = await S(id => window.__game.S.nation.answered.find(a => a.id === id).fx, done[0]); check('and the record keeps the headline with its city', !/[{}]/.test(fx), fx);

  /* where the gates are shown */
  await go('airroutes'); await until(() => page.$('#arp-t-ports')); await page.click('#arp-t-ports'); await sleep(400); r = await txt('.arp-ports'); check('the Air routes page: three gates to start from', /Velden.*?3 of 3 gates free/.test(r) && /Tarsk.*?2 of 2 gates free/.test(r), r.slice(0, 700)); await shot('airports');
  check('and as many on the map', await S(() => { const A = window.EDICTUM_PROBE.air(), P = A.airPorts(A.territory()).of.get(A.airMine ? A.airMine() : 0) || [...A.airPorts(A.territory()).at.values()].filter(p => !p.npc); return [...P].map(p => p.gates).sort().join(); }) === '2,3');
  await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.EDC); check('a reload keeps them', JSON.stringify(await gates()) === JSON.stringify([['Velden', 1, 2], ['Tarsk', 2, 0]]), await gates());
  const how = await S(async () => { await window.EDICTUM_PROBE.lazy().lzLoad('help'); location.hash = '#help/airroutes'; await new Promise(f => setTimeout(f, 900)); return document.querySelector('main, #app, body').textContent; }); check('How to play says so', /Some edicts give one of your Airports a gate or two more, up to 4 beside those of its tier/.test(how));

  /* room for one more, then none */
  await edit(n => { for (const c of n.cities) for (const b of c.b || []) if (b.k === 'airport') b.gx = c.nm === 'Velden' ? 4 : 3; }); let one = 0; for (const [id, o] of mine.slice(0, 3)) { await open(id); const t = await txt('.paper.edict .opt-jve'); if (/One more gate at the Airport in Tarsk \(5 → 6\)/.test(t) && !/Velden|Two more/.test(t)) one++; if (id === mine[2][0]) { await vote(page, id, o); await until(() => page.$('.paper.result')); } }
  check('the full one is passed over, and where there is room for one an answer says one', one === 3, one); check('four more is the most', JSON.stringify(await gates()) === JSON.stringify([['Velden', 1, 4], ['Tarsk', 2, 4]]), await gates());
  check('with every Airport full, none of them comes', await may() === 0);

  /* a phone */
  await edit(n => { for (const c of n.cities) for (const b of c.b || []) if (b.k === 'airport') delete b.gx; }); await page.setViewportSize({ width: 390, height: 844 }); await open(ids[7]); check('an open edict is no wider than a phone', !(await page.$('.paper.result')) && /gates? at the Airport in/.test(await txt('.paper.edict .opt-jve')) && await S(() => document.documentElement.scrollWidth <= innerWidth)); await shot('phone');
  check('no page errors', errors.length === 0, errors);
} catch (e) { console.log('FAIL', e && e.stack || e); failed++; await shot('failed').catch(() => {}); } finally { await browser.close(); server.close(); }
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
