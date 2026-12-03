// Renaming a nation, in the browser: Settings › Your nation carries the card under the flag; a name that is too short,
// a name a nation of the region already has and the nation's own name are refused; an accepted rename changes the name
// everywhere, writes the former name onto the nation page, and is reported in the region's happenings, the nation's
// history and the Daily Dispatch; and the allowance of three a week closes the card once it is spent.
//   python3 build.py
//   node test/rename-nation.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }
const edit = (fn, arg) => page.evaluate(([src, arg]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G, arg); G.commit(n); G.render(); }, [fn.toString(), arg]);
const hash = async h => { await page.evaluate(h => { location.hash = '#' + h; }, h); await sleep(400); };
const txt = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const nation = () => page.evaluate(() => { const n = window.__game.S.nation; return { name: n.name, nmH: n.nmH || null, log: (n.log || []).filter(l => l.k === 'natren') }; });
const openSettings = async () => { await hash('settings/nation'); await until(() => page.evaluate(() => window.__game.S.view === 'settings' && !!document.getElementById('set-name'))); };
/* every story of today's Dispatch, headline and body */
const paper = () => page.evaluate(() => { const K = window.__game.MRN(), E = K.dspEdition(K.dspNoOf(Date.now()), Date.now()); return E.all.map(s => s.h + ' | ' + s.b); });
const rename = async v => {
  if (!(await page.$('#nm-name'))) await page.click('[data-act="nm-ask"]');
  await until(() => page.evaluate(() => !!document.getElementById('nm-name')));
  await page.fill('#nm-name', v);
  await page.click('#nm-form button[type="submit"]');
  await sleep(600);
};

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Highcrag');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });

  /* ── the card's place: under the preview, where Design the flag is, and above the fields ── */
  await openSettings();
  const place = await page.evaluate(() => {
    const pane = document.getElementById('sg-p-nation'), kids = [...pane.children].map(e => e.id || e.className.split(' ')[0]);
    return { kids, flagBtn: !!pane.querySelector('.sg-pv [data-v="customise"]'), scope: (document.querySelector('#set-name .sg-scope') || {}).textContent || '' };
  });
  check('the rename card sits under the flag preview and above the fields',
    place.kids.indexOf('set-name') === place.kids.indexOf('sg-pv') + 1 && place.kids.indexOf('set-name') < place.kids.indexOf('settings-form'), place.kids);
  check('Design the flag is still in the preview above it', place.flagBtn);
  check('the card says it is seen by others', place.scope === 'Seen by others', place.scope);
  check('and it says the allowance', /renamed up to 3 times a week/.test(await txt('#set-name')) && /3 renames left this week/.test(await txt('#set-name')), await txt('#set-name'));
  check('the Settings header no longer calls the name permanent', !/permanent/.test(await txt('header.vh')), await txt('header.vh'));
  await page.locator('#set-name').screenshot({ path: path.join(OUT, 'rename-nation-card.png') });

  /* ── names that are refused ── */
  await rename('A');
  check('a name of one character is refused', /at least two characters/.test(await txt('#nm-form .err') || ''), await txt('#nm-form .err'));
  await page.fill('#nm-name', 'highcrag');
  await page.click('#nm-form button[type="submit"]'); await sleep(400);
  check('its own name, however written, is no change', /already its name/.test(await txt('#nm-form .err') || ''), await txt('#nm-form .err'));
  await page.locator('#set-name').screenshot({ path: path.join(OUT, 'rename-nation-form.png') });
  const taken = await page.evaluate(() => { const G = window.__game; G.S.view = 'region'; G.render(); const b = document.querySelector('[data-act="visit"][data-id]'); const id = b && b.dataset.id; const x = id && G.VL().findNation(id); return x ? x.n.name : null; });
  await openSettings();
  await rename(taken);
  check('a name a nation of the region already has is refused', /already has this name/.test(await txt('#nm-form .err') || ''), { taken, err: await txt('#nm-form .err') });
  check('and nothing was written', (await nation()).name === 'Highcrag' && !(await nation()).nmH);

  /* ── the rename itself ── */
  await page.fill('#nm-name', 'Westmark');
  await page.click('#nm-form button[type="submit"]');
  check('the name changes', await until(async () => (await nation()).name === 'Westmark'));
  const n1 = await nation();
  check('the former name is kept', n1.nmH && n1.nmH.length === 1 && n1.nmH[0].n === 'Highcrag', n1.nmH);
  check('and the rename is in the log', n1.log.length === 1 && n1.log[0].a === 'Westmark' && n1.log[0].b === 'Highcrag', n1.log);
  await openSettings();
  check('the card closes and counts the rename', !(await page.$('#nm-name')) && /2 renames left this week/.test(await txt('#set-name')), await txt('#set-name'));
  check('and it says what the nation was called', /Formerly known as Highcrag\./.test(await txt('#set-name')), await txt('#set-name'));

  /* ── where other players see it ── */
  await hash('nation'); await until(() => page.evaluate(() => window.__game.S.view === 'nation'));
  check('the nation page says what it was called before', (await txt('.hero-was')) === 'Formerly known as Highcrag', await txt('.hero-was'));
  check('under the new name', (await txt('.hero-name')) === 'Westmark', await txt('.hero-name'));
  await page.locator('.hero').screenshot({ path: path.join(OUT, 'rename-nation-hero.png') });
  await hash('region'); await sleep(300);
  await page.click('[data-act="rgn-tab"][data-v="happenings"]'); await sleep(400);
  const haps = await page.evaluate(() => [...document.querySelectorAll('#rgn-p-happenings .haps li')].map(l => l.textContent.replace(/\s+/g, ' ').trim()));
  check('the region’s happenings report it', haps.some(h => /Westmark changed its name from Highcrag to Westmark\./.test(h)), haps.slice(0, 4));
  const line = await page.evaluate(() => { const G = window.__game, n = G.S.nation, l = n.log.find(l => l.k === 'natren'); return l ? G.MRN().logLine(l, n, G.S.uid) : null; });
  check('the nation’s own history keeps a line', line === 'Highcrag changed its name to Westmark.', line);
  const P = await paper();
  check('the Daily Dispatch reports it', P.some(s => /Highcrag is now Westmark|Highcrag changes its name to Westmark|A new name on the map: Westmark/.test(s) && /Sign-makers in/.test(s)), P.filter(s => /Westmark|Highcrag/.test(s)).slice(0, 3));

  /* ── three a week ── */
  await edit((n, now) => { n.nmH = [{ n: 'A', t: now - 3 * 864e5 }, { n: 'B', t: now - 2 * 864e5 }, { n: 'Highcrag', t: now - 864e5 }]; });
  await openSettings();
  const spent = await txt('#set-name');
  check('a fourth rename in the week is not offered', await page.evaluate(() => { const b = document.querySelector('[data-act="nm-ask"]'); return !!b && b.disabled; }));
  check('and the card says when the next one is free', /No renames left this week: the next is free in (3 days 23 hours|4 days)/.test(spent), spent);
  check('the former name is still the latest one', /Formerly known as Highcrag\./.test(spent));
  await page.locator('#set-name').screenshot({ path: path.join(OUT, 'rename-nation-spent.png') });

  check('no script errors throughout', errors.length === 0, errors);
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
