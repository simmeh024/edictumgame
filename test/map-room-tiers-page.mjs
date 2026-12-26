// The Map Room's tiers II and III (14 December 2026), driven in a browser: a gold Map Room offers the Royal Chart House
// and its two lines; the Cartographers' Office's +1/+2/+3 on every roll; the Survey Bureau's survey (paid, ready, +2,
// used up by the expedition); the Atlas Office's price with 2 gold and its blocks' 1, 1, 1, 2, 2; the tier II line kept
// at tier III; the Expedition Office's standing orders (planned while the team is out, setting out when its report is
// heard, dated from its return); Terra Incognita's places shown kind by kind, a find there with its gold and curio; and
// the Help page.
//   python3 build.py
//   node test/map-room-tiers-page.mjs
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), page = await ctx.newPage(), errors = [];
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
const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
const drw = () => S(() => ((document.querySelector('#cx-drw') || {}).textContent || '').replace(/\s+/g, ' ').trim());
const openCity = async () => { await go('cities'); const id = await S(() => window.__game.S.nation.cities[0].id); await act('cx-sel', { id }); await act('cx-tab', { k: 'b' }); await sleep(400); };
const room = () => S(() => JSON.parse(JSON.stringify(window.__game.S.nation.cities[0].b.find(b => b.k === 'maproom') || null)));
const gold = () => S(() => Math.round(window.__game.MR().rareNow(window.__game.S.nation, 'gold', Date.now()) * 100) / 100);
const setRoom = b => edit(new Function('n', 'now', `const B=${JSON.stringify(b)},c=n.cities[0];c.b=c.b.filter(x=>x.k!=='maproom').concat(Object.assign({k:'maproom',s:now-9*864e5,d:now-8*864e5,a:1},B));`));
/* the plan for site si: its modifiers by name */
const plan = si => S(si => { const P = window.__game.MR().expPlan(window.__game.S.nation, si); return { why: P.why || '', mod: P.mod, parts: P.parts.map(p => p[0] + ' ' + p[1]) }; }, si);
/* the nearest undiscovered ordinary sites within reach (no foreign land, no lost place) */
const near = () => S(() => { const G = window.__game, P = G.MR(), n = G.S.nation, R = P.discoveries(), out = [];
  for (let si = 0; si < P.SITES.length; si++) { if (P.SITES[si].lost || R.has(si)) continue; const p = P.expPlan(n, si); if (!p.why && !p.owner) out.push([si, p.d]); }
  return out.sort((a, b) => a[1] - b[1]).map(x => x[0]); });

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Chartmark');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  await sleep(400);
  await edit((n, now, G) => { const c = n.cities[0], d = 864e5;
    c.b = [{ k: 'maproom', s: now - 9 * d, d: now - 8 * d, a: 1, ug: 5 }, { k: 'warehouse', s: now - 9 * d, d: now - 8 * d, a: 1, wl: 2 }];
    /* depots at gold at the outfitters (+15 hexes), so two sites are within reach wherever the sea put the capital */
    n.xu = Object.assign({}, n.xu, { depots: 5 });
    n.stock = { food: 2700, timber: 2700, iron: 2700, oil: 2700, goods: 2700 }; n.stockAt = now; n._stockSet = true; G.MR().rareAdd(n, 'gold', 30); });

  /* tier II: the offer and its two lines */
  await openCity();
  await page.click('.cx-ta.tier-choose[data-k="maproom"]'); await sleep(400);
  let r = await drw();
  const Q2 = await S(() => { const G = window.__game, P = G.MR(); return JSON.parse(JSON.stringify(P.tierQuote(G.S.nation, null, 'maproom', 2))); });
  check('a gold Map Room offers the Royal Chart House, without gold', /Choose a retool below/.test(r) && /Royal Chart House · [^·]*goods · [\d.]+ h/.test(r) && !/ gold /.test(r.split('Choose a retool')[0]) && !Q2.gold, { r: r.slice(0, 300), Q2 });
  const lines = await page.$$eval('#cx-drw .tier-pick [data-act="tier-go"]', bs => bs.map(b => b.textContent.trim()));
  check('two lines: the Cartographers’ Office and the Survey Bureau', lines.join(' | ') === 'Retool as a Cartographers’ Office | Retool as a Survey Bureau', lines);
  await page.locator('#cx-drw').screenshot({ path: path.join(OUT, 'map-room-tier2-pick.png') });
  await page.click('#cx-drw [data-act="tier-go"][data-ln="carto"]'); await sleep(400);
  let b = await room();
  check('the retool is under way, to the Cartographers’ Office', b && b.tu && b.tu.l === 2 && b.tu.ln === 'carto' && !b.tu.g, b);

  /* the Cartographers' Office: +1 at grey II, +2 at blue II, +3 at gold II, on every site */
  const sites = await near();
  /* any other ordinary site, the nearest first, in reach or not (a survey asks only that the maps show it; a team can be
     out anywhere): the capital may be an island with one site in reach */
  const far = await S(r0 => { const G = window.__game, P = G.MR(), n = G.S.nation, R = P.discoveries(), out = [];
    for (let si = 0; si < P.SITES.length; si++) { if (P.SITES[si].lost || R.has(si) || si === r0) continue; const p = P.expPlan(n, si); if (!p.owner) out.push([p.d, si]); }
    return out.sort((a, b) => a[0] - b[0]).map(x => x[1]); }, sites[0]);
  check('a site within reach to plan for, and another', sites.length >= 1 && far.length >= 1, { sites, far: far.length });
  const bonus = [];
  for (const ug of [0, 1, 3, 5]) { await setRoom({ tr: 2, ln: 'carto', ug }); const p = await plan(sites[0]); bonus.push((p.parts.find(x => /charted routes/.test(x)) || '').replace(/\D+/g, '') || '0'); }
  check('charted routes: 0, then +1, +2, +3', bonus.join() === '0,1,2,3', bonus);

  /* the Survey Bureau: a survey paid, ready after 15 minutes, +2, used up by the expedition */
  await setRoom({ tr: 2, ln: 'survey', ug: 1 });
  await go('explore'); await sleep(300);
  const btn = await page.$(`[data-act="mr-survey"][data-s="${sites[0]}"]`);
  check('a rumour offers a survey', !!btn);
  const g0 = await S(() => Math.floor(window.__game.MR().stockNow(window.__game.S.nation, Date.now()).goods));
  if (btn) await btn.click(); else await act('mr-survey', { s: String(sites[0]) });
  await sleep(300);
  let sv = await S(() => JSON.parse(JSON.stringify(window.__game.S.nation.xsv || [])));
  const g1 = await S(() => Math.floor(window.__game.MR().stockNow(window.__game.S.nation, Date.now()).goods));
  check('the survey is out: 10 goods paid, ready in 15 minutes', sv.length === 1 && sv[0].s === sites[0] && Math.abs(sv[0].d - Date.now() - 15 * 60000) < 60000 && g0 - g1 === 10, { sv, g0, g1 });
  let p = await plan(sites[0]);
  check('not yet ready: no bonus', !p.parts.some(x => /a survey/.test(x)), p.parts);
  const why2 = await S(s => window.__game.MR().mrSurveyOk(window.__game.S.nation, s, Date.now()), far[0]);
  check('one survey stands at grey II', /all standing \(1\)/.test(why2), why2);
  await edit(n => { n.xsv[0].d = Date.now() - 1000; });
  p = await plan(sites[0]);
  check('ready: the next expedition there rolls +2', p.parts.includes('a survey (Survey Bureau) 2'), p.parts);
  await page.screenshot({ path: path.join(OUT, 'map-room-survey.png') });
  await act('exp-send', { s: String(sites[0]) }); await sleep(400);
  sv = await S(() => window.__game.S.nation.xsv || null);
  const ex = await S(() => JSON.parse(JSON.stringify(window.__game.S.nation.exp)));
  check('sent: the survey is used up, and the roll carries it', !sv && ex && ex.s === sites[0] && ex.m === p.mod, { sv, ex, mod: p.mod });

  /* tier III: the Atlas Office's price, with 2 gold; the tier II line kept in full */
  await edit(n => { n.exp = null; });
  await setRoom({ tr: 2, ln: 'survey', ug: 5 });
  await openCity();
  await page.click('.cx-ta.tier-choose[data-k="maproom"]'); await sleep(400);
  r = await drw();
  const Q3 = await S(() => { const G = window.__game, P = G.MR(); return JSON.parse(JSON.stringify(P.tierQuote(G.S.nation, null, 'maproom', 3))); });
  check('a gold II Chart House offers the Imperial Atlas Office for 2 gold', /Imperial Atlas Office ·/.test(r) && / 2 gold /.test(r) && Q3.gold === 2, { r: r.slice(0, 400), Q3 });
  const l3 = await page.$$eval('#cx-drw .tier-pick [data-act="tier-go"]', bs => bs.map(b => b.textContent.trim()));
  check('two lines: the Expedition Office and the Bureau of Terra Incognita', l3.join(' | ') === 'Retool as an Expedition Office | Retool as a Bureau of Terra Incognita', l3);
  const pick3 = await S(() => document.querySelector('#cx-drw .tier-pick').textContent.replace(/\s+/g, ' '));
  check('the blocks’ gold: 1, 1, 1, 2, 2', /gold bars on the price too \(1, 1, 1, 2, 2\)/.test(pick3), pick3.slice(0, 400));
  await page.locator('#cx-drw').screenshot({ path: path.join(OUT, 'map-room-tier3-pick.png') });
  const ga = await gold();
  /* 2,500 food since 22 December 2026, and the Chart House took 500: fill the stores again */
  await edit((n, now) => { n.stock = { food: 2700, timber: 2700, iron: 2700, oil: 2700, goods: 2700 }; n.stockAt = now; n._stockSet = true; }); await sleep(300);
  await page.click('#cx-drw [data-act="tier-go"][data-ln="orders"]'); await sleep(400);
  b = await room(); const gb = await gold();
  check('the retool to the Expedition Office: 2 gold paid', b.tu && b.tu.l === 3 && b.tu.ln === 'orders' && b.tu.g === 2 && Math.round(ga - gb) === 2, { b, ga, gb });
  await edit((n, now) => { const x = n.cities[0].b.find(b => b.k === 'maproom'); x.tu.d = now - 1000; x.tu.s = now - 2 * 3600e3; });
  const kept = await S(() => { const P = window.__game.MR(), n = window.__game.S.nation; return { t2: P.mrT2(n, 'survey'), sv: P.mrSvMax(n), t3: P.mrT3(n, 'orders'), R: (r => r && { t: r.t, ln: r.ln, l2: r.l2 })(P.mrRoom(n)) }; });
  check('at tier III the Survey Bureau is kept in full (five surveys)', kept.t2 === 5 && kept.sv === 5 && kept.t3 === 0 && kept.R.l2 === 'survey', kept);

  /* the Expedition Office: plan while the team is out; the trip sets out when the report is heard, from the return */
  await setRoom({ tr: 3, ln: 'orders', l2: 'carto', ug: 2 });
  /* the team out, to the other site; the one in reach planned */
  const sB = sites[0];
  await edit(new Function('n', 'now', `n.exp={s:${far[0]},t0:now,t1:now+3600e3,r:10,m:0,dc:11,f:'',c:{food:1,oil:1}};`));
  check('two trips a team at green III', await S(() => window.__game.MR().mrOrderMax(window.__game.S.nation)) === 2);
  await go('explore'); await sleep(300);
  const pb = await page.$(`[data-act="mr-order"][data-s="${sB}"]`);
  check('with the team out, a rumour offers Plan next', !!pb);
  if (pb) await pb.click(); else await act('mr-order', { s: String(sB) });
  await sleep(300);
  const card = await S(() => (document.querySelector('.xp-exp') || {}).textContent.replace(/\s+/g, ' '));
  check('the expedition’s card lists the standing orders', /Standing orders · 1 of 2/.test(card), card.slice(0, 500));
  await page.locator('.xp-exp').screenshot({ path: path.join(OUT, 'map-room-orders.png') });
  const back = Date.now() - 3 * 3600e3;
  /* the team got home three hours ago, and the trip was planned while it was out */
  await edit((n, now) => { n.exp.t0 = now - 5 * 3600e3; n.exp.t1 = now - 3 * 3600e3; n.xso[0].at = now - 4 * 3600e3; });
  await act('exp-report', { t: '1' }); await sleep(1500);
  const after = await S(() => { const n = window.__game.S.nation; return { exp: n.exp && JSON.parse(JSON.stringify(n.exp)), xso: n.xso || null, notes: (window.__game.S.expShow || {}).notes || [] }; });
  check('the report heard: the planned trip set out, dated from the team’s return', after.exp && after.exp.s === sB && Math.abs(after.exp.t0 - back) < 120000 && !after.xso && after.notes.some(t => /^Standing orders: the expedition set out again at once/.test(t)), after);
  await page.locator('.xp-exp').screenshot({ path: path.join(OUT, 'map-room-orders-report.png') });
  await act('xp-close'); await sleep(200);

  /* Terra Incognita: shown kind by kind; a find there brings its curio and gold */
  await edit(n => { n.exp = null; });
  const ti = async ug => { await setRoom({ tr: 3, ln: 'terra', l2: 'carto', ug }); return S(() => { const P = window.__game.MR(), n = window.__game.S.nation, all = [], seen = [];
    P.SITES.forEach((s, si) => { if (P.SITE_KINDS[s.k] && P.SITE_KINDS[s.k].ti) { all.push(s.k); if (P.xpSeen(si, n)) seen.push(si); } });
    return { all, seen, ch: P.mrTiChance(n) }; }); };
  const t0 = await ti(0), t5 = await ti(5);
  check('Terra Incognita on this map: up to twelve places of six kinds', t0.all.length >= 6 && t0.all.length <= 12 && new Set(t0.all).size >= 4, t0.all);
  check('the retool shows the first kind, gold III all of them; the gold chance 20% to 60%', t0.seen.length > 0 && t0.seen.length < t5.seen.length && t5.seen.length === t5.all.length && t0.ch === 0.2 && t5.ch === 0.6, { t0: t0.seen.length, t5: t5.seen.length, ch: [t0.ch, t5.ch] });
  const unseen = await S(() => { const P = window.__game.MR(), n = window.__game.clone(window.__game.S.nation); n.cities[0].b = n.cities[0].b.filter(b => b.k !== 'maproom'); let k = 0; P.SITES.forEach((s, si) => { if (P.SITE_KINDS[s.k].ti && P.xpSeen(si, n)) k++; }); return k; });
  check('no other nation sees them', unseen === 0, unseen);
  const tsi = t5.seen[0], gg0 = await gold();
  await edit(new Function('n', 'now', `n.exp={s:${tsi},t0:now-7200e3,t1:now-1000,r:20,m:0,dc:20,f:'',c:{food:1,oil:1}};`));
  await act('exp-report', { t: '1' }); await sleep(1500);
  const got = await S(() => { const n = window.__game.S.nation; return { xcu: n.xcu || [], notes: (window.__game.S.expShow || {}).notes || [] }; }), gg1 = await gold();
  const tk = await S(si => window.__game.MR().SITES[si].k, tsi);
  check('a remarkable find there: its curio and two gold bars', got.xcu.includes(tk) && Math.round(gg1 - gg0) === 2 && got.notes.some(t => /two gold bars/.test(t)), { got, gg0, gg1, tk });
  await page.locator('.xp-exp').screenshot({ path: path.join(OUT, 'map-room-terra-find.png') });
  await act('xp-close'); await sleep(200);

  /* the Help page */
  const help = await S(async () => { await window.EDICTUM_PROBE.lazy().lzLoad('help'); const P = window.__game.HB3 ? window.__game.HB3() : null; const H = P && P.HELP_EXT ? P.HELP_EXT.find(x => x.k === 'maproom') : null; return { body: H ? H.body(window.__game.S.nation) : '', tier: P ? P.tierHelp() : '' }; });
  check('Help: the Map Room’s tiers', /Royal Chart House/.test(help.body) && /Imperial Atlas Office/.test(help.body) && /Terra Incognita/.test(help.body) && /Imperial Atlas Office, for .*2 gold bars/.test(help.tier), help.tier.slice(-600));
  check('no page errors', errors.length === 0, errors);
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
