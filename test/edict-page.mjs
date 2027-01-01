// The Edicts page and the stories in a browser (docs/edict-page.md): the edict to decide first stands large, a crisis alone
// is red, every edict on the desk has a drawing no other has, today's desk and the week's are one box, the open edict has the switch for
// the effects and leads to a decision and the next edict; the stories, ongoing and finished, each with a page of its own;
// on a phone the bar at the foot votes and nothing is wider than the screen.
// Without the pictures (Settings › Display › Your layout): none drawn or fetched, and the room they had is gone.
//   python3 build.py && node test/edict-page.mjs
// It serves public/ itself (the game's local mode, no emulators). Screenshots go to test/out/ (edict-page-*.png).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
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
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 9000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(100); } }

/* an established nation with six edicts and a crisis on its desk, and four stories: one with a chapter waiting on the
   desk, one that comes back in five hours, one finished, and Gerald */
async function start(tag, { vp, theme }) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: theme, hasTouch: vp.width < 700, isMobile: vp.width < 700 }), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_GUIDE_OFF = true; window.EDICTUM_NO_CRISIS = true;/* the weekly clock would lay a second crisis on some nations' desks */ });
  await page.goto(BASE);
  await page.fill('#d-name', 'Norvheim'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.EST);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(400);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  const crisis = await page.evaluate(() => {
    const G = window.__game, E = window.EDICTUM_PROBE.EST(), n = G.clone(G.S.nation), now = Date.now(), H = 36e5, crs = E.ISSUES.find(i => i.crs && !i.fo).id;
    delete n.onb; n.founded = now - 40 * 864e5; n.pop = 48; n.popAt = now; n.dec = 412; n.freq = 30; n.issueClock = now - 6e5;
    n.inbox = [{ id: 'robots', at: now - 9e6 }, { id: 'trains', at: now - 72e5, pin: 1 }, { id: 'ch-river-3', at: now - 5e6, ch: 1 }, { id: 'g3-drain-1', at: now - 3e6, read: 1 }, { id: 'odd-twin-nowhere', at: now - 1e6 }, { id: 'gr-cloud-3', at: now - 6e5, ch: 1 }, { id: crs, at: now - 6e6, cr: 1 }];
    n.chain = [{ id: 'mny-goat-4', at: now + 5 * H }]; n.gr = { s: 2, t: now - 13 * H, o: '01' };
    n.answered = [['ch-king-1', 0, 200], ['ch-king-2', 1, 190], ['ch-king-3', 0, 180], ['ch-king-4', 1, 170], ['ch-king-5', 0, 160], ['mny-goat-1', 0, 60], ['mny-goat-2', 1, 50], ['mny-goat-3', 0, 40], ['ch-river-1', 0, 30], ['ch-river-2', 1, 20], ['sugar', 0, 3]]
      .map(([id, o, h]) => ({ id, o, t: now - h * H, fx: E.ISSUE_BY_ID[id].o[o].fx }));
    G.commit(n); location.hash = '#edicts'; return crs;
  });
  await until(() => page.evaluate(() => document.querySelectorAll('.issue-item .ed-pic').length > 5));
  return { ctx, page, errors, tag, crisis, n: f => page.evaluate(f), txt: s => page.evaluate(q => (document.querySelector(q) || {}).innerText || '', s), quiet: () => page.addStyleTag({ content: '#toast{display:none!important}' }),
    fits: async what => check(`${tag}: ${what} is no wider than the screen`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await page.evaluate(() => document.documentElement.scrollWidth)),
    shot: async name => page.screenshot({ path: path.join(OUT, `edict-page-${tag}-${name}.png`), fullPage: true }) };
}

