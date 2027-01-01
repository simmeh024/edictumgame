// Customise without the long lists (31 December 2026, docs/customise.md) in a browser: no section is a long list any more;
// a row opens the picker, which previews what is pointed at, puts on what is held and tries on what is locked; the
// keyboard stays inside it; a link to a piece opens it there; the Collection by kind; a phone.
//   python3 build.py && node test/customise-shorter.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = process.env.TEST_PUB || path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(path.normalize(PUB))) { r.writeHead(403).end(); return; }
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
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }
async function start(viewport) {
  const page = await browser.newPage({ viewport }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.toast{display:none!important}'; document.head.appendChild(s); }); });
  await page.goto(BASE); await page.fill('#d-name', 'Rowland'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); });
  return { page, errors };
}
const go = async (p, v) => { await p.evaluate(v => { location.hash = '#customise/' + v; }, v); await until(() => p.evaluate(() => window.__game.S.view === 'customise')); await sleep(400); };
const txt = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, s);
const size = p => p.evaluate(() => { const s = [...document.querySelectorAll('.cz-sec')].find(x => x.getClientRects().length), r = s.getBoundingClientRect(); return { id: s.id, tall: +(r.height / innerHeight).toFixed(2), at: +((r.top + scrollY) / innerHeight).toFixed(2), wide: document.documentElement.scrollWidth > innerWidth + 1 }; });

