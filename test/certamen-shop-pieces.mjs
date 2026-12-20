import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* Certamen draws an entry's Shop pieces (20 Dec 2026: the dragons on a coat of arms were missing from Scutum, in the
   preview before entering and in the gallery). An entry is drawn from a copy as a stand-in nation, which is nobody's on
   the page, so the Shop check dropped every Shop piece. The server now writes into the copy the Shop pieces the player's
   finery confirms (_sh, functions/certamen-core.js ctSnap), and the game shows those and no others. In the game's local
   mode, without the emulators. */
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = path.join(process.env.TEST_OUT || path.join(ROOT, 'test', 'out'), 'certamen-shop-pieces');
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const G = (fn, arg) => page.evaluate(fn, arg);

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Draconia');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 });
  check('the Certamen probe is there', await until(() => G(() => typeof window.EDICTUM_PROBE.ct === 'function')));

  /* the Bestiary Pack owned, as the Shop's record says after a purchase, and arms with a dragon for charge and two
     dragons for supporters (both the Bestiary Pack's), plus a lion, which is free */
  const SET = await G(() => {
    const g = window.__game, Sh = g.SHOP.SHOP;
    Sh.doc = Object.assign({}, Sh.doc || {}, { owns: { beastpack: true } });
    const n = g.clone(g.S.nation);
    n.cz = Object.assign({}, n.cz || {}, { a: { s: 'heater', d: 'plain', t: ['azure', 'or'], c: 'c-dragon', ct: 'or', c2: 'c-lion', ct2: 'argent', su: 'dragon', sut: 'or', m: 0, on: 1 } });
    g.commit(n);
    const C = window.EDICTUM_PROBE.ct(), a = C.cz(g.S.nation).a;
    return { u: (g.S.nation.cz && g.S.nation.cz.u) || [], c: a && a.c, su: a && a.su, pack: [...g.SHOP.IDS.beastpack] };
  });
  check('the nation holds the dragons (cz.u written at the save)', SET.u.includes('c-dragon'), JSON.stringify(SET.u));
  check('its own arms show them', SET.c === 'c-dragon' && SET.su === 'dragon', JSON.stringify(SET));

  /* ── 1: the preview before entering, "Your design, as voters will see it" ── */
  const PV = await G(() => {
    const g = window.__game, C = window.EDICTUM_PROBE.ct();
    const local = C.ctSnapLocal('scutum', g.S.nation, null), masked = C.ctMaskLocal(local), stub = C.ctStub(masked), a = C.cz(stub).a;
    const html = C.ctDraw('scutum', C.ctStub(masked), 3, 'pv-test', 'An entry', true);
    const plain = JSON.parse(masked); plain._sh = []; const bare = C.ctDraw('scutum', C.ctStub(JSON.stringify(plain)), 3, 'pv-bare', 'An entry', true);
    return { sh: JSON.parse(local)._sh, c: a.c, su: a.su, c2: a.c2, same: html === bare, len: html.length };
  });
  check('the preview vouches for the Shop pieces held (the Bestiary Pack), the dragons among them', Array.isArray(PV.sh) && PV.sh.includes('c-dragon') && PV.sh.length >= 20 && PV.sh.every(id => SET.u.includes(id)), JSON.stringify(PV.sh));
  check('...and for nothing outside the pack', PV.sh.every(id => SET.pack.includes(id)), JSON.stringify(PV.sh.filter(id => !SET.pack.includes(id))));
  check('the preview keeps the dragon charge and supporters', PV.c === 'c-dragon' && PV.su === 'dragon', JSON.stringify(PV));
  check('the free lion stays too', PV.c2 === 'c-lion', JSON.stringify(PV));
  check('the drawing differs from the same arms without them', !PV.same && PV.len > 0);

  /* ── 2: the gallery: other players' copies, as the server wrote them ── */
  const GAL = await G(() => {
    const C = window.EDICTUM_PROBE.ct(), A = { s: 'heater', d: 'plain', t: ['gules', 'or'], c: 'c-dragon', ct: 'or', c2: 'c-lion', ct2: 'argent', su: 'dragon', sut: 'or', m: 0, on: 1 };
    const one = extra => { const a = C.cz(C.ctStub(JSON.stringify(Object.assign({ name: 'Civitas', seed: 'x', cz: { a: A, u: ['c-dragon'] } }, extra)))).a; return { c: a.c, su: a.su || '', c2: a.c2 || '' }; };
    /* the cause, as it was: a copy that is not a Certamen stand-in finds no player for the Shop check */
    const raw = C.cz({ name: 'Civitas', seed: 'y', cz: { a: A, u: ['c-dragon'] } }).a;
    return { vouched: one({ _sh: ['c-dragon'] }), forged: one({ _sh: [] }), old: one({}), oldNot: (() => { const a = C.cz(C.ctStub(JSON.stringify({ name: 'Civitas', seed: 'z', cz: { a: A, u: [] } }))).a; return { c: a.c, su: a.su || '' }; })(),
      raw: { c: raw.c, su: raw.su || '' } };
  });
  check('a vouched entry shows its dragons', GAL.vouched.c === 'c-dragon' && GAL.vouched.su === 'dragon', JSON.stringify(GAL.vouched));
  check('a record that lists dragons the shop does not vouch for shows none', GAL.forged.c === '' && GAL.forged.su === '', JSON.stringify(GAL.forged));
  check('...but keeps its free charge', GAL.forged.c2 === 'c-lion', JSON.stringify(GAL.forged));
  check('an entry from before 20 Dec (no list) shows what its record held', GAL.old.c === 'c-dragon' && GAL.old.su === 'dragon', JSON.stringify(GAL.old));
  check('...and nothing its record did not hold', GAL.oldNot.c === '' && GAL.oldNot.su === '', JSON.stringify(GAL.oldNot));
  check('another region\'s nation outside Certamen is still checked against the finery list', GAL.raw.c === '' && GAL.raw.su === '', JSON.stringify(GAL.raw));

  /* ── 3: the preview's art box (ctArtOf, as the page's box draws it; the page itself needs the server), beside the
     same copy drawn without the vouched list, as it was before 20 Dec ── */
  const ART = await G(() => {
    const g = window.__game, C = window.EDICTUM_PROBE.ct(), e = C.ctEd(Date.now());
    const masked = C.ctMaskLocal(C.ctSnapLocal('scutum', g.S.nation, null)), was = JSON.parse(masked); was._sh = [];
    const now = C.ctArtOf('scutum', masked, e, 'pv-shop-test', true), before = C.ctArtOf('scutum', JSON.stringify(was), e, 'pv-shop-before', true);
    const box = document.createElement('div'); box.id = 'ct-shop-proof';
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f4efe4;display:flex;gap:40px;align-items:center;justify-content:center;font:16px Georgia,serif';
    box.innerHTML = `<figure style="width:320px;text-align:center"><div class="ct-art ct-art-scutum big">${now}</div><figcaption>Now: the preview, with the dragons</figcaption></figure>`
      + `<figure style="width:320px;text-align:center"><div class="ct-art ct-art-scutum big">${before}</div><figcaption>Before: Shop pieces dropped</figcaption></figure>`;
    document.body.appendChild(box);
    return { now: now.length, before: before.length, cant: /cannot be drawn/.test(now) };
  });
  check('the art box draws the preview', ART.now > 200 && !ART.cant, JSON.stringify(ART));
  await page.screenshot({ path: path.join(OUT, 'certamen-scutum-preview.png') });

  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL the run stopped: ' + (e && e.stack || e)); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
