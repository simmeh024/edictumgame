import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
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

// The gift boxes, seen from above and to one side (2026-12-17). Every gift that colours the box's parts in the built
// stylesheet (found there, so a new gift is checked too) is drawn closed and opened in the game's own page, and measured:
// the top and the side take the front's colour, the bow is one colour on every side and in its loops, and an opened box
// keeps its ribbon on the box and shows its glow. Then the whole set is photographed, light and dark.
//   python3 build.py && node test/gift-boxes.mjs
for (const [theme, tag] of [['light', 'light'], ['dark', 'dark']]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: theme, reducedMotion: 'reduce' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE);
  await page.waitForSelector('#found-btn');
  const r = await page.evaluate(() => {
    const kinds = new Set();
    const walk = rules => { for (const x of rules) { if (x.cssRules && !x.selectorText) walk(x.cssRules); const m = x.selectorText && x.selectorText.match(/^\.([a-z0-9]+-b[0-9]*) \.m50-(body|lid|rib|bow)$/); if (m) kinds.add(m[1]); } };
    for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (e) {} }
    const frame = k => k.startsWith('ny27') ? 'ny27-gift' : 'm100-gift';
    const box = k => `<button type="button" class="m50-box ${k}"><span class="m50-body"></span><span class="m50-lid"></span><span class="m50-rib"></span><span class="m50-bow"></span></button>`;
    const list = ['', ...[...kinds].sort()];
    const w = document.createElement('div'); w.id = 'gb-sheet';
    w.style.cssText = 'position:fixed;inset:0;z-index:99999;overflow:auto;padding:12px;background:var(--bg,#fff);display:grid;grid-template-columns:repeat(8,140px);gap:4px 8px;align-content:start';
    w.innerHTML = list.map(k => `<div class="${frame(k)}" data-k="${k}">${box(k)}<small style="display:block;text-align:center;font:11px system-ui">${k || 'm50'}</small></div><div class="${frame(k)} open" data-k="${k}">${box(k)}<small style="display:block;text-align:center;font:11px system-ui">${k || 'm50'}, opened</small></div>`).join('')
      + `<div class="m50-bg open" style="position:static;background:none;display:block" data-k="m50-bg">${box('')}<small style="display:block;text-align:center;font:11px system-ui">the 50 gift's frame, opened</small></div>`;
    document.body.appendChild(w);
    const cs = (el, p) => getComputedStyle(el, p || null);
    const bg = s => s.backgroundColor + '|' + s.backgroundImage;
    const out = { kinds: list.length - 1, bad: [] };
    for (const g of w.querySelectorAll('[data-k]')) {
      const k = g.dataset.k, open = g.classList.contains('open'), b = g.querySelector('.m50-box');
      const [body, lid, rib, bow] = ['body', 'lid', 'rib', 'bow'].map(p => b.querySelector('.m50-' + p));
      const fail = why => out.bad.push(`${k || 'm50'}${open ? ' (opened)' : ''}: ${why}`);
      if (bg(cs(lid, '::before')) !== bg(cs(lid))) fail('the lid’s top is not the lid’s colour');
      if (bg(cs(lid, '::after')) !== bg(cs(lid))) fail('the lid’s side is not the lid’s colour');
      if (bg(cs(body, '::before')) !== bg(cs(body))) fail('the side is not the box’s colour');
      if (bg(cs(rib, '::after')) !== bg(cs(rib))) fail('the tails are not the ribbon’s colour');
      const sides = ['Top', 'Right', 'Bottom', 'Left'].map(s => cs(bow)['border' + s + 'Color']);
      if (new Set(sides).size !== 1) fail('the knot has sides of different colours: ' + sides.join(' '));
      for (const p of ['::before', '::after']) if (cs(bow, p).borderBottomColor !== sides[0] || parseFloat(cs(bow, p).borderTopWidth) < 4) fail('a loop is not the bow’s colour');
      if (cs(b, '::after').opacity !== (open ? '1' : '0')) fail('the glow is ' + cs(b, '::after').opacity);
      if (cs(rib).top !== (open ? '46px' : '32px')) fail('the ribbon starts at ' + cs(rib).top);
      if (open && (cs(rib, '::before').opacity !== '0' || cs(rib, '::after').opacity !== '0' || cs(lid).opacity !== '0' || cs(bow).opacity !== '0')) fail('something of the lid stays');
      const br = b.getBoundingClientRect(), lr = lid.getBoundingClientRect(), dr = body.getBoundingClientRect();
      if (!open && (lr.right + 18 > br.right + 1 || dr.left < br.left || dr.bottom > br.bottom || lr.top - 12 < br.top)) fail('the box leaves its 120 by 112 frame');
    }
    return out;
  });
  check(`${tag}: every gift's box colours are found (${r.kinds})`, r.kinds >= 25, r.kinds);
  check(`${tag}: each box's top, side, ribbon, bow and opened state are right`, r.bad.length === 0, r.bad.slice(0, 8));
  await page.screenshot({ path: path.join(OUT, `gift-boxes-${tag}.png`), fullPage: false });
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await browser.close(); server.close();
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('all ok');
