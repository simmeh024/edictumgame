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
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

// More heraldry in the browser, on the page as built: the five shields, five tinctures, three divisions and two lines,
// drawn by the game's own renderer and offered in the Arms Studio. The Dipylon is free; the Pavise and the Capsule open
// with Curtain Wall and One Small Step; Copper, Sanguine, Indigo and Olive with Seams of Iron, Three Fronts, Silk Road
// and Magnanimous; the Baroque and Nacre wait for the 1,000-nation gift and the Sweetheart for the Valentine's Pack.
//   python3 build.py && node test/heraldry-more.mjs
const SHIELDS = ['pavise', 'dipylon', 'capsule', 'baroque', 'heart'], TINCTS = ['copper', 'sanguine', 'indigo', 'olive', 'nacre'];
const EARNED = { 'war-wall3': 'sh-pavise', 'sp-moon': 'sh-capsule', 'land-ore5': 'tn-copper', 'war-fronts3': 'tn-sanguine', 'fun-silk': 'tn-indigo', 'dip-return': 'tn-olive' };
for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Blazonia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.MHP);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); });

  /* every piece drawn, nothing undefined */
  const art = await page.evaluate(([SH, TN]) => {
    const P = window.EDICTUM_PROBE.MHP(), o = {}, safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } }, A = a => safe(() => P.czArmsSVG({ s: 'heater', d: 'plain', t: ['azure', 'argent'], c: 'c-lion', ct: 'or', m: 0, on: 1, ...a }));
    for (const s of SH) o['sh-' + s] = A({ s });
    for (const t of TN) o['tn-' + t] = A({ d: 'pale', t: [t, 'sable'] });
    for (const d of ['bendy', 'lozengy', 'vairy']) o['d-' + d] = A({ d, c: '' });
    for (const ln of ['nebuly', 'dovetailed']) for (const d of ['fess', 'pale', 'bend', 'chevron', 'bendy']) o[`ln-${ln}-${d}`] = A({ d, ln, c: '' });
    o.blazon = ['bendy', 'lozengy', 'vairy'].map(d => P.czBlazon({ s: 'heater', d, t: ['azure', 'argent'], c: '', ln: d === 'bendy' ? 'nebuly' : '' }));
    return o;
  }, [SHIELDS, TINCTS]);
  const bad = Object.entries(art).filter(([, v]) => typeof v === 'string' && /^ERR |undefined|NaN/.test(v)).map(([k, v]) => k + ': ' + v.slice(0, 100));
  check(`${tag}: every shield, tincture, division and line draws, with nothing undefined`, !bad.length, bad);
  check(`${tag}: the overlays: the pavise’s ridge, the capsule’s rivets, the cartouche’s gilt`, art['sh-pavise'].includes('M41,8.5V110.5') && art['sh-capsule'].includes('cx="50" cy="11"') && art['sh-baroque'].includes('#b5873f'));
  check(`${tag}: the blazon: bendy nebuly of six, lozengy, vairy`, JSON.stringify(art.blazon) === JSON.stringify(['Bendy nebuly of six azure and argent', 'Lozengy azure and argent', 'Vairy azure and argent']), art.blazon);
  const lines = await page.evaluate(() => { const P = window.EDICTUM_PROBE.MHP(), seg = ln => P.czLnSeg([6, 60], [94, 60], ln); return { n: seg('nebuly').length, d: seg('dovetailed').length }; });
  check(`${tag}: each line is many corners along a fess`, lines.n > 100 && lines.d > 20, lines);

  /* the locks, before anything is earned */
  const before = await page.evaluate(([SH, TN]) => { const P = window.EDICTUM_PROBE.MHP(), n = window.__game.S.nation;
    return { sh: Object.fromEntries(SH.map(s => [s, P.czShOk(n, s)])), tn: Object.fromEntries(TN.map(t => [t, P.czTnOk(t)])), how: P.czShHow('pavise'), tnHow: P.unlockHow('tn-olive'), hh: P.czShHow('heart') }; }, [SHIELDS, TINCTS]);
  check(`${tag}: only the Dipylon is open at first`, JSON.stringify(before.sh) === JSON.stringify({ pavise: false, dipylon: true, capsule: false, baroque: false, heart: false }), before.sh);
  check(`${tag}: the five tinctures are locked at first`, Object.values(before.tn).every(v => !v), before.tn);
  check(`${tag}: each says how to get it`, /Curtain Wall/.test(before.how) && /Magnanimous/.test(before.tnHow) && /Valentine’s Pack/.test(before.hh), before);

  /* the Arms Studio: every new shield, division and line among the tiles, the earned ones locked; the tinctures too */
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(700);
  await page.evaluate(() => { const x = document.createElement('button'); x.dataset.ars = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
  const studio = async () => { await page.waitForSelector('#as-s-dipylon', { timeout: 8000 }).catch(() => {});
    /* the lines are offered for a division that takes one: a new nation's arms come from its seed, and a plain field or a
       bordure (about one nation in four) has none */
    await page.evaluate(() => { const b = document.getElementById('as-d-pale'); if (b && !document.getElementById('as-ln-nebuly')) b.click(); });
    await page.waitForSelector('#as-ln-nebuly', { timeout: 4000 }).catch(() => {});
    const s = await page.evaluate(([SH]) => ({ sh: Object.fromEntries(SH.map(s => { const b = document.getElementById('as-s-' + s); return [s, b ? (b.classList.contains('lk') ? 'locked' : 'open') : null]; })),
      d: ['bendy', 'lozengy', 'vairy'].map(d => !!document.getElementById('as-d-' + d)), ln: ['nebuly', 'dovetailed'].map(l => !!document.getElementById('as-ln-' + l)) }), [SHIELDS]);
    await page.evaluate(() => { const b = document.querySelector('[data-ars="tab"][data-v="tinct"]'); if (b) b.click(); }); await sleep(400);
    s.tn = await page.evaluate(([TN]) => Object.fromEntries(TN.map(t => { const b = document.querySelector(`.as-tn[data-v="${t}"]`); return [t, b ? (b.classList.contains('lk') ? 'locked' : 'open') : null]; })), [TINCTS]);
    s.nacreSw = await page.evaluate(() => { const b = document.querySelector('.as-tn[data-v="nacre"] .cz-tsw'); if (!b) return null; const cs = getComputedStyle(b); return { cls: b.className, bg: cs.backgroundImage.slice(0, 40), anim: cs.animationName, inline: b.getAttribute('style') || '' }; });
    await page.evaluate(() => { const b = document.querySelector('[data-ars="tab"][data-v="shield"]'); if (b) b.click(); }); await sleep(300);
    return s; };
  const s0 = await studio();
  check(`${tag}: the studio lists the five shields: the Dipylon open, the rest locked`, JSON.stringify(s0.sh) === JSON.stringify({ pavise: 'locked', dipylon: 'open', capsule: 'locked', baroque: 'locked', heart: 'locked' }), s0.sh);
  check(`${tag}: the three divisions and two lines are offered`, s0.d.every(Boolean) && s0.ln.every(Boolean), s0);
  check(`${tag}: the five tinctures are offered, locked`, Object.values(s0.tn).every(v => v === 'locked'), s0.tn);
  check(`${tag}: Nacre’s swatch shimmers from the stylesheet, with no flat colour over it`, s0.nacreSw && /nacre/.test(s0.nacreSw.cls) && /linear-gradient/.test(s0.nacreSw.bg) && s0.nacreSw.anim === 'cz-pgreen' && !/background/.test(s0.nacreSw.inline), s0.nacreSw);
  if (tag === 'desk') await page.locator('#ar-st').screenshot({ path: path.join(OUT, 'heraldry-more-studio-locked.png') }).catch(() => {});
  await page.keyboard.press('Escape'); await sleep(400);

  /* the six achievements earned: their pieces open, here and in the studio */
  await page.evaluate(E => { const G = window.__game, n = G.clone(G.S.nation); n.ach = Object.assign({}, n.ach || {}); for (const a of Object.keys(E)) n.ach[a] = Date.now(); G.commit(n); G.render(); }, EARNED);
  const after = await page.evaluate(([E, SH, TN]) => { const P = window.EDICTUM_PROBE.MHP(), n = window.__game.S.nation, u = P.unlocksOf(n);
    return { u: Object.values(E).filter(id => u.has(id)).length, sh: Object.fromEntries(SH.map(s => [s, P.czShOk(n, s)])), tn: Object.fromEntries(TN.map(t => [t, P.czTnOk(t)])) }; }, [EARNED, SHIELDS, TINCTS]);
  check(`${tag}: the six achievements give their six pieces`, after.u === 6, after);
  check(`${tag}: the Pavise and the Capsule open, the Baroque and the Sweetheart still wait`, JSON.stringify(after.sh) === JSON.stringify({ pavise: true, dipylon: true, capsule: true, baroque: false, heart: false }), after.sh);
  check(`${tag}: four tinctures open, Nacre still waits`, JSON.stringify(after.tn) === JSON.stringify({ copper: true, sanguine: true, indigo: true, olive: true, nacre: false }), after.tn);
  await page.evaluate(() => { const x = document.createElement('button'); x.dataset.ars = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
  const s1 = await studio();
  check(`${tag}: the studio opens the earned ones`, s1.sh.pavise === 'open' && s1.sh.capsule === 'open' && s1.tn.copper === 'open' && s1.tn.olive === 'open' && s1.tn.nacre === 'locked', s1);
  /* wear them: a Pavise, bendy nebuly copper and indigo, saved */
  await page.click('#as-s-pavise');
  await page.evaluate(() => { for (const [f, v] of [['d', 'bendy'], ['ln', 'nebuly']]) { const b = document.getElementById(`as-${f}-${v}`); if (b) b.click(); } }); await sleep(300);
  await page.evaluate(() => { const b = document.querySelector('[data-ars="tab"][data-v="tinct"]'); if (b) b.click(); }); await sleep(300);
  await page.evaluate(() => { const bs = [...document.querySelectorAll('.as-tincs')]; const pick = (i, v) => { const b = bs[i] && bs[i].querySelector(`.as-tn[data-v="${v}"]`); if (b) b.click(); }; pick(0, 'copper'); });
  await sleep(200); await page.evaluate(() => { const bs = [...document.querySelectorAll('.as-tincs')]; const b = bs[1] && bs[1].querySelector('.as-tn[data-v="indigo"]'); if (b) b.click(); }); await sleep(300);
  if (tag === 'desk') await page.locator('#as-cv').screenshot({ path: path.join(OUT, 'heraldry-more-arms.png') }).catch(() => {});
  await page.click('#as-save').catch(() => {});
  const worn = await page.evaluate(() => { const a = (window.__game.S.nation.cz || {}).a || {}; return { s: a.s, d: a.d, ln: a.ln, t: a.t }; });
  check(`${tag}: saved, the arms are a Pavise, bendy nebuly copper and indigo`, worn.s === 'pavise' && worn.d === 'bendy' && worn.ln === 'nebuly' && JSON.stringify(worn.t) === '["copper","indigo"]', worn);
  await page.keyboard.press('Escape'); await sleep(400);
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0);
