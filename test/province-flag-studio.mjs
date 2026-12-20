import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* A division's flag (province, state, county) in the Flag Studio, and its Shop emblems kept at every load (19 Dec 2026).
   In the game's local mode, without the emulators. */
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = path.join(process.env.TEST_OUT || path.join(ROOT, 'test', 'out'), 'province-flag-studio');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, acceptDownloads: true });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const F5 = (expr, arg) => page.evaluate(new Function('a', `const F=window.EDICTUM_PROBE.FG5,g=window.__game;return (${expr});`), arg);
/* a PNG's width and height, from its header */
const pngWH = b => b.slice(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;

await page.goto(BASE);
await page.fill('#d-name', 'Provincia');
await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 });
/* settled, as test/map-look.mjs does, so there is a capital for the flags on the map */
const act = a => page.evaluate(a => { const b = document.createElement('button'); b.dataset.act = a; document.body.appendChild(b); b.click(); b.remove(); }, a);
await page.evaluate(() => { location.hash = '#map'; }); await until(() => page.evaluate(() => window.__game.S.view === 'map')); await sleep(400);
await act('map-suggest'); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find(x => /^Later$/.test(x.textContent.trim())); if (b) b.click(); });
await page.evaluate(() => { const b = [...document.querySelectorAll('#map-panel button')].find(x => /^Cancel$/.test(x.textContent.trim())); if (b) b.click(); });


const G = (fn, arg) => page.evaluate(fn, arg);
const toasts = () => page.evaluate(() => [...document.querySelectorAll('.toast,[role="status"].toast,#toasts *')].map(e => e.textContent).join(' | '));
/* the Bestiary Pack owned, as the Shop's record says after a purchase */
await G(() => { const Sh = window.__game.SHOP.SHOP; Sh.doc = Object.assign({}, Sh.doc || {}, { owns: { beastpack: true } }); });
await G(() => window.__game.SL.prvSwitch(true));
check('the nation is divided', await until(() => G(() => (window.__game.S.nation.prov?.l || []).length >= 1)));

/* ── 1: a division's flag keeps its Shop emblems when the record is read again (VIT: Svoboda's dragons, provinces) ── */
const LOAD = await G(() => {
  const g = window.__game, S = g.S, L = (e, x) => ({ k: 'emblem', e, x, y: 50, w: 30, h: 40, r: 0, c: '#F2C230' }), es = f => (f && f.layers || []).map(l => l.e).join();
  const n = g.clone(S.nation), q = n.prov.l[0];
  q.f = Object.assign({ k: 'f' }, g.clone(n.flag), { e: 'e-dragon', layers: [L('e-dragon', 30), L('e-dragon', 70), L('e-horse', 50)] }); g.commit(n);
  const rec = g.clone(S.nation), held = (rec.cz && rec.cz.u || []).includes('e-dragon');
  const back = g.normalize(g.clone(rec)).prov.l[0].f;
  const not = g.clone(rec); not.cz.u = not.cz.u.filter(x => x !== 'e-dragon'); const lost = g.normalize(not).prov.l[0].f;
  return { saved: es(S.nation.prov.l[0].f), held, back: es(back), backE: back.e, lost: es(lost), lostE: lost.e };
});
check('a division’s Dragon layers and Dragon emblem are saved by an owner of the pack', LOAD.saved === 'e-dragon,e-dragon,e-horse' && LOAD.held, JSON.stringify(LOAD));
check('and come back when the record is read again', LOAD.back === 'e-dragon,e-dragon,e-horse' && LOAD.backE === 'e-dragon', JSON.stringify(LOAD));
check('a record that does not hold the Dragon still loses it', LOAD.lost === 'e-horse' && LOAD.lostE === 'none', JSON.stringify(LOAD));
/* the record notes what the divisions use even when the nation's own flag uses nothing earned */
const USES = await G(() => { const g = window.__game, n = g.clone(g.S.nation); delete n.cz; g.commit(n); return { u: (g.S.nation.cz && g.S.nation.cz.u || []).includes('e-dragon'), uses: window.EDICTUM_PROBE.PFS.prvFlagUses(g.S.nation) }; });
check('a save records the Dragon a division flies, with nothing else asking it to', USES.u && USES.uses.includes('e-dragon'), JSON.stringify(USES));

