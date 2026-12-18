// The World Ranking, in the browser (3 December 2026): the game's count for a region (wrlBake, as
// jobs/stats/world-rank.mjs runs it, with the page's clock set to the count), the Census's square button above the
// regional ranking, and the ranking's own page: 50 nations a page, the player's nation highlighted, "See my rank",
// the last and next update; and the Regions tab (18 December 2026): the best connected regions, the player's own
// highlighted, the small ones apart, its address and its keys. Light, dark and a phone.
//   python3 build.py
//   node test/world-rank-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators); the ranking's documents are handed to
// the page as the job writes them (jobs/stats/world-rank-core.mjs). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { monday, rankAll, rankDocs, rankHash, rankNets } from '../jobs/stats/world-rank-core.mjs';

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
async function until(f, ms = 10000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a founded, settled nation in the game's local mode */
async function start(theme, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (opts.clock) await ctx.clock.install({ time: opts.clock });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  if (opts.bare) { await page.waitForFunction(() => window.__game && window.__game.HMB); return { ctx, page, errors }; }
  await page.fill('#d-name', opts.name || 'Ledgermere');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
  const act = (a, data = {}) => page.evaluate(([a, data]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, data); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
  await go('map');
  await act('map-suggest'); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
  await page.evaluate(() => { for (const b of document.querySelectorAll('[role="dialog"] button')) if (/^(Later|I have saved it)$/i.test(b.textContent.trim())) b.click(); });
  return { ctx, page, errors, go, act };
}

/* ── 1. the count for a region: wrlBake, with the clock set as the job sets it ── */
let record;
{
  const A = await start('light', { width: 1280, height: 860 });
  record = await A.page.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation)));
  await A.ctx.close();
}
{
  const at = monday(Date.now()) + 7 * 864e5;            // a Monday to come, so every record is older than the clock
  const B = await start('light', { width: 1100, height: 800 }, { clock: at, bare: true });
  const clock = await B.page.evaluate(() => Date.now());
  check('the page’s clock starts at the count and runs on', clock >= at && clock < at + 120000, { clock, at });
  await sleep(1200);
  check('time runs on in the page while it counts', await B.page.evaluate(() => Date.now()) > clock);
  const reg = await B.page.evaluate(() => window.__game.HMB().REG.id);
  /* four player nations from one record: one strong, one as founded, one hidden by a moderator, one in another region */
  const mk = (name, bump, extra = {}) => { const r = JSON.parse(JSON.stringify(record)); r.name = name; r.reg = reg; for (const k of Object.keys(r.s || {})) r.s[k] = Math.min(100, (r.s[k] || 0) + bump);
    /* a nation that has decided no edict yet is held at Potentia 1 (potentiaLevel): these have decided one */
    r.answered = (r.answered || []).concat({ id: 'test-edict', o: 0, t: Date.now() - 3600e3 }); return Object.assign(r, extra); };
  const raws = { u1: mk('Lowmark', 0), u2: mk('Highmark', 30), u3: mk('Hiddenmark', 40), u4: mk('Elsewhere', 40, { reg: reg === 'meridian' ? 'frostmarch' : 'meridian' }) };
  const out = await B.page.evaluate(raws => window.__game.HMB().wrlBake(raws, ['u3']), raws);
  const by = Object.fromEntries(out.rows.map(x => [x.id, x]));
  check('the region’s player nations are counted, and only they', out.reg === reg && out.rows.map(x => x.id).sort().join() === 'u1,u2', out.rows.map(x => x.id));
  check('the hidden nation and the other region’s are left out', !by.u3 && !by.u4);
  check('no computer nation is in the rows', out.rows.every(x => /^u\d$/.test(x.id)));
  check('Potentia is a whole number, higher for the stronger nation', Number.isInteger(by.u1?.p) && by.u2?.p > by.u1?.p, out.rows.map(x => [x.nm, x.p]));
  const census = await B.page.evaluate(() => { const G = window.__game, all = G.IB().allNations(); return all.filter(x => !x.npc).map(x => [x.id, x.n.name]); });
  check('the page holds the counted nations as its region', census.map(x => x[0]).sort().join() === 'u1,u2', census);
  check('a flag comes with each row', out.rows.every(x => x.f && typeof x.f === 'object' && typeof x.f.p === 'string'));
  check('the count is dated by the page’s clock', out.at >= at && out.at < at + 600000);
  check('the browser’s mark of an id is the job’s', await B.page.evaluate(id => window.EDICTUM_PROBE.wrl.wrlHash(id), 'u-abc-123') === rankHash('u-abc-123'));
  /* the region's network, as the job asks for it on the same page */
  const net = await B.page.evaluate(() => { const J = window.__game.JV(), T = window.__game.territory(); return { n: J.wrlNetBake({}), players: T.list.filter(x => !x.npc && !x.hid).length }; });
  check('the region’s network is counted on the same page: no ventures, so nobody on one', net.n.on === 0 && net.n.open === 0 && net.n.of === net.players && net.players === 2, net);
  check('no page errors while counting', B.errors.length === 0, B.errors);
  await B.ctx.close();
}