/* the desk: today's and the week's, a row each in one box; a row opens under its own heading and shuts the other */
async function desk({ page, tag, fits, shot }) {
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now(); n.ddl = { w: '2026-11-23', k: 'exp', g: 6, c: 2, p: 0, a: now - 36e5, e: now - 36e5 + 7 * 864e5 }; G.commit(n); G.render(); });
  const look = () => page.evaluate(() => { const q = s => document.querySelector(s), r = [...document.querySelectorAll('.dd .dd-r')]; return { boxes: document.querySelectorAll('.dd').length, names: r.map(x => x.querySelector('h2').textContent), y: r.map(x => Math.round(x.getBoundingClientRect().top)),
    ticks: r.map(x => x.querySelectorAll('.dd-s').length), on: r.map(x => x.querySelector('.dd-r-h').getAttribute('aria-expanded')).join(), pane: (q('.dd-pane') || {}).id || '', panes: document.querySelectorAll('.dd-pane').length, rows: document.querySelectorAll('.dd-t').length, store: !!q('.dd-gain'), end: (() => { const h = q('#dd-h').getBoundingClientRect(), g = q('.dd-s-gift').getBoundingClientRect(); return Math.abs((h.top + h.bottom) / 2 - (g.top + g.bottom) / 2); })(), bottom: q('.dd').getBoundingClientRect().bottom + scrollY, t: q('.dd').innerText, focus: (document.activeElement.dataset || {}).t || '' }; });
  const press = async t => { await page.click(`.dd-r-h[data-t="${t}"]`); await sleep(150); return look(); };
  let d = await look();
  check(`${tag}: today’s desk and this week’s are one box, today’s above, the tasks of both in sight`, d.boxes === 1 && d.names.join('|') === 'Today’s desk|This week’s desk' && d.y[0] < d.y[1] && d.ticks[0] >= 3 && d.ticks[1] >= 1 && !d.panes && /Send 6 expeditions/.test(d.t) && /2\/6/.test(d.t), d);
  if (tag === 'desktop') check(`${tag}: and stand above the edicts without taking the page`, d.bottom < 480, d.bottom);
  await fits('the desk'); await shot('desk-shut');
  d = await press('day'); check(`${tag}: today’s heading opens today’s tasks, each named once`, d.on === 'true,false' && d.pane === 'dd-p-day' && d.panes === 1 && d.rows >= 3 && d.ticks[0] === 0 && d.ticks[1] >= 1 && d.focus === 'day' && /Presence/.test(d.t), d);
  check(`${tag}: what the desk pays stands beside its heading`, d.end < 6, d.end);
  await fits('today’s desk open'); await shot('desk-day');
  const y = await page.evaluate(() => { const b = document.querySelector('.dd-r-h[data-t="week"]'); b.scrollIntoView({ block: 'center' }); return [b.getBoundingClientRect().top, scrollY]; });
  d = await press('week'); const y2 = await page.evaluate(() => [document.querySelector('.dd-r-h[data-t="week"]').getBoundingClientRect().top, scrollY]);
  check(`${tag}: the week’s heading switches to the week’s, and today’s is ticks again`, d.on === 'false,true' && d.pane === 'dd-p-week' && d.panes === 1 && d.ticks[0] >= 3 && d.ticks[1] === 0 && d.focus === 'week' && /Legendary/i.test(d.t) && /2 of 6/.test(d.t), d);
  check(`${tag}: what today’s tasks paid is not under the week’s`, !d.store, d);
  check(`${tag}: the heading pressed stays in sight, where it was unless the page is at its top`, y2[0] > 0 && (Math.abs(y2[0] - y[0]) < 3 || y2[1] < 2), [y, y2]);
  await fits('the week’s desk open'); await shot('desk-week');
  d = await press('week'); check(`${tag}: pressed again it shuts`, d.on === 'false,false' && !d.panes, d);
  await page.evaluate(() => scrollTo(0, 0));
}

