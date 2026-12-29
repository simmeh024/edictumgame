// Nobody United, Act I, in a browser (docs/nobody-united.md): the first letter comes at 1,100 enacted edicts, is read and
// answered on the desk, brings its land and its pieces; the shirt is chosen at letter 5, on the story's page too; after
// letter 8 it lies in a case in the office, in every room; nothing is wider than a phone.
//   python3 build.py && node test/nobody-united.mjs
// It serves public/ itself (the game's local mode, no emulators). Screenshots go to test/out/ (nobody-*.png).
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

/* an established nation with a second city, Willow Street finished, and one enacted edict short of the first letter */
async function start(tag, { vp, theme, pre = 'Republic' }) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: theme, hasTouch: vp.width < 700, isMobile: vp.width < 700 }), page = await ctx.newPage(), errors = [], files = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', q => { const m = /story-nu\./.exec(q.url()); if (m) files.push(q.url()); });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_GUIDE_OFF = true; window.EDICTUM_NO_CRISIS = true; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Norvheim'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.NU);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(400);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  await page.evaluate(pre => {
    const G = window.__game, n = G.clone(G.S.nation), now = Date.now();
    delete n.onb; n.founded = now - 90 * 864e5; n.pop = 90; n.popAt = now; n.dec = 1099; n.freq = 30; n.pretitle = pre; n.sport = 'bell ringing'; n.inbox = []; n.issueClock = now;
    n.ws = { v: 1, e: 1099, c: Array.from({ length: 24 }, () => ({ o: 0, f: 'rep', b: '111', t: 1, x: '', n: '' })), x: {}, d: 1, n2: 1, n3: 1 };
    G.commit(n); location.hash = '#edicts';
  }, pre);
  await until(() => page.evaluate(() => window.__game.S.view === 'issues'));
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  /* e more enacted edicts, and one arrival slot of the clock */
  const slot = e => page.evaluate(e => {
    const G = window.__game, N = window.EDICTUM_PROBE.NU(), n = G.clone(G.S.nation), now = Date.now(); if (e) n.ws.e += e; n.inbox = []; n.issueClock = now; const x = N.nextEntry(n); if (/^nu-/.test(x.id)) n.inbox.push(x);
    G.commit(n); G.S.openIssue = null; G.S.result = null; location.hash = '#edicts'; G.render(); return n.inbox.map(x => x.id).join();
  }, e);
  return { ctx, page, errors, files, tag, slot, txt: s => page.evaluate(q => (document.querySelector(q) || {}).innerText || '', s),
    fits: async what => check(`${tag}: ${what} is no wider than the screen`, await until(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 3000)/* the seal on a decision lands from beyond the edge */, await page.evaluate(() => document.documentElement.scrollWidth)),
    shot: async (name, sel) => sel ? page.locator(sel).first().screenshot({ path: path.join(OUT, `nobody-${tag}-${name}.png`) }) : page.screenshot({ path: path.join(OUT, `nobody-${tag}-${name}.png`), fullPage: true }) };
}
const ROOMS = ['oval', 'throne', 'glass', 'bunker', 'squat', 'board', 'committee', 'gilded', 'atrium', 'parlour', 'patriarch', 'circle', 'sanctum'];