/* ── 2. the Census's button and the ranking's page ── */
/* 120 nations: the player's is 63rd (page 2), with ties around it; one of them in the player's own region */
const ME = 'player-uid-1', at = monday(Date.now()), regs = ['meridian', 'frostmarch', 'saffron', 'coralreach'];
const flagOf = i => ({ p: ['tri-v', 'tri-h', 'cross', 'bi-h'][i % 4], c: ['#0F6E67', '#FFFFFF', '#C8102E'], e: i % 3 ? 'star' : 'none', ec: '#F2C230' });
const rows = [];
for (let i = 0; i < 120; i++) rows.push({ id: i === 62 ? ME : 'n' + i, nm: i === 62 ? 'Ledgermere' : 'Nation ' + String(i + 1).padStart(3, '0'), p: 2000 - i * 12 - (i >= 60 && i <= 64 ? 0 : 0), f: i === 5 ? null : flagOf(i), reg: regs[i % 4] });
rows[61].p = rows[62].p = rows[63].p = 1250;                                // a tie of three
rows[64].p = 1240;
const byReg = regs.map(r => ({ reg: r, rows: rows.filter(x => x.reg === r) }));
const nets = rankNets([{ reg: 'coralreach', on: 17, of: 21, open: 20 }, { reg: 'saffron', on: 12, of: 19, open: 13 }, { reg: 'meridian', on: 6, of: 12, open: 9 }, { reg: 'frostmarch', on: 8, of: 18, open: 7 }, { reg: 'mistral', on: 2, of: 3, open: 1 }]);
const docs = rankDocs(rankAll(byReg), { at, made: at + 3600e3, regs: 4, pit: true, nets });
const mine = docs.meta.h.indexOf(rankHash(ME));
check('the job ranks the player 62nd-equal, the first of three tied, on page 2', mine >= 61 && mine <= 63 && docs.pages[1].rows.find(x => x.nm === 'Ledgermere')?.r === 62, { mine, r: docs.pages[1].rows.find(x => x.nm === 'Ledgermere') });