async function desktop() {
  const X = await start('desktop', { vp: { width: 1280, height: 900 }, theme: 'dark' }), { page, tag, crisis, txt } = X; await X.quiet();
  const L = await page.evaluate(() => ({ top: (document.querySelector('.ed-first .issue-card') || {}).dataset?.id, tops: document.querySelectorAll('.is-top').length, rows: [...document.querySelectorAll('.ed-rows .issue-card')].map(b => b.dataset.id),
    red: [...document.querySelectorAll('.tc-crisis')].map(x => x.querySelector('.issue-card') && x.querySelector('.issue-card').dataset.id), k: getComputedStyle(document.querySelector('.is-top')).getPropertyValue('--k').trim(), go: getComputedStyle(document.querySelector('.is-top .issue-go')).backgroundColor,
    own: [...document.querySelectorAll('.ed-rows .issue-item')].map(x => getComputedStyle(x).getPropertyValue('--k').trim()) }));
  check(`${tag}: the crisis is first and large, the others a row each, the pinned one before them`, L.top === crisis && L.tops === 1 && L.rows.length >= 6 && !L.rows.includes(crisis) && L.rows[0] === 'trains', L);
  check(`${tag}: the crisis is red, and nothing else is`, L.red.length === 1 && L.red[0] === crisis && L.k === '#ff7468' && L.go === 'rgb(194, 44, 37)' && !L.own.includes(L.k), L);
  check(`${tag}: how long there is to decide is on it`, /Crisis: .+ left to decide/.test(await txt('.is-top')));
  const pics = await page.evaluate(async () => { const P = [...document.querySelectorAll('.issue-item .ed-pic-d')]; for (const i of P) i.loading = 'eager'; const t = Date.now(); while (Date.now() - t < 8000 && P.some(i => !i.complete)) await new Promise(r => setTimeout(r, 60)); return P.map(i => [new URL(i.src).pathname, i.naturalWidth]); });
  check(`${tag}: every edict has a drawing, and no two the same`, pics.length === L.rows.length + 1 && new Set(pics.map(p => p[0])).size === pics.length && pics.every(p => p[1] > 100), pics);
  await desk(X);
  check(`${tag}: a row says when it came, not its number`, !/Edictum [MDCLXVI]+/.test(await txt('.ed-rows')));
  await X.shot('list');
  /* the open edict: drawn first, saved as read just after */
  const o = await page.evaluate(() => { document.querySelector('.issue-card[data-id="robots"]').click(); return { h: !!document.querySelector('.paper.edict .ed-ttl h1'), read: window.__game.S.nation.inbox.find(x => x.id === 'robots').read }; });
  check(`${tag}: an edict is on the page before that it was read is saved`, o.h && !o.read, o);
  check(`${tag}: and that is saved a moment later`, await until(() => page.evaluate(() => window.__game.S.nation.inbox.find(x => x.id === 'robots').read === 1)));
  const chips = () => page.evaluate(() => document.querySelectorAll('.paper.edict .ntr-chip').length), c0 = await chips();
  await page.click('.ed-sw'); const c1 = await chips(); check(`${tag}: the switch shows the effects under the motions`, !c0 && c1 >= 6 && await page.getAttribute('.ed-sw', 'aria-checked') === 'true', [c0, c1]);
  await X.shot('edict'); await page.click('.ed-sw');
  check(`${tag}: a motion has its button beside it, and the phone’s bar is away`, await page.evaluate(() => { const o = document.querySelector('.opt'), b = o.querySelector('[data-act="answer"]').getBoundingClientRect(), p = o.querySelector('.opt-b>p').getBoundingClientRect(), z = document.querySelector('.ed-bar'); return b.left >= p.right && (!z || !z.offsetParent); }));
  await page.click('.opt [data-act="answer"][data-o="0"]'); await until(() => page.$('.paper.result'));
  const R = await page.evaluate(() => ({ law: document.querySelector('.ed-law').textContent, by: document.querySelector('.ed-by').textContent, d: document.querySelectorAll('.result .deltas>li').length, next: (document.querySelector('.ed-next') || {}).dataset?.id, top: (document.querySelector('.ed-next-t') || {}).dataset?.id }));
  check(`${tag}: the decision, its figures and the next edict, which is the list’s first`, R.law.length > 20 && /By decree/.test(R.by) && R.d > 2 && R.next === crisis && R.top === crisis, R);
  await X.shot('result');
  await page.keyboard.press('n'); check(`${tag}: N reads the next`, await until(() => page.evaluate(id => window.__game.S.openIssue === id, crisis)));
  /* the stories */
  await page.click('[data-act="close-issue"]'); await until(() => page.$('.est'));
  const S = await page.evaluate(() => [...document.querySelectorAll('.est-card')].map(c => [c.querySelector('.issue-title').textContent, c.querySelector('.est-nx').textContent]));
  check(`${tag}: the stories to look at first are on the Edicts page`, S.length <= 4 && S.some(s => s[0] === 'The River Next Door' && s[1] === 'Chapter 3 is waiting for you') && S.some(s => s[0] === 'Gerald'), S);
  await page.click('[data-act="est-all"]'); await until(() => page.$('.est-rows'));
  const A = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector('main h1').textContent, on: [...document.querySelectorAll('.est-row .issue-title')].map(x => x.textContent), fin: [...document.querySelectorAll('.est-fin .issue-title')].map(x => x.textContent), nx: document.querySelector('.est-rows').innerText }));
  check(`${tag}: More stories opens all of them, ongoing and finished`, A.hash === '#stories' && A.h1 === 'Stories' && ['The River Next Door', 'Gerald', 'Lending Goats'].every(t => A.on.includes(t)) && A.fin.includes('The King in the Orchard') && /Chapter 4 arrives in about 5 h/.test(A.nx), A);
  await X.shot('stories');
  check(`${tag}: Stories opens from the Edicts page, not from the menu`, await page.evaluate(() => !document.querySelector('.nav-btn[data-v="stories"]')));
  await page.click('.est-row:has-text("The River Next Door") .est-op'); await until(() => page.$('.est-page'));
  const P = await page.evaluate(() => ({ hash: location.hash, li: document.querySelectorAll('.est-tl>li').length, t: document.querySelector('.est-page').innerText }));
  check(`${tag}: a story’s own page tells its chapters, what was decided and what is next`, P.hash === '#stories/ch-river-1' && P.li >= 3 && /2 of 5 chapters decided/.test(P.t) && /Chapter 3 is waiting for you/.test(P.t), P);
  await X.shot('story');
  await page.click('.est-page [data-act="open"]'); check(`${tag}: and opens the chapter that waits`, await until(() => page.evaluate(() => window.__game.S.openIssue === 'ch-river-3')));
  /* what was decided is written down, and outlives the last eighty decisions */
  await page.click('.opt [data-act="answer"][data-o="0"]'); await until(() => page.$('.paper.result'));
  const w = await page.evaluate(() => { const G = window.__game, was = G.S.nation.sto.c['ch-river-1'].o, n = G.clone(G.S.nation); n.answered = []; G.commit(n); return [was, G.S.nation.sto.c['ch-king-1'].o, G.S.nation.sto.c['ch-river-1'].o]; });
  check(`${tag}: a chain’s decisions are kept`, w[0] === '010' && w[1] === '01010' && w[2] === '010', w);
  check(`${tag}: the decision shows the story it moved`, /The River Next Door/.test(await txt('.result+.est-card')), await txt('main'));
  /* an empty desk */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); n.inbox = []; n.issueClock = Date.now(); n.gr = { s: 10, t: Date.now(), o: '0101010101' }; G.commit(n); location.hash = '#edicts'; });
  await until(() => page.evaluate(() => window.__game.S.view === 'issues')); await sleep(200);
  const E = await page.evaluate(() => ({ left: window.__game.S.nation.inbox.length, clear: !!document.querySelector('.ed-clear'), first: !!document.querySelector('.is-top') })); check(`${tag}: a desk without edicts says so`, E.clear !== E.first, E);
  await sleep(800); await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.EST);
  const K = await page.evaluate(() => { const c = (window.__game.S.nation.sto || {}).c || {}; return [(c['ch-king-1'] || {}).o, (c['ch-river-1'] || {}).o]; });
  check(`${tag}: and the stories are still there after the page is loaded again`, K[0] === '01010' && K[1] === '010', K);
  /* nothing to look at for a player who wants none: the high-contrast colours have no drawings */
  await page.evaluate(() => { document.documentElement.dataset.contrast = 'high'; }); check(`${tag}: in high contrast there are no drawings`, await page.evaluate(() => [...document.querySelectorAll('.ed-pic')].every(p => !p.offsetParent)));
  check(`${tag}: no page errors`, !X.errors.length, X.errors); await X.ctx.close();
}

