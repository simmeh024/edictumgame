// The nation the guide's pictures are of (tools/help-shots.mjs): Karveth, grown, with a few cities, a laboratory, some
// research and air routes. Made in the game's local mode from the built site, so no real player is ever in a picture.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PUB = path.join(ROOT, 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function serve() {
  const server = http.createServer((q, r) => {
    let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(res => server.listen(0, '127.0.0.1', res));
  const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
  return { server, browser: await pw.chromium.launch(), base: `http://127.0.0.1:${server.address().port}/` };
}

export async function scene({ browser, base }, { dark = false, viewport = { width: 1060, height: 900 }, scale = 1.5 } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  /* the same chances every time, so the light and the dark picture show the same nation */
  await page.addInitScript(() => { let s = 20270101; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; };
    document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast,.toasts,#gloss-tip{display:none!important}*{caret-color:transparent!important}'; document.head.appendChild(st); }); });
  const S = (f, a) => page.evaluate(f, a);
  const edit = (fn, arg) => page.evaluate(([src, arg]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), window.EDICTUM_PROBE, arg); G.commit(n); G.render(); }, [fn.toString(), arg]);
  const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
  const go = async h => { await S(h => { const s = window.__game.S; s.openIssue = null; s.result = null; location.hash = '#' + h; }, h); await sleep(450); };
  await page.goto(base); await page.fill('#d-name', 'Karveth'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('map'); await act('map-suggest'); await act('settle');
  await page.waitForFunction(() => (window.__game.S.nation.cities || []).length > 0, null, { timeout: 8000 });
  const rec = await page.$('[data-ed="recovery-saved"]'); if (rec) await rec.click().catch(() => {});
  /* five cities more, apart from each other on the nation's own land */
  const hexes = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), n = window.__game.S.nation, i = T.list.findIndex(x => x.n === n), M = window.__game.MAP, own = []; for (let c = 0; c < M.N; c++) if (T.owner[c] === i && c !== n.cities[0].c && M.T[c] >= 2) own.push(c);
    const got = [n.cities[0].c], d = (a, b) => Math.hypot(M.cx[a] - M.cx[b], M.cy[a] - M.cy[b]); while (got.length < 6 && own.length) { let b = -1, bd = -1; for (const c of own) { const m = Math.min(...got.map(g => d(g, c))); if (m > bd) { bd = m; b = c; } } got.push(b); } return got.slice(1); });
  await edit((n, now, P, hexes) => {
    const d = 864e5, B = (k, ug, x) => Object.assign({ k, s: now - 12 * d, d: now - 9 * d, a: 1 }, ug ? { ug } : {}, x || {});
    n.pop = 64; n.popAt = now; n.founded = now - 70 * d; n.stock = { food: 2400, timber: 1850, iron: 1320, oil: 760, goods: 1980 }; n.stockAt = now; n._stockSet = true;
    const L = [[B('market', 5), B('university', 4), B('hospital', 3), B('warehouse', 0, { wl: 2 }), B('library', 2), B('theatre', 1)], [B('farm', 5), B('sawmill', 3), B('warehouse', 0, { wl: 1 })], [B('mine', 4), B('factory', 5, {}), B('warehouse')], [B('harbour', 3), B('market', 2)], [B('housing', 2), B('hospital', 1)], [B('oilwell', 2), B('barracks', 3)]];
    const nm = ['', 'Velden', 'Marrow Bay', 'Tarsk', 'Linden Hill', 'Port Asel'];
    n.cities[0].b = L[0].concat({ k: 'airport', s: now - 9 * d, d: now - 8 * d, a: 1, tr: 3, ln: 'grand' });
    hexes.forEach((c, i) => n.cities.push({ id: 'hs' + i, c, nm: nm[i + 1], t: now - (40 - i * 5) * d, b: L[i + 1] }));
    /* research: the laboratory at work, the first tiers done */
    const R = P.rs || null; let k = '', k2;
    try { const RS = R.RS, b = R.rsBits(''); for (let t = 0; t < 6; t++) { const upto = [5, 7, 3, 4, 2, 3][t]; for (const r of RS) if (r.k === t && (r.t < upto || r.t === upto && r.s > 2)) R.rsPut(b, r.i); } k = R.rsEnc(b); k2 = R.rsEnc(b, 1); } catch (e) { console.warn('scene research', e.message, R && Object.keys(R).join()); }
    n.nrp = { v: 1, a: now - 50 * d, o: 0, c: n.cities[0].c, rg: n.reg, nm: 'Karveth Research Laboratory', dn: 'Dr. Ada Penhallow-Strand', st: 5, i: now - 40 * d, ra: now, re: 900, rs: 620, l: 1, xs: 0, k, k2, q: [], ap: [], gr: 'f' };
  }, hexes);
  /* edicts decided, and the routes its Airport has gates for */
  await edit((n, now) => { n.ws = Object.assign({}, n.ws, { e: 46 }); });
  await go('airroutes'); await page.waitForFunction(() => window.EDICTUM_PROBE.air().mod(), null, { timeout: 15000 });
  await S(() => { const u = window.EDICTUM_PROBE.air(), m = u.mod(), G = window.__game, now = Date.now(); let k = 0, T = u.territory();
    for (const o of m.others(T, now)) { if (k > 2) break; T = u.territory(); const W = m.from(T, o.B); if (!W || !W.in || m.whyNot(T, 'pax', W, o.B, null, now)) continue; const n = G.clone(G.S.nation); n.air = (n.air || []).concat([{ id: 'hs' + k, t: now - 2 * 864e5, reg: n.reg, k: 'pax', a: W.A.c, b: o.B.c, to: o.x.id }]); G.commit(n); k++; } G.render(); });
  await sleep(600);
  return { ctx, page, S, edit, act, go, errors };
}
