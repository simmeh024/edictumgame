/* Flag Studio uploads (6 December 2026), in the browser: the Upload tab takes a picture, makes it smaller without
   losing quality, puts it on the flag as a layer, and every place a flag becomes an image draws it; the portal's
   Flag uploads page counts the new ones and marks them seen or removes them. The game runs in its local mode: the
   server is a stand-in (FUP.send) and this test serves /fu/<id> itself. The server's side: test/flag-upload-ops.test.mjs.
     npm run test:flag-upload                                                     docs/flag-uploads.md */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fuHeaders } from '../functions/flagup-rules.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });

/* public/ as Hosting would serve it, and /fu/<id> as the paddle function would: the pictures the stand-in took */
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const STORE = new Map(), served = [];
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), fu = /^\/fu\/([A-Za-z0-9]{20})$/.exec(p);
  if (fu) { served.push(fu[1]); const s = STORE.get(fu[1]); if (!s) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': s.type, 'cache-control': fuHeaders('png', 1, fu[1])['Cache-Control'] }).end(s.buf); return; }
  let f = path.join(PUB, p);
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
await page.exposeFunction('fuStore', (id, d) => { const m = /^data:(image\/(?:png|webp|jpeg));base64,(.+)$/.exec(d); if (m) STORE.set(id, { type: m[1], buf: Buffer.from(m[2], 'base64') }); return !!m; });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

await page.goto(BASE);
await page.fill('#d-name', 'Pictoria');
await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 });
await page.evaluate(() => { location.hash = '#customise'; });
await until(() => page.evaluate(() => window.__game.S.view === 'customise'));
await page.evaluate(() => { const x = document.createElement('button'); x.dataset.fst = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
check('the Flag Studio opens', await until(() => page.evaluate(() => { const e = document.getElementById('fg-st'); return e && !e.hidden && !!e.querySelector('.fs-flag svg'); })));

/* the stand-in for the server: it keeps what it was sent, and this test serves it */
await page.evaluate(() => {
  const FU = window.EDICTUM_PROBE.FU; let k = 0; window.__sent = []; window.__refuse = null;
  FU.FUP.send = async pic => {
    if (window.__refuse) throw Object.assign(new Error(window.__refuse.message), { code: window.__refuse.code });
    const id = 'Up' + String(++k).padStart(18, '0'); window.__sent.push({ id, ...pic }); await window.fuStore(id, pic.d); return { id, k: pic.kind, w: pic.w, h: pic.h };
  };
});

/* ── 1: the Upload tab ── */
check('ten tabs, Upload among them', await page.locator('#fg-st .cst-tab').count() === 10 && await page.locator('#fg-st [data-fst="tab"][data-v="up"]').count() === 1);
await page.click('#fg-st [data-fst="tab"][data-v="up"]');
check('a place to choose or drop a picture, filling the flag unless asked otherwise', await page.locator('#fg-st .fu-drop #fs-up-file').count() === 1 && await page.getAttribute('#fs-up-cover', 'aria-pressed') === 'true');
check('the tab says how pictures are kept and that moderators look at them', /without losing quality/.test(await page.textContent('#fg-st')) && /moderators look at every upload/.test(await page.textContent('#fg-st')));

/* a picture drawn in the page: a band of many colours over two plain halves, every pixel opaque */
const made = async (W, H, photo) => Buffer.from(await page.evaluate(([W, H, photo]) => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  if (photo) { const gr = g.createRadialGradient(W * .3, H * .4, 10, W / 2, H / 2, W * .7); gr.addColorStop(0, '#F4D58D'); gr.addColorStop(.5, '#2E6F95'); gr.addColorStop(1, '#122C34'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const im = g.getImageData(0, 0, W, H), d = im.data; let s = 7; for (let i = 0; i < d.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = (s % 13) - 6; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(im, 0, 0); }
  else { g.fillStyle = '#E0218A'; g.fillRect(0, 0, W / 2, H); g.fillStyle = '#21E0C8'; g.fillRect(W / 2, 0, W / 2, H);
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#FF0000'); gr.addColorStop(.5, '#00FF00'); gr.addColorStop(1, '#0000FF'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .4); }
  return cv.toDataURL('image/png').split(',')[1];
}, [W, H, photo]), 'base64');
const crest = await made(900, 600, false);
await page.setInputFiles('#fs-up-file', { name: 'crest.png', mimeType: 'image/png', buffer: crest });
const layer = i => page.evaluate(i => JSON.parse(JSON.stringify((window.__game.S.czFlag.layers || []).filter(l => l.k === 'img')[i] || null)), i);
check('the picture is uploaded and becomes a layer over the whole flag', await until(async () => { const l = await layer(0); return l && /^Up\d{18}$/.test(l.u) && l.sl === 1 && l.w === 100 && l.h === 100 && l.x === 50 && l.y === 50; }), JSON.stringify(await layer(0)));
const up1 = await page.evaluate(() => window.EDICTUM_PROBE.FU.FUP.last);
check('a picture that fits is kept pixel for pixel, at its own size', up1 && up1.lossless === true && up1.w === 900 && up1.h === 600 && up1.size <= 740 * 1024, JSON.stringify(up1));
check('the sent picture gives back exactly the pixels chosen', await page.evaluate(async b64 => {
  const px = async src => { const el = new Image(); el.src = src; await el.decode(); const im = await createImageBitmap(el), cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; };
  const a = await px('data:image/png;base64,' + b64), b = await px(window.__sent[0].d);
  if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true;
}, crest.toString('base64')));
check('the tab says what was kept', /kept pixel for pixel/.test(await page.textContent('#fg-st [role="status"]').catch(() => '')));
const id1 = (await layer(0)).u;
check('the Studio draws it from /fu/<id>', await page.evaluate(id => !!document.querySelector(`#fg-st .fs-flag svg image[href="/fu/${id}"]`), id1));
check('and the picture loads from there', await until(() => page.evaluate(() => { const i = document.querySelector('#fg-st .fu-pic img'); return i && i.complete && i.naturalWidth === 900; })));
check('the layer list names it a Picture', /Picture/.test(await page.textContent('#fg-st .cst-lays, #fg-st .cst-lay').catch(() => '')) || await page.evaluate(() => [...document.querySelectorAll('#fg-st .cst-lay')].some(e => /Picture/.test(e.textContent))));

/* ── 2: a big photograph, as an emblem ── */
await page.click('#fs-up-emb');
const photo = await made(3200, 2000, true);
await page.setInputFiles('#fs-up-file', { name: 'photo.png', mimeType: 'image/png', buffer: photo });
check('a second picture goes on as an emblem, whole, in the middle', await until(async () => { const l = await layer(1); return l && !('sl' in l) && l.x === 50 && l.y === 50 && Math.abs(l.h - 48) < .2 && Math.abs(l.w - 51.2) < .2; }), JSON.stringify(await layer(1)));
const up2 = await page.evaluate(() => window.EDICTUM_PROBE.FU.FUP.last);
check('a big photograph is made smaller: 2048 pixels wide at most, within the limit, from a larger file', up2 && up2.w === 2048 && up2.h === 1280 && up2.size <= 740 * 1024 && up2.size < photo.length && (up2.lossless || up2.q >= .9), JSON.stringify(up2));
check('nothing of the file goes but its pixels: the kind sent is PNG, WebP or JPEG', await page.evaluate(() => window.__sent.every(s => /^data:image\/(png|webp|jpeg);base64,/.test(s.d))));

/* ── 3: where a flag becomes an image, the pictures go in first ── */
const drawn = await page.evaluate(async () => {
  const G = window.__game, FU = window.EDICTUM_PROBE.FU, svg = FU.flagSVG(G.S.czFlag, '');
  const ready = await FU.fuReady(svg), img = await FU.fsSvgImg(svg, 300, 200), cv = document.createElement('canvas'); cv.width = 300; cv.height = 200;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0); const at = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3);
  return { pending: FU.fuPending(ready), inline: (ready.match(/href="data:image\//g) || []).length, left: at(30, 175), right: at(270, 175) };
});
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 12);
check('a flag made into an image carries its pictures inside it', !drawn.pending && drawn.inline === 2, JSON.stringify(drawn));
check('and draws them: the covering picture shows at both edges', near(drawn.left, [0xE0, 0x21, 0x8A]) && near(drawn.right, [0x21, 0xE0, 0xC8]), JSON.stringify(drawn));
const dl = page.waitForEvent('download', { timeout: 15000 }).catch(() => null);
await page.evaluate(() => window.EDICTUM_PROBE.FU.fsExport('png'));
const file = await dl;
check('the PNG export works with pictures on the flag', !!file && /\.png$/.test(file.suggestedFilename()));
if (file) await file.saveAs(path.join(OUT, 'flag-upload-export.png'));

/* ── 4: refused ── */
await page.setInputFiles('#fs-up-file', { name: 'x.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') });
check('an SVG is refused in the browser', await until(() => page.evaluate(() => /Choose a picture/.test(document.querySelector('#fg-st .err')?.textContent || ''))));
await page.evaluate(() => { window.__refuse = { code: 'fu_removed', message: 'A moderator removed this picture before. Choose another one.' }; });
await page.setInputFiles('#fs-up-file', { name: 'again.png', mimeType: 'image/png', buffer: await made(300, 200, false) });
check('the server\'s refusal is shown as it says it', await until(() => page.evaluate(() => /moderator removed this picture/.test(document.querySelector('#fg-st .err')?.textContent || ''))));
check('and nothing is added', (await page.evaluate(() => window.__game.S.czFlag.layers.filter(l => l.k === 'img').length)) === 2);
await page.evaluate(() => { window.__refuse = null; });

/* ── 5: saved, it flies ── */
await page.click('#c-flag-save');
check('saved, the nation\'s flag carries both pictures', await until(() => page.evaluate(() => (window.__game.S.nation.flag.layers || []).filter(l => l.k === 'img').length === 2)));
await page.screenshot({ path: path.join(OUT, 'flag-upload-studio.png') });
await page.keyboard.press('Escape');
await until(() => page.evaluate(() => document.getElementById('fg-st').hidden));

/* ── 6: the portal's Flag uploads page, for an admin and for a moderator ── */
await page.evaluate(([a, b]) => {
  const now = Date.now(), rows = [
    { id: a, a: 'p1', nm: 'Pictoria', reg: 'meridian', k: 'png', w: 900, h: 600, sz: 41000, t: now - 60e3, st: 'new', g: false },
    { id: b, a: 'p2', nm: 'Photonia', reg: 'meridian', k: 'webp', w: 2048, h: 1280, sz: 512000, t: now - 30e3, st: 'new', g: true },
    { id: 'Old000000000000000001', a: 'p3', nm: 'Elderland', reg: 'meridian', k: 'png', w: 300, h: 200, sz: 9000, t: now - 9e6, st: 'seen', g: false, sb: 'admin-uid', sat: now - 8e6 }].map(r => ({ ...r, id: r.id.slice(0, 20) }));
  window.__calls = [];
  const N = () => Object.fromEntries(['new', 'seen', 'gone'].map(s => [s, rows.filter(r => r.st === s).length]));
  const api = { request: async d => { window.__calls.push(JSON.parse(JSON.stringify(d)));
    if (d.op === 'flagUps') return { at: Date.now(), f: d.f || 'new', rows: JSON.parse(JSON.stringify(rows.filter(r => d.f === 'all' || r.st === (d.f || 'new')).sort((x, y) => y.t - x.t))), more: '', n: N() };
    const r = rows.find(x => x.id === d.id);
    if (d.action === 'seen') { Object.assign(r, { st: 'seen', sb: 'admin-uid', sat: Date.now() }); return { ok: true, st: 'seen', sb: 'admin-uid', sat: r.sat }; }
    if (d.action === 'remove') { Object.assign(r, { st: 'gone', gby: 'admin-uid', gt: Date.now(), why: d.why }); return { ok: true, st: 'gone', gby: 'admin-uid', gt: r.gt, why: d.why }; }
    if (d.action === 'allSeen') { let n = 0; rows.forEach(x => { if (x.st === 'new') { x.st = 'seen'; n++; } }); return { ok: true, n, more: false }; }
    return { ok: true }; } };
  const was = window.claude; window.claude = { use: n => n === 'admin' ? api : was && was.use(n) };
  const G = window.__game; G.S.isOwner = true; G.S.uid = 'admin-uid'; location.hash = '#admin-flagup'; G.render();
}, [id1, (await layer(1)).u]);
check('the admin portal has a Flag uploads page', await until(() => page.evaluate(() => window.__game.S.view === 'admin-flagup' && document.querySelectorAll('.fua-card').length === 2)));
check('with a counter of new, seen and removed uploads', await until(async () => /2\s*new/.test(await page.textContent('.fua-count')) && /1\s*seen/.test(await page.textContent('.fua-count')) && /0\s*removed/.test(await page.textContent('.fua-count'))));
check('the menu counts the new ones beside the page', await until(() => page.evaluate(() => (document.querySelector('.adm-nav a[data-v="admin-flagup"] .chip')?.textContent || '') === '2')));
check('newest first, each picture shown as uploaded', await page.evaluate(() => { const c = [...document.querySelectorAll('.fua-card')]; return /Photonia/.test(c[0].textContent) && /Pictoria/.test(c[1].textContent) && c.every(x => x.querySelector('.fua-pic img')); }));
check('the pictures load from /fu/<id>', await until(() => page.evaluate(() => [...document.querySelectorAll('.fua-pic img')].every(i => i.complete && i.naturalWidth > 0))));
await page.click(`#fua-${id1} [data-act="fua-seen"]`);
check('Mark as seen asks the server and the picture leaves the New list', await until(() => page.evaluate(id => window.__calls.some(c => c.op === 'flagUp' && c.action === 'seen' && c.id === id) && !document.getElementById('fua-' + id), id1)));
check('and the counter follows', /1\s*new/.test(await page.textContent('.fua-count')) && /2\s*seen/.test(await page.textContent('.fua-count')));
const id2 = (await layer(1)).u;
await page.click(`#fua-${id2} [data-act="fua-rm"]`);
check('Remove asks first, with a reason', await until(() => page.locator(`#fua-why-${id2}`).isVisible()));
await page.fill(`#fua-why-${id2}`, 'Not the player\'s own photograph');
await page.click(`#fua-${id2} [data-act="fua-rm-yes"]`);
check('removed with the reason, and the counter says so', await until(() => page.evaluate(id => window.__calls.some(c => c.op === 'flagUp' && c.action === 'remove' && c.id === id && c.why === 'Not the player\'s own photograph') && /1\s*removed/.test(document.querySelector('.fua-count').textContent) && /0\s*new/.test(document.querySelector('.fua-count').textContent), id2)));
await page.click('[data-act="fua-f"][data-f="gone"]');
check('the Removed filter shows it with who removed it and why', await until(() => page.evaluate(id => { const c = document.getElementById('fua-' + id); return c && /Removed/.test(c.textContent) && /removed by you/.test(c.textContent) && /own photograph/.test(c.textContent) && !c.querySelector('img'); }, id2)));
await page.screenshot({ path: path.join(OUT, 'flag-upload-portal.png') });

await page.evaluate(() => { const G = window.__game; G.S.isOwner = false; G.S.isMod = true; location.hash = '#admin-reports'; G.render(); });
await until(() => page.evaluate(() => window.__game.S.view === 'admin-reports'));
check('a moderator has the page in the menu too', await until(() => page.evaluate(() => !!document.querySelector('.adm-nav a[data-v="admin-flagup"]'))));
await page.click('.adm-nav a[data-v="admin-flagup"]');
check('and may use it', await until(() => page.evaluate(() => window.__game.S.view === 'admin-flagup' && !!document.querySelector('.fua-count'))));
await page.evaluate(() => { window.__game.S.isMod = false; location.hash = '#admin-flagup'; window.__game.render(); });
check('a player who is neither cannot', await until(() => page.evaluate(() => !document.querySelector('.fua-count'))));

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