async function phone() {
  const X = await start('phone', { vp: { width: 390, height: 844 }, theme: 'light' }), { page, tag } = X; await X.quiet();
  await desk(X); await X.fits('the list'); await X.shot('list');
  await page.click('.issue-card[data-id="robots"]'); await until(() => page.$('.ed-bar')); await sleep(500);/* the page has come in */
  const B = () => page.evaluate(() => { const b = document.querySelector('.ed-bar'), r = b.getBoundingClientRect(), nav = [...document.querySelectorAll('nav')].map(n => n.getBoundingClientRect()).filter(r => r.top > innerHeight - 90 && r.height > 30)[0]; return { ms: b.querySelectorAll('.ed-bar-m').length, low: r.bottom <= (nav ? nav.top : innerHeight) + 1 && r.bottom > innerHeight - 140, at: [r.bottom, nav && nav.top, innerHeight], small: [...b.querySelectorAll('button')].filter(x => x.getBoundingClientRect().height < 44).length, go: b.lastElementChild.textContent.trim(), off: b.lastElementChild.disabled, own: [...document.querySelectorAll('.opt [data-act="answer"]')].filter(x => x.offsetParent).length }; });
  let b = await B(); check(`${tag}: the bar is at the foot of the screen, with the three motions and the veto`, b.ms === 4 && b.low && !b.small && b.off && !b.own, b);
  await X.fits('an open edict'); await X.shot('edict');
  await page.click('.ed-bar [data-o="1"]'); b = await B(); check(`${tag}: a motion is chosen first`, b.go === 'Vote for motion II' && !b.off && await page.evaluate(() => document.querySelector('.opt.is-picked .opt-n').textContent.trim() === 'II'), b);
  await page.click('.ed-bar [data-o="v"]'); b = await B(); check(`${tag}: or the veto`, /veto/i.test(b.go) && !b.off, b);
  await page.click('.ed-bar [data-o="1"]'); await page.click('.ed-bar [data-act="answer"]'); await until(() => page.$('.paper.result'));
  check(`${tag}: and then voted for`, await page.evaluate(() => { const a = window.__game.S.nation.answered, l = a[a.length - 1]; return l.id === 'robots' && l.o === 1 && !document.querySelector('.ed-bar'); }));
  await X.fits('the decision'); await X.shot('result');
  await page.evaluate(() => { location.hash = '#stories'; }); await until(() => page.$('.est-rows')); await X.fits('the stories'); await X.shot('stories');
  await page.evaluate(() => { location.hash = '#stories/gerald'; }); await until(() => page.$('.est-page')); check(`${tag}: a link to a story opens it`, /Gerald/.test(await X.txt('.est-page h1'))); await X.fits('a story');
  await page.goBack(); check(`${tag}: and Back returns to all of them`, await until(() => page.$('.est-rows')));
  check(`${tag}: no page errors`, !X.errors.length, X.errors); await X.ctx.close();
}