async function play(tag, opt) {
  const X = await start(tag, opt), { page, slot } = X, phone = opt.vp.width < 700, land = () => page.evaluate(() => window.__game.S.nation.nul || 0);
  check(`${tag}: no letter one edict too early, and no word of the story`, await slot(0) === '' && await page.evaluate(() => !window.EDICTUM_PROBE.EST || !document.body.innerText.includes('Nobody United')));
  check(`${tag}: the letters’ text is not loaded before there is a letter`, X.files.length === 0, X.files);
  check(`${tag}: the first letter comes at 1,100 enacted edicts`, await slot(1) === 'nu-1');
  await until(async () => /Struck Off/.test(await X.txt('.issue-item [data-id="nu-1"]')));
  check(`${tag}: on the desk it says who writes`, (phone || /Citizen story · Letter I of VIII/i.test(await X.txt('main'))) && /From Ignatius Birdwood, Nobody United/i.test(await X.txt('main')), (await X.txt('main')).slice(0, 700));
  await X.fits('the desk'); await X.shot('desk');
  const vote = async () => {
    await page.evaluate(() => { document.querySelector('.issue-item [data-id^="nu-"]').click(); }); await until(() => page.$('.nu-letter')); await sleep(250);
  };
  const say = async o => { await page.evaluate(o => { document.querySelector(`.opt [data-act="answer"][data-o="${o}"]`).click(); }, o); await until(() => page.$('.nu-out')); await sleep(150); };
  await vote(); const L = await X.txt('.nu-letter');
  check(`${tag}: the letter reads as a letter`, /^Nobody United/.test(L) && /Dear /.test(L) && /bell ringing club of/.test(L) && /Ignatius Birdwood/.test(L) && !/[{}|~]/.test(L), L.slice(0, 400));
  await X.fits('the letter'); await X.shot('letter1');
  await say(1); check(`${tag}: what came of it, and when the next one comes`, /The next letter comes at 1,175 enacted edicts/.test(await X.txt('.nu-out')) && await land() === 3, await X.txt('.nu-out')); await X.fits('the decision'); await X.shot('result1');
  const A = [1, 1, 0, 1, 0, 1, 0, 0], AT = [1100, 1175, 1225, 1275, 1325, 1375, 1425, 1475];
  for (let k = 1; k < 8; k++) {
    await slot(AT[k] - AT[k - 1]); await until(() => page.$(`.issue-item [data-id="nu-${k + 1}"]`)); await vote();
    const t = await X.txt('.nu-letter'); if (/[{}|~]|undefined/.test(t) || !/Your ruling: /.test(await X.txt('.ws-recap'))) check(`${tag}: letter ${k + 1}`, false, t.slice(0, 300));
    if (k === 5) check(`${tag}: from letter 6 on the shirt is pinned to the letter`, await page.evaluate(() => !!document.querySelector('.nu-pin .nu-shirt')));
    await X.fits(`letter ${k + 1}`); if (k === 5 || k === 7) await X.shot(`letter${k + 1}`);
    if (k === 4) { /* the shirt: each motion shows the one it brings, and the player changes theirs before the vote (docs/edict-colours.md) */
      const o = A[4], S = `.edc[data-edc-o="${o}"]`;
      check(`${tag}: letter 5 shows a shirt under each motion`, await page.evaluate(() => [...document.querySelectorAll('.opt .edc .edc-pic svg')].filter(s => s.querySelector('.a') && s.querySelector('.b')).length === 3));
      await page.click(`${S} .edc-now[data-s="0"]`); await until(() => page.$(`${S} .edc-s`)); await page.click(`${S} .edc-s[data-c="#6B3FA0"]`); await page.click(`${S} [data-p="hoops"]`);
      await until(() => page.$(`${S} [data-p="hoops"][aria-pressed="true"]`)); await X.fits('the shirt'); await X.shot('shirt', S);
    }
    await say(A[k]);
    if (k === 4) { const s = await page.evaluate(() => window.__game.S.nation.nu.sh); check(`${tag}: and keeps what was chosen`, s && s.p === 'hoops' && s.a.toUpperCase() === '#6B3FA0' && await page.evaluate(() => !!document.querySelector('.edc-done .edc-pic .b')), s); await X.fits('the shirt, decided'); await X.shot('result5'); }
  }
  check(`${tag}: Act I ends with 24 land credits`, await land() === 24 && /That ends Act I/.test(await X.txt('.nu-out')), await X.txt('.nu-out')); await X.shot('result8');
  check(`${tag}: and its three pieces`, await page.evaluate(() => { const G = window.__game, n = G.S.nation; return n.nu.c.length === 8 && n.nus && n.nus.p === 'hoops'; }));
  await page.evaluate(() => { location.hash = '#stories/nobody'; }); await until(() => page.$('.est-page')); await sleep(200); const P = await X.txt('.est-page');
  check(`${tag}: the story has a page with its eight letters and the shirt`, /Nobody United/.test(P) && /The Last Day/.test(P) && /That was Act I/.test(P) && await page.evaluate(() => !!document.querySelector('.est-page .nu-kit') || !!document.querySelector('.nu-kit')), P.slice(0, 500));
  await X.fits('the story’s page'); await X.shot('story');
  await page.evaluate(() => { location.hash = '#stories'; }); await until(() => page.$('.est-rows')); await X.shot('stories');
  /* the office: its case in the room, and its owner's way to put it away */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); n.ofc = { r: 'oval', t: Date.now() - 864e5 }; G.commit(n); G.render(); location.hash = '#nation'; });
  await until(() => page.$('#ofc-card .ofc-pic-b')); check(`${tag}: the case stands in the office on the Nation page`, await until(() => page.$('#ofc-card .nu-case svg')));
  await page.evaluate(() => document.querySelector('#ofc-card .ofc-pic-b').click()); await until(() => page.$('#ofc-dlg [data-ofc="open"]')); await page.evaluate(() => document.querySelector('#ofc-dlg [data-ofc="open"]').click()); await until(() => page.$('[data-nuo]')); await sleep(900);
  await page.screenshot({ path: path.join(OUT, `nobody-${tag}-office.png`) });
  check(`${tag}: and says whose shirt it is`, /The shirt in the glass case is that of Nobody United/.test(await X.txt('#ofc-st .ofc-side')), await X.txt('#ofc-st .ofc-side'));
  const away = () => page.evaluate(() => { document.querySelector('[data-nuo]').click(); return [window.__game.S.nation.nus.h || 0, !!document.querySelector('#ofc-st .nu-case'), document.querySelector('[data-nuo]').textContent]; });
  const a1 = await away(), a2 = await away(); check(`${tag}: the player can put it away and show it again`, a1.join() === '1,false,Show the shirt' && a2.join() === '0,true,Put the shirt away', [a1, a2]);
  await page.keyboard.press('Escape');
  if (!phone) {
    /* every room at once, Gerald's cloud with it, and the other two pieces: for a person to look at */
    const lost = await page.evaluate(rooms => {
      const G = window.__game, N = window.EDICTUM_PROBE.NU(), n = G.clone(G.S.nation); n.gr = { s: 10, t: Date.now(), o: '0101010101' }; const d = document.createElement('div'); d.id = 'nu-rooms'; d.style.cssText = 'position:absolute;inset:0 0 auto 0;z-index:9999;background:#222;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px';
      d.innerHTML = rooms.map(r => { n.ofc = { r, t: 1 }; return `<div data-r="${r}">${N.ofcPic(n, 'me', r, 'day', '').replace(/loading="lazy"/g, '')}</div>`; }).join('') + `<div><svg viewBox="0 0 300 200" width="600">${'#0f6b74,#F2E3B3'.split(',').map((c, i) => `<rect x="${i * 150}" width="150" height="200" fill="${c}"/>` + N.czEmblemSVG('e-whistle', 75 + i * 150, 100, 55, i ? '#7A1F2B' : '#fff')).join('')}</svg></div>`;
      document.body.appendChild(d); return rooms.filter(r => !d.querySelector(`[data-r="${r}"] .nu-case`));
    }, ROOMS);
    check(`${tag}: and it has a place in each of the thirteen rooms`, lost.length === 0, lost); await page.evaluate(() => Promise.all([...document.querySelectorAll('#nu-rooms img')].map(i => { i.decoding = 'sync'; return i.decode().catch(() => {}); }))); await sleep(800);
    await page.locator('#nu-rooms').screenshot({ path: path.join(OUT, 'nobody-rooms.png') }); await page.evaluate(() => document.getElementById('nu-rooms').remove());
  }
  /* Customise has the pieces, and the player can fly them */
  await page.evaluate(() => { location.hash = '#customise/flag'; }); await until(() => page.evaluate(() => window.__game.S.view === 'customise')); await sleep(600);
  await X.fits('Customise'); await X.shot('customise');
  check(`${tag}: no page errors`, !X.errors.length, X.errors); return X;
}
const done = await Promise.allSettled([
  play('desktop', { vp: { width: 1280, height: 900 }, theme: 'dark' }).then(X => X.ctx.close()),
  play('phone', { vp: { width: 390, height: 844 }, theme: 'light', pre: 'Kingdom' }).then(X => X.ctx.close())]);
for (const d of done) if (d.status === 'rejected') { failed++; console.log('FAIL the run stopped ::', String(d.reason && d.reason.stack || d.reason).slice(0, 1200)); }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