/* ── 2: the divisions page sends a flag to the Flag Studio ── */
await page.evaluate(() => { location.hash = '#provinces'; }); await until(() => G(() => window.__game.S.view === 'provinces'));
const pid = await G(() => window.__game.S.nation.prov.l[0].id), pname = await G(() => window.__game.S.nation.prov.l[0].nm);
await page.click(`[data-act="prv-sel"][data-id="${pid}"]`);
await page.evaluate(id => { const d = document.getElementById('prv-fd-' + id); if (d) d.open = true; }, pid);
check('the division’s flag shows with a way into the Studio, and no designer of its own', await until(async () => !!(await page.$(`#prv-fs-${pid}`)) && !(await page.$('#prv-side [data-fgl-canvas]')) && !(await page.$('#prv-side .fgd'))), await page.evaluate(() => document.getElementById('prv-side')?.innerText.slice(-400)));
await page.$eval(`#prv-fd-${pid}`, e => e.scrollIntoView({ block: 'center' })); await sleep(200);
await page.screenshot({ path: path.join(OUT, '1-division-page.png') });
await page.click(`#prv-fs-${pid}`);
check('the Studio opens on the division’s flag', await until(async () => /the flag of/.test(await page.$eval('#fg-st .cst-h', e => e.textContent).catch(() => '')) && (await page.$eval('#fg-st .cst-h', e => e.textContent)).includes(pname)), await page.$eval('#fg-st .cst-h', e => e.textContent).catch(() => ''));
const TABS = await page.$$eval('#fg-st [data-fst="tab"][role="tab"]', a => a.map(x => x.dataset.v));
check('with the banner’s tabs: no upload, meaning, variants, versions or share', TABS.join() === 'style,stripes,colour,charges,words', TABS.join());
check('the bar says whose flag, the division picked', await page.$eval('#fs-whose', s => s.value) === String(pid));
check('the Dragon emblem layers are there to edit', await G(() => (window.EDICTUM_PROBE.PFS.state().draft.layers || []).filter(l => l.e === 'e-dragon').length === 2));
await page.screenshot({ path: path.join(OUT, '2-studio-division.png') });

/* a change, saved into the division and not the nation's flag */
const natFlag = await G(() => JSON.stringify(window.__game.S.nation.flag));
const newP = await page.$eval('#fg-st [data-fst="set"][data-f="p"]:not(.on)', b => b.dataset.v);
await page.click(`#fg-st [data-fst="set"][data-f="p"][data-v="${newP}"]`);
check('a change marks the draft changed', await until(() => G(() => window.EDICTUM_PROBE.PFS.state().dirty)));
/* switching whose flag is refused while there are changes */
await page.selectOption('#fs-whose', '');
/* (the toast saying so queues behind the earlier ones: what is checked is that nothing moved) */
check('switching to the nation’s flag waits for Save or Discard', await until(async () => await page.$eval('#fs-whose', s => s.value) === String(pid)
  && await G(id => { const st = window.EDICTUM_PROBE.PFS.state(); return st.pv?.id === id && st.dirty; }, pid)), await toasts());
await page.click('#fg-st #c-flag-save');
const SAVED = await until(() => G(a => { const [id0, P] = a.split('|'), id = +id0, q = window.__game.S.nation.prov.l.find(x => x.id === id); return q && q.f && q.f.p === P ? q.f : null; }, [pid, newP].join('|')).catch(() => null));
check('Save writes the division’s flag, Dragons kept', !!SAVED && SAVED.layers.filter(l => l.e === 'e-dragon').length === 2 && SAVED.e === 'e-dragon', JSON.stringify(SAVED).slice(0, 300));
check('and leaves the nation’s flag as it was', await G(() => JSON.stringify(window.__game.S.nation.flag)) === natFlag);
check('the saved division flag survives a reload of the record', await G(a => { const id = a[0], g = window.__game, q = g.normalize(g.clone(g.S.nation)).prov.l.find(x => x.id === id); return q.f.p === a[1] && q.f.layers.filter(l => l.e === 'e-dragon').length === 2; }, [pid, newP]));
check('nothing is left to save', !(await G(() => window.EDICTUM_PROBE.PFS.state().dirty)));