async function feed(page) {
  await page.evaluate(([meta, pages, me]) => {
    const G = window.__game, W = window.EDICTUM_PROBE.wrl;
    G.S.uid = me;
    W.WRL.meta = W.wrlMetaNorm(meta); W.WRL.metaAt = Date.now(); W.WRL.pages = {};
    for (const p of pages) W.WRL.pages[p.k] = { rows: p.rows.map(x => ({ r: x.r, nm: x.nm, rg: x.rg, p: x.p, f: x.f ? JSON.parse(x.f) : null })) };
    W.WRL.pg = 1;
  }, [docs.meta, docs.pages, ME]);
}
const shots = [];
for (const [theme, vp, tag] of [['light', { width: 1366, height: 900 }, 'desk'], ['dark', { width: 1366, height: 900 }, 'desk-dark'], ['light', { width: 390, height: 844 }, 'phone']]) {
  const P = await start(theme, vp, { name: 'Ledgermere' });
  const { page } = P;
  await feed(page);
  await P.go('census');
  await page.evaluate(() => window.__game.render());
  const tile = await until(() => page.evaluate(() => { const t = document.getElementById('wrl-tile'); return t && /#62\b/.test(t.textContent) ? t.textContent.replace(/\s+/g, ' ').trim() : ''; }));
  check(`${tag}: the Census has the World Ranking button, with the player's rank`, /World Ranking/.test(tile) && /#62 of 120/.test(tile), tile);
  const order = await page.evaluate(() => { const t = document.getElementById('wrl-tile'), b = document.getElementById('board'); return !!t && !!b && t.parentElement === b.parentElement && !!(t.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); });
  check(`${tag}: the button sits above the regional ranking`, order);
  const tb = await page.evaluate(() => { const r = document.getElementById('wrl-tile').getBoundingClientRect(), b = document.getElementById('board').getBoundingClientRect(); return { tw: Math.round(r.width), bw: Math.round(b.width), gap: Math.round(b.top - r.bottom) }; });
  check(`${tag}: the button is as wide as the ranking below it`, tb.tw === tb.bw && tb.gap >= 8 && tb.gap <= 24, tb);
  await page.locator('#wrl-tile').scrollIntoViewIfNeeded();
  await sleep(700);
  await page.screenshot({ path: path.join(OUT, `world-rank-census-${tag}.png`) }); shots.push(`world-rank-census-${tag}.png`);
  await page.click('#wrl-tile');
  await until(() => page.evaluate(() => window.__game.S.view === 'ranking'));
  check(`${tag}: the button opens the World Ranking at #ranking`, await page.evaluate(() => location.hash === '#ranking' && !!document.querySelector('.wrl-list')));
  const head = await page.evaluate(() => ({ h1: document.querySelector('.vh h1')?.textContent, rows: document.querySelectorAll('.wrl-row').length, first: document.querySelector('.wrl-row .wrl-r')?.textContent, pages: [...document.querySelectorAll('.wrl-pager')[0].querySelectorAll('.wrl-pg')].map(b => b.textContent.trim()), when: document.querySelector('.wrl-when')?.textContent.replace(/\s+/g, ' ') }));
  check(`${tag}: page 1 shows 50 nations from #1`, head.h1 === 'World Ranking' && head.rows === 50 && head.first === '#1', head);
  check(`${tag}: the pager offers three pages`, JSON.stringify(head.pages) === JSON.stringify(['‹ Previous', '1', '2', '3', 'Next ›']), head.pages);
  check(`${tag}: the last update and the next are shown, both Mondays at 00:00 UTC`, /Last update\s*Monday \d+ \w+ \d{4}, 00:00 UTC/.test(head.when) && /Next update\s*Monday \d+ \w+ \d{4}, 00:00 UTC\s*in (a moment|\d+ (minute|minutes|hour|hours|day|days))/.test(head.when) && /Nations ranked\s*120/.test(head.when), head.when);
  const nextOk = await page.evaluate(at => { const t = document.querySelectorAll('.wrl-when dd')[1].textContent; const d = new Date(at + 7 * 864e5); return t.includes(String(d.getUTCDate())) && t.includes(d.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })); }, at);
  check(`${tag}: the next update is a week after the last`, nextOk);
  const say = await page.evaluate(() => document.getElementById('wrl-mine-t')?.textContent);
  check(`${tag}: the player is told their rank`, /Ledgermere, is #62 of 120 with Potentia 1,250/.test(say || ''), say);
  check(`${tag}: no row is highlighted on page 1`, await page.evaluate(() => !document.querySelector('.wrl-row.me')));
  await sleep(700);
  await page.screenshot({ path: path.join(OUT, `world-rank-page-${tag}.png`), fullPage: false }); shots.push(`world-rank-page-${tag}.png`);
  await page.click('[data-act="wrl-me"]');
  const me = await until(() => page.evaluate(() => { const r = document.querySelector('.wrl-row.me'); if (!r) return null; const b = r.getBoundingClientRect(); return { pg: window.EDICTUM_PROBE.wrl.WRL.pg, text: r.textContent.replace(/\s+/g, ' '), focus: document.activeElement === r, seen: b.top >= 0 && b.bottom <= innerHeight, cur: document.querySelector('.wrl-pg[aria-current="page"]')?.textContent }; }), 5000);
  await sleep(700);
  const seen = await page.evaluate(() => { const r = document.querySelector('.wrl-row.me'), b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; });
  check(`${tag}: See my rank opens page 2 with the player's row highlighted, in view and focused`, me && me.pg === 2 && me.cur === '2' && /#62/.test(me.text) && /Ledgermere/.test(me.text) && /You/.test(me.text) && me.focus && seen, me);
  check(`${tag}: the tied nations share the rank`, await page.evaluate(() => [...document.querySelectorAll('.wrl-row .wrl-r')].map(x => x.textContent).filter(t => t === '#62').length === 3));
  const cells = await page.evaluate(() => { const r = document.querySelector('.wrl-row.me'); const c = s => r.querySelector(s); const box = e => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right), Math.round(b.top)]; }; return { n: box(c('.wrl-n')), g: box(c('.wrl-g')), p: box(c('.wrl-p')), row: box(r) }; });
  check(`${tag}: the row's cells stay inside it`, cells.p[1] <= cells.row[1] && cells.n[0] >= cells.row[0], cells);
  await page.screenshot({ path: path.join(OUT, `world-rank-mine-${tag}.png`) }); shots.push(`world-rank-mine-${tag}.png`);
  await page.click('.wrl-pager [data-act="wrl-page"][data-v="3"]');
  const p3 = await until(() => page.evaluate(() => window.EDICTUM_PROBE.wrl.WRL.pg === 3 && { rows: document.querySelectorAll('.wrl-row').length, first: document.querySelector('.wrl-row .wrl-r')?.textContent, next: document.querySelector('.wrl-pager [aria-label="Next page"]').disabled, range: document.querySelector('.wrl-range')?.textContent }));
  check(`${tag}: page 3 holds the last 20, and Next is off`, p3 && p3.rows === 20 && p3.next && /Nations 101–120 of 120/.test(p3.range), p3);
  check(`${tag}: a row without a flag shows an empty frame`, await page.evaluate(() => { const W = window.EDICTUM_PROBE.wrl.WRL; W.pg = 1; window.__game.render(); return document.querySelectorAll('.wrl-noflag').length === 1 && document.querySelectorAll('.wrl-row .mflag svg').length === 49; }));
  const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  check(`${tag}: nothing runs off the side of the page`, !over);
  /* the Regions tab */
  await page.click('#wrl-tab-regions');
  const R = await until(() => page.evaluate(() => { const c = s => [...document.querySelectorAll(s)].map(x => x.textContent.replace(/\s+/g, ' ').trim()); return document.querySelector('.wrg-row') && { hash: location.hash, focus: document.activeElement?.id, sel: document.getElementById('wrl-tab-regions').getAttribute('aria-selected'), h: c('.wrg-h'), rk: c('.wrg-row .wrl-r'), nm: c('.wrg-row .wrl-n'), p: c('.wrg-row .wrl-p'), of: c('.wrg-row .wrg-of'), me: document.querySelector('.wrg-row.me')?.dataset.r, say: document.getElementById('wrg-mine-t')?.textContent, when: document.querySelector('.wrl-when').textContent.replace(/\s+/g, ' '), pager: !!document.querySelector('.wrl-pager') }; }));
  check(`${tag}: the Regions tab ranks the regions by how connected they are`, R && R.hash === '#ranking/regions' && R.sel === 'true' && R.focus === 'wrl-tab-regions' && JSON.stringify(R.rk) === JSON.stringify(['#1', '#2', '#3', '#4', '·']) && /^Coral Reach/.test(R.nm[0]) && JSON.stringify(R.p) === JSON.stringify(['80%', '63%', '50%', '44%', '66%']) && /^17 of 21/.test(R.of[0]) && !R.pager, R);
  check(`${tag}: a region of three nations stands apart, unranked`, R && JSON.stringify(R.h) === JSON.stringify(['Best connected regions', 'Not ranked yet']) && /Regions ranked\s*4\s*and 1 more too small to rank/.test(R.when), R);
  check(`${tag}: the player’s region is highlighted and told in words`, R && R.me === '3' && /Your region, the Meridian Reach, is #3 of 4: 6 of its 12 player nations lie on one network\./.test(R.say || ''), R);
  const rc = await page.evaluate(() => [...document.querySelectorAll('.wrg-row')].map(r => { const b = r.getBoundingClientRect(); return [...r.children].every(c => { const x = c.getBoundingClientRect(); return !x.width || x.right <= b.right + 1 && x.left >= b.left - 1; }); }));
  check(`${tag}: every cell stays inside its row, and nothing runs off the side`, rc.length === 5 && rc.every(Boolean) && !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), rc);
  await sleep(500);
  await page.screenshot({ path: path.join(OUT, `world-rank-regions-${tag}.png`), fullPage: true }); shots.push(`world-rank-regions-${tag}.png`);
  await page.keyboard.press('ArrowLeft');
  check(`${tag}: the arrow keys change tabs, and the page stays the World Ranking`, await until(() => page.evaluate(() => window.__game.S.view === 'ranking' && location.hash === '#ranking' && document.activeElement?.id === 'wrl-tab-nations' && !!document.querySelector('.wrl-pager') && !document.querySelector('.wrg-row'))));
  await page.evaluate(() => { location.hash = '#ranking/regions'; });
  check(`${tag}: the address #ranking/regions opens the tab`, await until(() => page.evaluate(() => window.__game.S.view === 'ranking' && !!document.querySelector('.wrg-row'))));
  await P.go('census'); await page.click('#wrl-tile');
  check(`${tag}: the Census’s button opens the nations again`, await until(() => page.evaluate(() => window.__game.S.view === 'ranking' && location.hash === '#ranking' && !!document.querySelector('.wrl-pager'))));
  await page.evaluate(() => { window.EDICTUM_PROBE.wrl.WRL.meta.nets = null; document.getElementById('wrl-tab-regions').click(); });
  check(`${tag}: a count without the regions says when they come`, await until(() => page.evaluate(() => /The regions are not in this count/.test(document.querySelector('.empty')?.textContent || '') && /Monday \d+ \w+ \d{4}/.test(document.querySelector('.empty').textContent))));
  check(`${tag}: no page errors`, P.errors.length === 0, P.errors);
  await P.ctx.close();
}

/* ── 3. a player not in the count, and an overdue count ── */
{
  const P = await start('light', { width: 1280, height: 860 }, { name: 'Latecomer' });
  const { page } = P;
  await feed(page);
  await page.evaluate(at => { const W = window.EDICTUM_PROBE.wrl, G = window.__game; G.S.uid = 'someone-else'; const m = W.WRL.meta; m.at = at - 7 * 864e5; G.S.nation.founded = at - 3600e3; W.WRL.metaAt = Date.now(); }, at);
  await P.go('ranking');
  await page.evaluate(() => window.__game.render());
  const t = await until(() => page.evaluate(() => { const s = document.getElementById('wrl-mine-t')?.textContent || ''; return /founded after/.test(s) && { s, btn: document.querySelector('[data-act="wrl-me"]').disabled, next: document.querySelectorAll('.wrl-when dd')[1].textContent }; }));
  check('a nation founded after the count is told when it joins, and See my rank is off', t && t.btn && /joins the ranking on Monday/.test(t.s), t);
  check('a count that is due shows as being counted', t && /Being counted now/.test(t.next), t);
  await P.ctx.close();
}

console.log('screenshots: ' + shots.map(s => path.join(OUT, s)).join(', '));
await browser.close(); server.close();
if (failed) { console.log(`${failed} check(s) failed`); process.exit(1); }
console.log('all checks passed');
