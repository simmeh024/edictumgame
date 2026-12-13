// The menu dressed (13 December 2026): the open page as a file tab running into the page, a tint for each group's
// icons, the open page's icon filled, one badge a row (the More sheet's tile no longer stacks two in one corner), and
// badges as rubber stamps that land with a thunk when a figure goes up.
//   python3 build.py
//   node test/nav-dress.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.ico': 'image/x-icon' };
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => {
  window.EDICTUM_PROBE = g => { window.__game = g; };
  /* every badge that lands with a thunk, by page */
  window.__thunks = [];
  new MutationObserver(ms => { for (const m of ms) if (m.target.classList && m.target.classList.contains('bdg-thunk')) window.__thunks.push(m.target.closest('[data-v]')?.dataset.v || '?'); })
    .observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
});

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(() => document.querySelector('#tut-g [data-act="tut-g-close"]')?.click()); await page.evaluate(v => document.querySelector(`nav.nav [data-v="${v}"]`).click(), v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(200); };
/* where the open row ends against the side bar's edge, and what it is painted with */
const tab = () => page.evaluate(() => {
  const side = document.querySelector('.side'), on = side.querySelector('nav.nav .nav-btn.on'), s = side.getBoundingClientRect(), r = on.getBoundingClientRect(), cs = getComputedStyle(on);
  return { gap: Math.round((s.right - r.right) * 10) / 10, bg: cs.backgroundColor, paper: getComputedStyle(document.body).backgroundColor, bar: side.offsetWidth - side.clientWidth, sb: getComputedStyle(side).scrollbarWidth, v: on.dataset.v };
});
const iconColour = v => page.evaluate(v => { const e = document.querySelector(`.side nav.nav [data-v="${v}"] .nav-ic`); return e ? getComputedStyle(e).color : null; }, v);

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Dressland');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await page.evaluate(() => { location.hash = '#issues'; });
  await page.waitForFunction(() => window.__game.S.view === 'issues' && document.querySelector('nav.nav [data-v="museum"]'));
  await sleep(1500);
  await page.evaluate(() => document.querySelector('#tut-g [data-act="tut-g-close"]')?.click());

  /* 1: the open page is a file tab */
  let t = await tab();
  check('the open row runs to the side bar’s edge', t.v === 'issues' && Math.abs(t.gap) <= 0.5, JSON.stringify(t));
  check('in the page’s own colour, so it runs into the page', t.bg === t.paper, JSON.stringify(t));
  check('and no scroll bar stands between them', t.bar === 0 && t.sb === 'none', JSON.stringify(t));
  check('the side bar still scrolls', await page.evaluate(() => { const s = document.querySelector('.side'); return s.scrollHeight > s.clientHeight && getComputedStyle(s).overflowY === 'auto'; }));
  check('the edge curves into the tab above and below', await page.evaluate(() => { const on = document.querySelector('.side nav.nav .nav-btn.on'); return ['::before', '::after'].every(p => /radial-gradient/.test(getComputedStyle(on, p).backgroundImage)); }));
  await page.screenshot({ path: path.join(OUT, 'nav-dress-side.png'), clip: { x: 0, y: 0, width: 420, height: 900 } });

  /* 3: a tint for each group's icons; the open page keeps the accent */
  const [cn, cm, cr, cs, ci] = [await iconColour('nation'), await iconColour('map'), await iconColour('region'), await iconColour('settings'), await iconColour('issues')];
  check('each group’s icons take a tint of their own', new Set([cn, cm, cr, cs]).size === 4, JSON.stringify([cn, cm, cr, cs]));
  const want = await page.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--accent)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; });
  check('the open page’s icon keeps the accent', ci === want, ci + ' vs ' + want);
  check('the page’s row carries its group’s tint class', await page.evaluate(() => document.querySelector('.side nav.nav [data-v="region"]').classList.contains('nvt-abroad') && document.querySelector('.side nav.nav [data-v="museum"]').classList.contains('nvt-coll')));

  /* 4: the open page's icon is filled, the others are not */
  const fill = v => page.evaluate(v => [...document.querySelectorAll(`.side nav.nav [data-v="${v}"] .nic-f`)].map(e => { const c = getComputedStyle(e); return c.fill === 'none' ? 'none' : c.fillOpacity; }), v);
  const fi = await fill('issues'), fn = await fill('nation');
  check('the open page’s icon is filled', fi.length > 0 && fi.every(x => x === '0.22'), JSON.stringify(fi));
  check('another page’s icon is drawn in outline', fn.length > 0 && fn.every(x => x === 'none'), JSON.stringify(fn));

  /* 9: one badge a row */
  const row = await page.evaluate(() => { const b = document.querySelector('.side nav.nav [data-v="issues"]'); return { sets: b.querySelectorAll('.badge-set').length, inSet: b.querySelectorAll('.badge-set>.badge').length, loose: b.querySelectorAll(':scope>.badge').length, sr: [...b.querySelectorAll('.u-sr')].map(x => x.textContent).join('|') }; });
  check('Edicts shows its two figures as one pill', row.sets === 1 && row.inSet === 2 && row.loose === 0, JSON.stringify(row));
  check('and screen readers still hear both', /waiting/.test(row.sr) && /desk tasks? left today/.test(row.sr), row.sr);

  /* 11: stamps */
  const st = await page.evaluate(() => { const s = document.querySelector('.side nav.nav [data-v="issues"] .badge-set'), g = document.querySelector('.side nav.nav [data-v="government"] .badge'); return { set: getComputedStyle(s).rotate, one: g ? getComputedStyle(g).rotate : null, ring: g ? getComputedStyle(g).outlineStyle : null }; });
  check('badges are stamped at a slant, with an inner ring', st.set === '-5deg' && st.one === '-5deg' && st.ring === 'solid', JSON.stringify(st));
  check('nothing landed with a thunk while the page opened', (await page.evaluate(() => window.__thunks.length)) === 0, JSON.stringify(await page.evaluate(() => window.__thunks)));
  await sleep(5500); /* the first seconds are quiet while the counts arrive */
  await edit((n, now) => { n.dig = [{ s: 0, t0: now - 7200e3, t1: now - 5000, r: 12 }]; });
  check('a figure that goes up lands with a thunk', await until(() => page.evaluate(() => window.__thunks.includes('museum')), 3000), JSON.stringify(await page.evaluate(() => window.__thunks)));
  check('once', (await page.evaluate(() => window.__thunks.filter(v => v === 'museum').length)) === 1);
  await page.evaluate(() => { window.__thunks.length = 0; window.__game.render(); }); await sleep(300);
  check('drawing the menu again with the same figures is quiet', (await page.evaluate(() => window.__thunks.length)) === 0, JSON.stringify(await page.evaluate(() => window.__thunks)));
  await edit(n => { n.dig = []; }); await sleep(300);
  check('a figure that goes down is quiet', (await page.evaluate(() => window.__thunks.length)) === 0, JSON.stringify(await page.evaluate(() => window.__thunks)));
  const anim = () => page.evaluate(() => { const b = document.querySelector('.side nav.nav [data-v="government"] .badge') || document.querySelector('.side nav.nav .badge:not(.dot)'); b.classList.add('bdg-thunk'); const a = getComputedStyle(b).animationName; b.classList.remove('bdg-thunk'); return a; });
  check('the thunk is an animation', (await anim()) === 'npThunk');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  check('and none for those who ask for less motion', (await anim()) === 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  /* the icon rail: the tab runs to the edge there too */
  await edit(n => { n.nav = { s: 'i' }; }); await sleep(300);
  t = await tab();
  check('in the icon rail the open row runs to the edge too', await page.evaluate(() => document.querySelector('.layout').classList.contains('nav-rail')) && Math.abs(t.gap) <= 0.5, JSON.stringify(t));
  const railSet = await page.evaluate(() => { const s = document.querySelector('.side nav.nav [data-v="issues"] .badge-set'), b = s && s.closest('.nav-btn').getBoundingClientRect(), r = s && s.getBoundingClientRect(); return s ? { pos: getComputedStyle(s).position, inside: r.right <= b.right + 1 && r.top >= b.top - 6 } : null; });
  check('and the pill sits in the icon’s corner', railSet && railSet.pos === 'absolute' && railSet.inside, JSON.stringify(railSet));
  await page.screenshot({ path: path.join(OUT, 'nav-dress-rail.png'), clip: { x: 0, y: 0, width: 300, height: 900 } });
  await edit(n => { delete n.nav; }); await sleep(300);

  /* a group the player made takes a tint along too */
  await edit(n => { n.nav = { o: JSON.stringify([['nation', '', ['nation', 'issues']], ['mine', 'My pages', ['museum', 'trade']]]) }; }); await sleep(300);
  check('a group the player made takes a tint of its own', await page.evaluate(() => /\bnvt-c\d\b/.test(document.querySelector('.side nav.nav [data-v="museum"]').className)), await page.evaluate(() => document.querySelector('.side nav.nav [data-v="museum"]').className));
  await edit(n => { delete n.nav; }); await sleep(300);

  /* the map page, where the menu slides out over the map, keeps its own look: no tab, its scroll bar */
  await page.evaluate(() => { location.hash = '#nation'; }); await until(() => page.evaluate(() => window.__game.S.view === 'nation'));
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  await go('map'); await sleep(600);
  if (await page.evaluate(() => !!document.querySelector('.layout.mpf'))) {
    t = await tab();
    check('on the map page the slide-out menu keeps its own look', t.gap > 5 && t.bg !== t.paper && t.sb !== 'none', JSON.stringify(t));
  } else console.log('note: the map page has no slide-out menu here, so its look was not checked');

  /* 10: on a phone, the More sheet's Edicts tile shows the pill, its two figures side by side */
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(600);
  await page.evaluate(() => { location.hash = '#nation'; }); await until(() => page.evaluate(() => window.__game.S.view === 'nation' && !!document.querySelector('#tab-more')));
  await page.evaluate(() => document.querySelector('#tab-more').click());
  await until(() => page.evaluate(() => !!document.querySelector('#more-sheet [data-v="issues"]')));
  const tile = await page.evaluate(() => {
    /* laid out side by side (offsets, as the pill's slant tilts their boxes into each other a little) */
    const b = document.querySelector('#more-sheet [data-v="issues"]'), s = b.querySelector('.badge-set'), xs = s ? [...s.querySelectorAll('.badge')] : [], r = b.getBoundingClientRect();
    return { set: !!s, n: xs.length, apart: xs.length === 2 && xs[0].offsetLeft + xs[0].offsetWidth <= xs[1].offsetLeft && getComputedStyle(xs[1]).position === 'static', wide: xs.every(x => x.offsetWidth >= 10), inside: s ? s.getBoundingClientRect().right <= r.right && s.getBoundingClientRect().top >= r.top : false };
  });
  check('the More sheet’s Edicts tile shows both figures, side by side, in its corner', tile.set && tile.n === 2 && tile.apart && tile.wide && tile.inside, JSON.stringify(tile));
  check('the phone’s tab bar fills the open tab’s icon', await page.evaluate(() => [...document.querySelectorAll('.tab.on .tab-ic .nic-f')].some(e => getComputedStyle(e).fill !== 'none')));
  await page.screenshot({ path: path.join(OUT, 'nav-dress-phone.png') });

  check('no errors on the page', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL ' + (e && e.stack || e)); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
