// Recorded anthems (game/edictum.html, "recorded anthems"; the files in src/anthems/): an admin's own nation page offers
// the recordings; one is previewed, adopted, shown on the Overview and at the top of the page, played, paused and sought,
// stopped when its page is left; "As others see it" shows it with a player and nothing to change; it is still there after
// a reload; "Back to our composed anthem" takes it off. A player who is not an admin is offered nothing and cannot adopt
// one. A recording made for one nation (Legions at Dawn) becomes its anthem by itself at its next save, plays from its own
// file, is taken off for good and adopted again. The file is downloaded only when play is pressed. On a desktop (light) and a phone (dark). Screenshots go to
// test/out/.
//   python3 build.py
//   node test/anthem-recorded-page.mjs
// It serves public/ itself (with byte ranges, as Hosting does), so the game runs in its local mode (no emulators).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
if (!fs.existsSync(path.join(PUB, 'assets', 'anthems'))) throw new Error('the build has no recorded anthems: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' };
const fetched = [];
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x').pathname;if (/\/assets\/anthems\//.test(u)) fetched.push(u);
  let f = path.join(PUB, decodeURIComponent(u));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  const size = fs.statSync(f).size, type = TYPES[path.extname(f)] || 'application/octet-stream', m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
  if (m && (m[1] || m[2])) {
    const a = m[1] ? +m[1] : size - +m[2], b = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (a >= size || a > b) { r.writeHead(416, { 'content-range': `bytes */${size}` }).end(); return; }
    r.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 });
    fs.createReadStream(f, { start: a, end: b }).pipe(r);return;
  }
  r.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': size }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch({ args: ['--autoplay-policy=user-gesture-required', '--mute-audio'] });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 10000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }

async function run(theme, viewport, tag) {
  fetched.length = 0;
  const ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: viewport.width < 600 }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /anthem|audio|media/i.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Boomland');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.ANR);
  const G = (f, a) => page.evaluate(f, a);
  const go = async (v, sel) => { await page.evaluate(v => { const S = window.__game.S; S.result = null; S.openIssue = null; S.notifOpen = false; S.view = v; location.hash = '#' + v; window.__game.render(); }, v); return sel ? until(() => page.$(sel)) : true; };
  const audio = () => G(() => { const a = window.EDICTUM_PROBE.ANR().audio(); return a ? { t: a.currentTime, paused: a.paused, src: a.src, d: a.duration } : null; });
  const owner = v => G(v => { window.__game.S.isOwner = v; window.__game.render(); }, v);

  /* a player who is not an admin: nothing offered, and nothing adopted */
  await go('nation', '.overview');
  check(`${tag}: a player who is not an admin is offered no recording`, !await page.$('.an-rec-adm') && !await page.$('[data-an-rec]'));
  await G(() => window.EDICTUM_PROBE.ANR().anRecSet('boomboom'));
  check(`${tag}: and cannot adopt one`, await G(() => !window.__game.S.nation.anthR));

  /* an admin: the recordings on their own card, before any anthem */
  await owner(true);
  check(`${tag}: an admin's own Overview offers the recordings`, !!await go('nation', '#an-card .an-rec-adm [data-an-rec="boomboom"]'));
  check(`${tag}: with the song's name, artist and length`, await G(() => /Diplomatic Boom Boom/.test(document.querySelector('.an-rec-adm').textContent) && /funksymphonies133 · 4:30/.test(document.querySelector('.an-rec-adm').textContent)));
  check(`${tag}: the file is not downloaded before play is pressed`, fetched.length === 0, fetched);

  /* the preview */
  await page.click('.an-rec-adm [data-anp="r:boomboom"]');
  check(`${tag}: the preview plays the recording`, !!await until(async () => { const a = await audio(); return a && !a.paused && a.t > 0.3; }), await audio());
  check(`${tag}: the file is fetched once play is pressed`, fetched.length > 0 && fetched.every(u => /^\/assets\/anthems\/diplomatic-boom-boom\.[0-9a-f]{10}\.mp3$/.test(u)), fetched);
  check(`${tag}: its button shows it plays`, await G(() => document.querySelector('[data-anp="r:boomboom"]').classList.contains('on')));
  await page.click('.an-rec-adm [data-anp="r:boomboom"]');
  check(`${tag}: pressed again, it pauses`, !!await until(async () => { const a = await audio(); return a && a.paused; }) && await G(() => !document.querySelector('[data-anp="r:boomboom"]').classList.contains('on')));

  /* adopted */
  await page.click('[data-an-rec="boomboom"]');
  check(`${tag}: “Make it our anthem” adopts it`, !!await until(() => G(() => (window.__game.S.nation.anthR || {}).id === 'boomboom')));
  check(`${tag}: the nation's anthem is named after it`, await G(() => window.__game.S.nation.anthem === 'Diplomatic Boom Boom'));
  check(`${tag}: the Overview shows the recording with a player`, !!await go('nation', '#an-card.an-card-rec .an-pb'));
  const card = await G(() => { const c = document.querySelector('#an-card'); return { t: c.querySelector('.an-cp-nm').textContent, meta: c.querySelector('.an-meta').textContent, date: /Adopted/.test(c.textContent), ly: !!c.querySelector('.an-lyd'), off: (c.querySelector('[data-an-rec="off"]') || {}).textContent, time: c.querySelector('.an-time').textContent }; });
  check(`${tag}: its name, artist, length, adoption and lyrics`, card.t === 'Diplomatic Boom Boom' && /Recording · funksymphonies133 · 4:30/.test(card.meta) && card.date && card.ly && /0:00 \/ 4:3\d/.test(card.time), card);
  check(`${tag}: and a way back`, card.off === 'Stop using the recording', card);
  check(`${tag}: the top of the Nation page names it, with a play button`, await G(() => { const h = document.querySelector('.hero-an'); return !!h && /Diplomatic Boom Boom/.test(h.textContent) && !!h.querySelector('.an-pb'); }));
  await page.evaluate(() => document.querySelector('#an-card').scrollIntoView({ block: 'center' }));
  await page.click('#an-card .an-pb');
  check(`${tag}: the Overview plays it`, !!await until(async () => { const a = await audio(); return a && !a.paused && a.t > 0.3; }), await audio());
  check(`${tag}: the time runs on the card`, !!await until(() => G(() => /^0:0[1-9] \/ 4:3\d$/.test(document.querySelector('#an-card .an-time').textContent))), await G(() => document.querySelector('#an-card .an-time').textContent));
  check(`${tag}: the button at the top of the page plays with it`, await G(() => document.querySelector('.hero-an .an-pb').classList.contains('on')));
  /* sought: a click halfway along the line */
  const bar = await (await page.$('#an-card .an-prog')).boundingBox();
  await page.mouse.click(bar.x + bar.width / 2, bar.y + bar.height / 2);
  check(`${tag}: a click on the line seeks into the song`, !!await until(async () => { const a = await audio(); return a && a.t > 120 && a.t < 150; }), await audio());
  await (await page.$('#an-card')).screenshot({ path: path.join(OUT, `anthem-recorded-card-${tag}.png`) });
  /* the arrow keys */
  const t0 = (await audio()).t;
  await page.focus('#an-card .an-prog');
  await page.keyboard.press('ArrowLeft');
  check(`${tag}: the left arrow goes back five seconds`, !!await until(async () => { const a = await audio(); return a && a.t < t0 - 2 && a.t > t0 - 8; }), { t0, a: await audio() });
  /* the page left: the music stops */
  await go('customise', '#cz-studios');
  check(`${tag}: leaving the page stops it`, !!await until(async () => { const a = await audio(); return a && a.paused; }) && await G(() => !window.EDICTUM_PROBE.ANR().ANP.id));

  /* as others see it */
  await go('nation', '#an-card');
  await page.click('[data-act="vl-preview"]');
  check(`${tag}: “As others see it” shows the recording with a player`, !!await until(() => G(() => window.__game.S.view === 'visit')) && !!await until(() => page.$('#an-card.an-card-rec .an-pb')));
  check(`${tag}: and nothing to change`, !await page.$('#an-card [data-an-rec]') && !await page.$('.an-rec-adm'));
  await page.screenshot({ path: path.join(OUT, `anthem-recorded-visit-${tag}.png`) });

  /* a reload: it is still the anthem */
  await go('nation', '#an-card');
  await sleep(1500);
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.ANR);
  check(`${tag}: still the anthem after a reload`, await G(() => (window.__game.S.nation.anthR || {}).id === 'boomboom'));

  /* taken off */
  await owner(true);
  await go('nation', '#an-card [data-an-rec="off"]');
  await page.click('#an-card [data-an-rec="off"]');
  check(`${tag}: “Stop using the recording” takes it off`, !!await until(() => G(() => !window.__game.S.nation.anthR)) && await G(() => !window.__game.S.nation.anthem));
  check(`${tag}: and the recordings are offered again`, !!await until(() => page.$('#an-card .an-rec-adm [data-an-rec="boomboom"]')));

  /* a recording made for one nation (Legions at Dawn, for the Roman Empire): this page's nation stands in for it */
  await owner(false);
  fetched.length = 0;
  await G(() => { const R = window.EDICTUM_PROBE.ANR(); R.AN_REC.legions.for = R.myId(); });
  check(`${tag}: made for this nation, it is not in place before a save`, await G(() => !window.__game.S.nation.anthR));
  await G(() => { window.__game.commit(window.__game.clone(window.__game.S.nation)); window.__game.render(); });
  check(`${tag}: the next save makes Legions at Dawn the anthem by itself`, await G(() => (window.__game.S.nation.anthR || {}).id === 'legions' && window.__game.S.nation.anthem === 'Legions at Dawn'));
  check(`${tag}: and the player is told`, !!await until(() => G(() => /“Legions at Dawn” is now the national anthem of Boomland/.test(document.body.textContent))));
  check(`${tag}: the Overview shows it with a player`, !!await go('nation', '#an-card.an-card-rec .an-pb'));
  const rc = await G(() => { const c = document.querySelector('#an-card'); return { t: c.querySelector('.an-cp-nm').textContent, meta: c.querySelector('.an-meta').textContent, ly: /All of Rome in one cry/.test(c.textContent), off: (c.querySelector('[data-an-rec="off"]') || {}).textContent }; });
  check(`${tag}: its name, artist, length, lyrics and the way back`, rc.t === 'Legions at Dawn' && /funksymphonies133 · 3:05/.test(rc.meta) && rc.ly && rc.off === 'Stop using the recording', rc);
  check(`${tag}: the top of the Nation page names it`, await G(() => /Legions at Dawn/.test((document.querySelector('.hero-an') || {}).textContent || '')));
  await page.evaluate(() => document.querySelector('#an-card').scrollIntoView({ block: 'center' }));
  await page.click('#an-card .an-pb');
  check(`${tag}: it plays`, !!await until(async () => { const a = await audio(); return a && !a.paused && a.t > 0.3 && /legions-at-dawn/.test(a.src); }), await audio());
  check(`${tag}: from its own file`, fetched.length > 0 && fetched.every(u => /^\/assets\/anthems\/legions-at-dawn\.[0-9a-f]{10}\.mp3$/.test(u)), fetched);
  await (await page.$('#an-card')).screenshot({ path: path.join(OUT, `anthem-recorded-legions-${tag}.png`) });
  await page.click('#an-card [data-an-rec="off"]');
  check(`${tag}: taken off, it is remembered`, !!await until(() => G(() => !window.__game.S.nation.anthR && JSON.stringify(window.__game.S.nation.anthRX) === '["legions"]')));
  await G(() => { window.__game.commit(window.__game.clone(window.__game.S.nation)); window.__game.render(); });
  check(`${tag}: and not put back at the next save`, await G(() => !window.__game.S.nation.anthR));
  check(`${tag}: the card offers it again, made for this nation, and not the admin's recording`, !!await until(() => page.$('#an-card .an-rec-adm [data-an-rec="legions"]')) && !await page.$('[data-an-rec="boomboom"]') && await G(() => /Recorded for your nation/.test(document.querySelector('.an-rec-adm').textContent)));
  await page.click('#an-card [data-an-rec="legions"]');
  check(`${tag}: “Make it our anthem” adopts it again`, !!await until(() => G(() => (window.__game.S.nation.anthR || {}).id === 'legions' && !window.__game.S.nation.anthRX)));
  await page.click('#an-card [data-an-rec="off"]');
  await until(() => G(() => !window.__game.S.nation.anthR));
  await sleep(1500);
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.ANR);
  check(`${tag}: what was taken off is kept through a reload`, await G(() => !window.__game.S.nation.anthR && JSON.stringify(window.__game.S.nation.anthRX) === '["legions"]'));

  check(`${tag}: no errors on the page`, errors.length === 0, errors);
  await ctx.close();
}

try {
  await run('light', { width: 1360, height: 900 }, 'desktop');
  await run('dark', { width: 390, height: 844 }, 'phone');
} finally { await browser.close(); server.close(); }
console.log(failed ? `\n${failed} check(s) failed` : '\nall recorded anthem checks passed');
process.exit(failed ? 1 : 0);