/* the pictures put away: on every page that has them, and after the page is loaded again; then back */
async function plain(tag, vp, theme) {
  const X = await start(tag, { vp, theme }), { page } = X; await X.quiet();
  const small = vp.width < 700, art = [], isArt = u => /\/(bld|rsart|edart)\/|edpics/.test(new URL(u).pathname);
  page.on('request', r => { if (isArt(r.url())) art.push(new URL(r.url()).pathname); });
  const look = () => page.evaluate(() => { const r = document.querySelector('.ed-rows .issue-card'), t = document.querySelector('.is-top .issue-card'); return { pics: document.querySelectorAll('.ed-pic').length, row: r && r.offsetHeight, top: t && t.offsetHeight, pad: r && parseFloat(getComputedStyle(r).paddingRight), rows: document.querySelectorAll('.ed-rows .issue-item').length }; });
  const settings = async () => { await page.evaluate(() => { location.hash = '#settings/display'; }); await until(() => page.isVisible('#set-edpic')); };
  const edicts = async () => { await page.evaluate(() => { location.hash = '#edicts'; }); await until(() => page.$('.ed-rows')); await sleep(300); return look(); };
  const a = await look(); await settings();
  check(`${tag}: Settings has the switch under Your layout, on, and not for the Club alone`, await page.evaluate(() => { const c = document.querySelector('#set-layout #set-edpic'); return c && c.checked && !c.disabled && !document.querySelector('#set-layout .sg-ch .ccd-chip'); }));
  await X.fits('Settings'); await page.click('#set-edpic'); await sleep(200);
  await page.evaluate(() => document.querySelector('#set-layout').scrollIntoView()); await page.screenshot({ path: path.join(OUT, `edict-page-${tag}-settings.png`) });
  const b = await edicts();
  check(`${tag}: turned off, no edict has a picture, and every edict is still there`, a.pics > 5 && b.pics === 0 && b.rows === a.rows, [a, b]);
  check(`${tag}: and the room the pictures had is gone`, b.pad <= 64 && b.pad < a.pad && b.row <= a.row && b.top < a.top, [a, b]);
  await sleep(800); await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.EST); await X.quiet(); art.length = 0;
  const c = await edicts(); await sleep(600); check(`${tag}: it stays off after the page is loaded again, and nothing is fetched for it`, c.pics === 0 && c.rows === a.rows && !art.length, [c, art.slice(0, 5)]);
  await X.fits('the list without pictures'); await X.shot('list');
  const none = async (what, sel) => { await until(() => page.$(sel)); await sleep(450); check(`${tag}: ${what} has no picture`, !(await page.$('.ed-pic'))); await X.fits(what + ' without pictures'); await X.shot(what.split(' ').pop()); };
  await page.click('.issue-card[data-id="robots"]'); await none('the open edict', '.paper.edict');
  const gap = await page.evaluate(() => document.querySelector('.issue-q').getBoundingClientRect().top - document.querySelector('.ed-ttl').getBoundingClientRect().top); check(`${tag}: its text starts right under its title`, gap < 190, gap);
  if (small) { await page.click('.ed-bar [data-o="1"]'); await page.click('.ed-bar [data-act="answer"]'); } else await page.click('.opt [data-act="answer"][data-o="0"]');
  await until(() => page.$('.paper.result')); await sleep(1600);/* the seal has come down */
  await none('the decision', '.paper.result');
  const over = await page.evaluate(() => { const s = document.querySelector('.paper.result .stamp'), r = s && s.getBoundingClientRect(); return !r ? [] : [...document.querySelectorAll('.paper.result :is(.form-code,.h1),.ed-law,.ed-by')].filter(x => { const g = document.createRange(); g.selectNodeContents(x); return [...g.getClientRects()].some(q => q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top); }).map(x => x.className); });
  check(`${tag}: the stamp covers none of its words`, !over.length, over);
  await page.evaluate(() => { location.hash = '#stories'; }); await none('the stories', '.est-rows');
  const hit = await page.evaluate(() => [...document.querySelectorAll('.est-row')].filter(r => { const g = r.querySelector('.est-go'); if (!g) return false; const q = g.getBoundingClientRect(); return [...r.querySelectorAll('.issue-title,.est-nx,.est-last,.est-gift')].some(x => { const b = document.createRange(); b.selectNodeContents(x); return [...b.getClientRects()].some(t => t.width && t.left < q.right && t.right > q.left && t.top < q.bottom && t.bottom > q.top); }); }).length);
  check(`${tag}: a chapter’s button stands clear of its story`, hit === 0, hit);
  await page.evaluate(() => { location.hash = '#stories/gerald'; }); await none('a story', '.est-page');
  await settings(); await page.click('#set-edpic'); const d = await edicts(); await until(() => page.$('.ed-pic'));
  check(`${tag}: on again, the pictures are back`, (await look()).pics > 5 && (await look()).pad === a.pad, d);
  const box = () => page.evaluate(() => [document.querySelector('#set-edpic').checked, localStorage.getItem('edictum.edpicoff'), document.documentElement.hasAttribute('data-nopics')].join());
  await settings(); await page.click('#set-edpic'); const off = await box(); await page.click('#sg-p-display [data-act="sg-reset"]');
  check(`${tag}: and Reset this tab turns them on too`, off === 'false,1,true' && await until(async () => await box() === 'true,,false'), [off, await box()]);
  check(`${tag}: no page errors`, !X.errors.length, X.errors); await X.ctx.close();
}

const done = await Promise.allSettled([desktop(), phone(), plain('plain', { width: 1280, height: 900 }, 'dark'), plain('plain-phone', { width: 390, height: 844 }, 'light')]);
for (const d of done) if (d.status === 'rejected') { failed++; console.log('FAIL the run stopped ::', String(d.reason && d.reason.stack || d.reason).slice(0, 1200)); }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