/* back to the nation's own flag in the same Studio */
await page.selectOption('#fs-whose', '');
check('the Studio goes back to the nation’s flag', await until(async () => !(await page.$('#fg-st .fs-alh')) && await G(() => !window.EDICTUM_PROBE.PFS.state().pv)));
check('with every tab again', (await page.$$eval('#fg-st [data-fst="tab"][role="tab"]', a => a.length)) > 5);
check('its draft is the nation’s flag', await G(() => { const g = window.__game; return JSON.stringify(g.S.czFlag.p) === JSON.stringify(g.S.nation.flag.p); }));
/* and to a division again, then closed */
await page.selectOption('#fs-whose', String(pid));
check('and to the division again', await until(() => G(id => window.EDICTUM_PROBE.PFS.state().pv?.id === id, pid)));
await page.click('#fs-close');
check('closing puts the nation’s draft back', await until(() => G(() => !window.EDICTUM_PROBE.PFS.state().pv && !window.EDICTUM_PROBE.PFS.state().on && JSON.stringify(window.__game.S.czFlag?.p ?? window.__game.S.nation.flag.p) === JSON.stringify(window.__game.S.nation.flag.p))));
check('the divisions page shows the new flag', await until(async () => (await page.$eval(`#prv-fd-${pid} .prv-fs-pv`, e => e.innerHTML).catch(() => '')).length > 50));
await page.screenshot({ path: path.join(OUT, '3-division-saved.png') });

/* a division flying arms: the Studio starts from a flag and Save makes it fly that flag */
await G(id => { const g = window.__game, n = g.clone(g.S.nation), q = n.prov.l.find(x => x.id === id); q.f = { k: 'a', s: 'heater', d: 'plain', t: ['azure', 'or'], c: '', ct: 'or' }; g.commit(n); }, pid);
await G(id => window.EDICTUM_PROBE.PFS.prvFsOpen(id), pid);
check('a division flying arms opens on a flag, and says Save makes it fly it', await until(async () => /instead of its arms/.test(await page.$eval('#fg-st .fs-alnote', e => e.textContent).catch(() => ''))));
await page.click('#fg-st #c-flag-save');
check('Save turns its arms into that flag', await until(() => G(id => window.__game.S.nation.prov.l.find(x => x.id === id).f.k === 'f', pid)));
await page.click('#fs-close');

/* the Studio's own pages of the nation's flag: Customise opens it on the nation */
await page.evaluate(() => { location.hash = '#customise'; }); await sleep(400);
await G(() => { const b = document.querySelector('[data-fst="open"]'); if (b) b.click(); });
check('opened from Customise it designs the nation’s flag, and offers the divisions', await until(async () => !(await page.$('#fg-st .fs-alh')) && (await page.$$eval('#fs-whose option', o => o.length)) >= 2));
await page.click('#fs-close');

/* on a phone the choice fits the bar */
await page.setViewportSize({ width: 390, height: 844 });
await G(id => window.EDICTUM_PROBE.PFS.prvFsOpen(id), pid);
check('on a phone the Studio opens on the division with the choice in sight', await until(async () => { const b = await page.$('#fs-whose'); if (!b) return false; const r = await b.boundingBox(); return r && r.x >= 0 && r.x + r.width <= 391; }));
await page.screenshot({ path: path.join(OUT, '4-phone.png') });
await page.click('#fs-close');

check('no page errors', !errors.length, errors.join(' | '));
await browser.close(); server.close();
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('all passed');
