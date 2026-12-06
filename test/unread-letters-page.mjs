// The unread mark on Messages (6 December 2026, the owner: "it shows I have an unread message but I do not, all is
// read, no unreads"). The count held letters the Messages list never shows, so they could not be opened and the mark
// never cleared: a letter from a computer nation the game cannot find (one of a region left behind), and a conversation
// archived unread. Now the mark counts only what the list shows.
//   python build.py
//   node test/unread-letters-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python build.py');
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
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
/* the number on Messages in the nav, or 0 */
const badge = () => page.evaluate(() => { const b = document.querySelector('[data-v="messages"] .badge'); return b ? +b.textContent : 0; });

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Lettered');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  /* read whatever the founding brought, so the count starts at nought */
  await edit((n, now) => { n.dm = (n.dm || []).filter(m => !m.i); n.seenDm = {}; });
  await go('messages');
  check('nothing unread to begin with', await badge() === 0, await badge());
  const npc = await page.evaluate(() => { const G = window.__game; return G.allNations().filter(x => x.npc).map(x => x.id).slice(0, 2); });
  check('two computer nations here to write', npc.length === 2, JSON.stringify(npc));
  /* a letter from a computer nation here, one from a region left behind, and one archived unread */
  await edit((n, now, G) => { const [a, b] = G.allNations().filter(x => x.npc).map(x => x.id);
    n.dm = (n.dm || []).concat([{ w: a, t: now - 5000, x: 'A letter you can read', i: 1 }, { w: 'npc-elsewhere-nobody', t: now - 4000, x: 'From a region left behind', i: 1 }, { w: b, t: now - 3000, x: 'Archived unread', i: 1 }]);
    n.dmx = Object.assign({}, n.dmx, { arc: { [b]: now - 1000 } }); });
  await go('messages');
  const rows = await page.evaluate(() => [...document.querySelectorAll('.conv')].map(b => ({ id: b.dataset.id, un: b.classList.contains('un') })));
  check('the list shows the one letter it can open', rows.length === 1 && rows[0].id === npc[0] && rows[0].un, JSON.stringify(rows));
  check('and the mark counts that one alone', await badge() === 1, await badge());
  await page.click(`.conv[data-id="${npc[0]}"]`); await sleep(500);
  await go('issues');
  check('opened: the mark is gone', await badge() === 0, await badge());
  check('the tab’s title has no letters waiting', await page.evaluate(() => !/^\(\d+\)/.test(document.title) || !/letter/i.test(document.title)), await page.evaluate(() => document.title));
  /* the archived conversation's next letter brings it back, and counts */
  await edit((n, now) => { n.dm.push({ w: n.dm.find(m => m.x === 'Archived unread').w, t: now - 500, x: 'And another', i: 1 }); });
  await sleep(300);
  check('an archived conversation counts again with its next letter', await badge() === 2, await badge());
  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL the run stopped: ' + (e && e.stack || e));
  failed++;
} finally {
  await browser.close(); server.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exitCode = failed ? 1 : 0;
}