/* ── a laptop ── */
{
  const { page, errors } = await start({ width: 1280, height: 900 }), tall = [];
  for (const v of ['flag', 'arms', 'epithet', 'symbols', 'map', 'provinces', 'banner', 'passport', 'decrees', 'stationery', 'currency']) { await go(page, v); const s = await size(page); if (s.tall > 1.5 || s.at > .9 || s.wide) tall.push([v, s]); }
  check('no section is a long list: each at most a screen and a half, and it begins on the first screen', !tall.length, tall);
  /* the Studios stay one row, no name over the edge of its card, down to the narrowest window that shows them as a grid */
  const rows = []; for (const [w, ls] of [[1180, ''], [1220, ''], [1279, ''], [1280, ''], [1440, ''], [1180, '.9px'], [1280, '.35px'], [1280, '.9px'], [1440, '.9px']]) { await page.setViewportSize({ width: w, height: 900 });   /* the letters of a machine that draws them wider */
    await page.evaluate(ls => document.querySelectorAll('#cz-studios .cz-stc-n').forEach(e => { e.style.letterSpacing = ls; }), ls); await sleep(150);
    const r = await page.evaluate(() => { const B = [...document.querySelectorAll('#cz-studios .cz-stc')], R = document.createRange(); return { n: B.length, rows: new Set(B.map(b => b.offsetTop)).size, over: B.filter(b => { R.selectNodeContents(b.querySelector('.cz-stc-n')); const t = R.getBoundingClientRect(), c = b.getBoundingClientRect(); return t.left < c.left || t.right > c.right; }).map(b => b.className) }; });
    if (r.n !== 9 || r.rows !== 1 || r.over.length) rows.push([w, ls, r]); }
  check('the nine Studios stand in one row at every width of a desktop window', !rows.length, rows); await page.setViewportSize({ width: 1280, height: 900 });
  await go(page, 'banner');
  check('Banner has a row for each of its kinds, with what is on now', await page.$$eval('#cz-sec-b .cz-kr', l => l.map(b => b.querySelector('.cz-kr-k').firstChild.textContent.trim() + ':' + b.querySelector('.cz-kr-n').textContent).join()) === 'Card border:Follows your rank,Frame:Plain,Pattern:Guilloche,Motto frame:No frame,Card design:Classic', await page.$$eval('#cz-sec-b .cz-kr', l => l.map(b => b.textContent)));
  await page.click('#cz-kr-p'); await page.waitForSelector('#cz-pk');
  check('Change opens a window over the page, on what is on now', await page.evaluate(() => document.activeElement.id === 'cz-p-p-guilloche' && document.elementFromPoint(20, innerHeight - 20).id === 'cz-pk' && /^Guilloche is on now\.$/.test(document.getElementById('cz-pk-say').textContent.trim())), await txt(page, '#cz-pk-say'));
  await page.hover('#cz-p-p-waves'); await until(async () => /^Waves/.test(await txt(page, '#cz-pk-say')));
  check('pointing at another shows it and says whose it is', /^Waves is yours: choose it to put it on\.$/.test(await txt(page, '#cz-pk-say')) && await page.evaluate(() => window.__game.S.nation.cz?.p !== 'p-waves'), await txt(page, '#cz-pk-say'));
  await page.click('#cz-p-p-waves');
  check('a held piece is put on at once, and the window stays', await until(() => page.evaluate(() => window.__game.S.nation.cz?.p === 'p-waves' && document.querySelector('#cz-p-p-waves').getAttribute('aria-pressed') === 'true' && !!document.getElementById('cz-pk'))));
  const lk = await page.evaluate(() => document.querySelector('#cz-pk .cz-tile.locked:not(.cz-try)').dataset.id); await page.click(`#cz-pk .cz-tile[data-id="${lk}"]`);
  check('a locked piece is tried on, and nothing is saved', await until(async () => /^Trying on .+, which only you see\. .+/.test(await txt(page, '#cz-pk-say'))) && await page.evaluate(() => window.__game.S.nation.cz.p === 'p-waves'), await txt(page, '#cz-pk-say'));
  await page.screenshot({ path: path.join(OUT, 'customise-shorter-picker.png') });
  await page.fill('#cz-pk-q', 'compass'); await sleep(150);
  check('its search finds a piece of the kind', await page.$$eval('#cz-pk-l .cz-tile', l => l.length) === 1 && /1 found/.test(await txt(page, '#cz-pk-l')), await txt(page, '#cz-pk-l'));
  await page.keyboard.press('Escape'); await sleep(100); const kept = await page.evaluate(() => !!document.getElementById('cz-pk') && !document.getElementById('cz-pk-q').value);
  for (let i = 0; i < 60; i++) await page.keyboard.press('Tab');
  check('Escape empties the search first, and Tab stays inside the window', kept && await page.evaluate(() => !!document.activeElement.closest('#cz-pk')));
  await page.click('#cz-pk-k-bd'); check('another kind of the section is a press away, and nothing stays tried on', /^Card border/.test(await txt(page, '#cz-pk-h')) && await page.evaluate(() => document.getElementById('cz-pk-k-bd').classList.contains('on')) && !/Trying on/.test(await txt(page, '#cz-pk-say')));
  await page.keyboard.press('Escape'); await sleep(150);
  check('Escape shuts it, back on its row', await page.evaluate(() => !document.getElementById('cz-pk') && document.activeElement.id === 'cz-kr-bd' && !document.documentElement.classList.contains('cz-pk-on')));

  /* a link to one piece, wherever it stands in its list */
  const far = await page.evaluate(() => { const U = window.__game.UX.UNLOCKS; return Object.keys(U).filter(id => U[id].k === 'boundary').at(-1); });
  await page.evaluate(id => window.__game.UX.unlockShow(id), far);
  check('a link to a piece opens its kind’s picker on it', await until(() => page.evaluate(id => { const b = document.querySelector(`#cz-pk [data-czid="${id}"]`), r = b && b.getBoundingClientRect(); return !!b && document.activeElement === b && r.top > 0 && r.bottom < innerHeight; }, far)), far);
  await page.evaluate(() => { location.hash = '#nation'; }); await sleep(500); await go(page, 'map');
  check('left open, it does not wait on the way back', !(await page.$('#cz-pk')));

  /* the Collection */
  await page.click('.cz-count'); await until(() => page.$('#cz-sec-k .cz-ck'));
  const col = await page.evaluate(() => { const L = [...document.querySelectorAll('#cz-sec-k .cz-ck-c')].map(e => e.textContent.split(' of ').map(Number)); return { own: L.reduce((a, x) => a + x[0], 0), all: L.reduce((a, x) => a + x[1], 0), n: L.length, top: document.querySelector('.cz-count .cz-cn').textContent }; });
  check('the count at the top opens the Collection: every kind, and together they are that count', col.n > 40 && col.top.replace(/\D+/g, ' ').trim().split(' ')[0] === String(col.own) && +col.top.replace(/,/g, '').match(/of (\d+)/)[1] === col.all, col);
  await page.click('#cz-ck-border'); await sleep(250);
  const kd = await page.evaluate(() => ({ n: document.querySelectorAll('#cz-sec-k .cz-ci').length, first: document.querySelector('#cz-sec-k .cz-ci').classList.contains('lk'), page: document.querySelector('.cz-pg .hint').textContent, focus: document.activeElement.id }));
  check('a kind is shown 18 at a time, what is held first', kd.n === 18 && !kd.first && /^Page 1 of \d+$/.test(kd.page) && kd.focus === 'cz-ck-b', kd);
  await page.click('#cz-cp-b'); await sleep(250); check('and the next page is a press away', /^Page 2 of/.test(await txt(page, '.cz-pg .hint')) && await page.evaluate(() => document.activeElement.id === 'cz-cp-b'));
  await page.screenshot({ path: path.join(OUT, 'customise-shorter-collection.png') });
  await page.evaluate(() => document.querySelector('#cz-sec-k .cz-ci.lk [data-act="cz-show"]').click());
  check('a locked piece there can be tried on where it is worn', await until(() => page.evaluate(() => !!document.querySelector('#cz-pk .cz-g-bd') && document.getElementById('cz-dock').dataset.sec === 'b')));
  await page.keyboard.press('Escape'); await sleep(150);
  /* a link opens the picker under a resting mouse: the line tells of the piece the link was about, until the mouse moves */
  const say = () => page.evaluate(() => (document.getElementById('cz-pk-say') || {}).textContent || ''), link = async () => { await go(page, 'epithet'); await page.evaluate(() => window.__game.UX.unlockShow('m-lintel')); await page.waitForSelector('#cz-pk [data-czid="m-lintel"]'); await sleep(700); };
  await link(); const under = await page.evaluate(() => { const c = [...document.querySelectorAll('#cz-pk [data-czid]')].filter(b => b.dataset.czid !== 'm-lintel').map(b => [b.dataset.czid, b.getBoundingClientRect()]).find(([, r]) => { const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && e.closest('.cz-tile') && e.closest('.cz-tile').dataset.czid !== 'm-lintel'; }); return c && { id: c[0], x: c[1].left + c[1].width / 2, y: c[1].top + c[1].height / 2 }; });
  await page.keyboard.press('Escape'); await page.mouse.move(under.x, under.y); await link(); const told = await say();
  await page.mouse.move(under.x + 5, under.y); await sleep(100); const near = await say(); await page.mouse.move(under.x + 14, under.y + 4, { steps: 3 });
  const moved = await until(async () => { const t = await say(); return !/Mind the Step/.test(t) && t; });
  check('a link under a resting mouse tells of its own piece, and pointing works once the mouse moves', /Mind the Step/.test(told) && near === told && !!moved, { under, told, near, moved }); await page.keyboard.press('Escape');
  /* a link lets go once the player has gone on: it neither pulls the page back to its section nor opens its Studio there */
  const on = (id, slug) => page.evaluate(async ([id, slug]) => { window.__game.UX.unlockShow(id); await new Promise(r => setTimeout(r, 120)); const x = document.querySelector('[data-act="cz-pk-x"]'), had = !!x; if (x) x.click(); location.hash = '#customise/' + slug; await new Promise(r => setTimeout(r, 900));
    return { had, hash: location.hash, sec: [...document.querySelectorAll('.cz-sec')].filter(e => e.offsetParent).map(e => e.id).join(), studio: [...document.querySelectorAll('.cst:not([hidden])')].map(e => e.id).join() }; }, [id, slug]);
  const l1 = await on('pn-vacuum', 'flag'), l2 = await on('fp-camo', 'map');
  check('a link lets go once the player has gone on to another section', l1.had && l1.sec === 'cz-sec-e' && l2.sec === 'cz-sec-g' && !l1.studio && !l2.studio, { l1, l2 });
  /* a Studio that was shut is no open window any more: until 31 December 2026 it kept Ctrl+K from opening */
  await go(page, 'arms'); await page.click('#cz-sec-a [data-ars="open"]'); await until(() => page.evaluate(() => { const e = document.getElementById('ar-st'); return e && !e.hidden && e.getAttribute('aria-modal') === 'true' && !!document.getElementById('as-close'); }));
  await page.keyboard.press('Control+k'); await sleep(150); const over = !!(await page.$('#qj-in'));
  await page.click('#as-close'); await until(() => page.evaluate(() => document.getElementById('ar-st').hidden)); await page.keyboard.press('Control+k');
  check('the search opens again once a Studio is shut, and not over an open one', !over && await until(() => page.$('#qj-in')), { over }); await page.keyboard.press('Escape');
  check('no page errors on a laptop', !errors.length, errors.slice(0, 5)); await page.close();
}

/* ── a phone ── */
{
  const { page, errors } = await start({ width: 390, height: 844 }), tall = [];
  for (const v of ['banner', 'epithet', 'stationery', 'map', 'arms', 'passport']) { await go(page, v); const s = await size(page); if (s.tall > 1.4 || s.at > .5 || s.wide) tall.push([v, s]); }
  check('phone: no section is a long list, and it begins at the top', !tall.length, tall);
  await go(page, 'stationery'); await page.click('#cz-kr-ls'); await page.waitForSelector('#cz-pk');
  check('phone: the picker fills the screen, over the bar at the bottom', await page.evaluate(() => { const r = document.querySelector('.cz-pk-w').getBoundingClientRect(); return r.width > innerWidth - 20 && Math.round(r.height) === innerHeight && !!document.elementFromPoint(innerWidth / 2, innerHeight - 10).closest('.cz-pk') && document.querySelector('.cz-pk-b').scrollWidth <= innerWidth; }));
  await page.click('#cz-ls-ls-red'); check('phone: a tap puts it on', await until(() => page.evaluate(() => window.__game.S.nation.cz?.ls === 'ls-red')));
  await page.screenshot({ path: path.join(OUT, 'customise-shorter-phone.png') });
  check('no page errors on a phone', !errors.length, errors.slice(0, 5));
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
