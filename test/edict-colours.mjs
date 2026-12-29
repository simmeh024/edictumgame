// An edict that asks for a colour, in a browser (docs/edict-colours.md): the swatches under the motion, a colour of one's own,
// two colours, the vote, what is written down and shown afterwards; then every motion that asks, voted for once.
//   python3 build.py && node test/edict-colours.mjs
// It serves public/ itself (the game's local mode, no emulators). Screenshots go to test/out/ (edcol-*.png).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { vote } from './vote.mjs';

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
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();

const SCENES = ['jve-i-bus-route', 'ecn-cement-town', 'community-paint', 'jve-abattoir-cold-store', 'jve-v-bridge-paint', 'rob-mech-1', 'w2-navy', 'arena-awning']; // pictures of these are kept, to look at
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 9000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(100); } }

async function play(tag, { vp, theme, all }) {
  const phone = vp.width < 700, ctx = await browser.newContext({ viewport: vp, colorScheme: theme, hasTouch: phone, isMobile: phone }), page = await ctx.newPage(), errors = [], art = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', q => { if (/edcart/.test(q.url())) art.push(q.url()); });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_GUIDE_OFF = true; window.EDICTUM_NO_CRISIS = true; });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.fill('#d-name', 'Norvheim'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.EDC);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(400);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  await until(() => page.evaluate(() => /parliament/.test(window.EDICTUM_PROBE.EDC().ISSUE_BY_ID['gov-devolution'].o[1].t)));
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  /* these edicts on the desk, and nothing else; opens the first */
  const desk = (...ids) => page.evaluate(ids => {
    const G = window.__game, n = G.clone(G.S.nation), now = Date.now(); delete n.onb; n.founded = Math.min(n.founded, now - 40 * 864e5); n.pop = 48; n.popAt = now; n.dec = Math.max(n.dec || 0, 300); n.freq = 1440; n.issueClock = now; n.chain = [];
    n.inbox = ids.map((id, i) => ({ id, at: now - 6e5 - i, read: 1 })); G.commit(n); G.S.result = null; G.S.openIssue = null; location.hash = '#edicts'; G.render();
  }, ids).then(() => until(() => page.evaluate(id => { const b = window.__game.S.view === 'issues' && document.querySelector(`.issue-item [data-id="${id}"]`); if (b) b.click(); return !!b; }, ids[0]))).then(() => until(() => page.$('.paper.edict .opt')));
  const txt = s => page.evaluate(q => (document.querySelector(q) || {}).innerText || '', s), rec = () => page.evaluate(() => window.__game.S.nation.answered.at(-1));
  const fits = async what => check(`${tag}: ${what} is no wider than the screen`, await until(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 3000), await page.evaluate(() => document.documentElement.scrollWidth));
  const shot = (name, sel) => sel ? page.locator(sel).first().screenshot({ path: path.join(OUT, `edcol-${tag}-${name}.png`) }) : page.screenshot({ path: path.join(OUT, `edcol-${tag}-${name}.png`), fullPage: true });
  const fill = s => page.evaluate(q => getComputedStyle(document.querySelector(q)).fill, s);

  /* one colour: the swatches are out from the start */
  await desk('gov-devolution'); check(`${tag}: the drawings come with the first edict that asks`, await until(() => page.$('.edc-pic .a')) && art.length === 1, art);
  check(`${tag}: one motion asks, under its own words, with a colour chosen already`, await page.evaluate(() => { const L = [...document.querySelectorAll('.edc')]; return L.length === 1 && L[0].closest('.opt').querySelector('[data-act="answer"]').dataset.o === '1'; }) && await txt('.edc-w') === 'bottle green' && /which colour should every bench be\?/i.test(await txt('.edc-q')), await txt('.edc'));
  check(`${tag}: the bench is drawn in it`, await fill('.edc-pic .a') === 'rgb(29, 90, 60)', await fill('.edc-pic .a'));
  const size = () => page.evaluate(() => [...document.querySelectorAll('.edc-s')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), b.getAttribute('aria-label') || b.querySelector('input').getAttribute('aria-label')]; })), sw = await size(), big = phone ? 40 : 36;
  check(`${tag}: a dozen swatches or more, the flag's own among them, each big enough for a ${phone ? 'thumb' : 'mouse'} and with a name`, sw.length >= 13 && sw.every(x => x[0] >= big && x[1] >= big && x[2]) && sw.some(x => /from your flag/.test(x[2])), sw);
  if (phone) { await page.setViewportSize({ width: 900, height: 1100 }); await sleep(200); check(`${tag}: and for a thumb on a tablet too`, (await size()).every(x => x[0] >= 40 && x[1] >= 40), await size()); await page.setViewportSize(vp); await sleep(200); }
  await page.click('.edc-s[aria-label="marmalade orange"]'); await until(async () => await txt('.edc-w') === 'marmalade orange');
  check(`${tag}: a press is all it takes, and no vote`, await txt('.edc-w') === 'marmalade orange' && await fill('.edc-pic .a') === 'rgb(234, 132, 32)' && await page.evaluate(() => document.querySelectorAll('.edc-s[aria-pressed="true"]').length === 1 && document.activeElement.getAttribute('aria-label') === 'marmalade orange' && !window.__game.S.result));
  check(`${tag}: its motion is marked${phone ? ', and the bar is ready to vote for it' : ''}`, await page.evaluate(ph => { const li = document.querySelector('.opt.is-picked'); return !!li && !!li.querySelector('.edc') && (!ph || !!document.querySelector('.ed-bar [data-act="answer"][data-o="1"]')); }, phone), await txt('.ed-bar'));
  await fits('the edict'); await shot('one'); await shot('one-box', '.edc');
  const own = (v, last) => page.evaluate(([v, last]) => { const i = document.querySelector('.edc-own input'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); if (last) i.dispatchEvent(new Event('change', { bubbles: true })); }, [v, last]);
  await own('#7f2a60'); check(`${tag}: a colour of one's own is followed while it is looked for`, await txt('.edc-w') === 'plum' && await fill('.edc-pic .a') === 'rgb(127, 42, 96)', await txt('.edc-w'));
  await own('#12805f', true); check(`${tag}: and kept, under the nearest name`, /green|teal/.test(await txt('.edc-w')) && await page.evaluate(() => document.querySelector('.edc-own').classList.contains('on')), await txt('.edc-w')); const word = await txt('.edc-w');
  await vote(page, 'gov-devolution', 1); await until(() => page.$('.edc-done'));
  let r = await rec(); check(`${tag}: the outcome names it, and the decision keeps it`, r.fx.includes(`every park bench is ${word},`) && r.k && r.k.join() === '#12805F' && (await txt('.result-fx')).includes(word), r);
  check(`${tag}: and shows the bench in it`, await fill('.edc-done .a') === 'rgb(18, 128, 95)' && (await txt('.edc-done')).includes(word)); await fits('the decision'); await shot('one-done');

  /* two colours */
  await desk('fwk-wrong-colours'); check(`${tag}: two motions ask, and no swatch is out yet`, await page.evaluate(() => document.querySelectorAll('.edc').length === 2 && !document.querySelector('.edc-s') && document.querySelectorAll('.edc-now').length === 4));
  await page.click('.edc[data-edc-o="0"] .edc-now[data-s="1"]'); await until(() => page.$('.edc-s')); await page.click('.edc-s[aria-label="custard yellow"]');
  await until(async () => /custard/.test(await txt('.edc[data-edc-o="0"]'))); check(`${tag}: the second colour is chosen by itself`, await page.evaluate(() => [...document.querySelectorAll('.edc[data-edc-o="0"] .edc-w')].map(x => x.textContent).join()) === 'post-box red,custard yellow', await txt('.edc[data-edc-o="0"]')); check(`${tag}: “Change” and “Done” stay on one line`, await page.evaluate(() => [...document.querySelectorAll('.edc-ch')].every(x => x.getClientRects().length === 1 && x.offsetHeight < 30))); await fits('two colours'); await shot('two');
  if (!phone) { await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('1'); await page.keyboard.press('1'); } else await vote(page, 'fwk-wrong-colours', 0);
  await until(() => page.$('.edc-done')); r = await rec(); check(`${tag}: both are in the outcome`, /in post-box red and custard yellow over/.test(r.fx) && r.k.length === 2, r); await shot('two-done');
  await page.evaluate(() => { window.__game.S.result = null; window.__game.render(); }); check(`${tag}: a dot of each colour in the list of the day`, await until(() => page.evaluate(() => document.querySelectorAll('.ed-day .edc-dots .edc-dot').length === 3))); await fits('the desk');
  await page.evaluate(() => { location.hash = '#nation'; }); await until(() => page.evaluate(() => { const b = document.querySelector('#nv-tab-laws'); if (b) b.click(); return !!b; })); check(`${tag}: and beside the law on the nation's page`, await until(() => page.evaluate(() => document.querySelectorAll('.legis .edc-dot').length === 3)), await page.evaluate(() => document.querySelectorAll('.legis .edc-dot').length));

  /* an edict that does not ask is as it was; a veto of one that does writes nothing down */
  await desk('robots'); check(`${tag}: an edict that asks nothing has no question`, !(await page.$('.edc')));
  await desk('dress-code'); await page.evaluate(() => { document.querySelector('.paper.edict .issue-foot [data-act="dismiss"]').click(); }); await until(async () => (await rec()).id === 'dress-code'); check(`${tag}: a veto keeps no colour`, (await rec()).k === undefined);

  if (all) { /* every motion that asks, voted for as it stands */
    const L = await page.evaluate(() => window.EDICTUM_PROBE.EDC().ISSUES.flatMap(is => is.o.map((o, i) => o.hue && !/^nu-/.test(is.id) ? [is.id, i, Array.isArray(o.hue.q)] : null).filter(Boolean))), bad = [];
    for (const [id, o, two] of L) {
      await desk(id); const w = await page.evaluate(o => [...document.querySelectorAll(`.edc[data-edc-o="${o}"] .edc-w`)].map(x => x.textContent), o), pic = await page.evaluate(o => { const s = document.querySelector(`.edc[data-edc-o="${o}"] .edc-pic svg`); return !!s && s.childElementCount > 0; }, o); if (SCENES.includes(id)) await shot(`scene-${id}-${o}`, `.edc[data-edc-o="${o}"]`);
      await page.evaluate(o => { document.querySelector(`.paper.edict .opt [data-act="answer"][data-o="${o}"]`).click(); }, o); const ok = await until(() => page.$('.edc-done'), 4000), a = await rec();
      if (!ok || !pic || w.length !== (two ? 2 : 1) || a.id !== id || a.o !== o || !w.every(x => a.fx.includes(x)) || /\{HUE/.test(a.fx) || !a.k || a.k.length !== w.length) bad.push([id, o, w, pic, a]);
    }
    check(`${tag}: every one of the ${L.length} motions that ask for a colour can be voted for`, L.length >= 30 && !bad.length, bad);
    const k = await page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return window.__game.S.nation.answered.at(-1).k; }); await sleep(600); await page.reload();
    check(`${tag}: and is still there after a reload`, await until(() => page.evaluate(k => { const a = window.__game.S.nation.answered.at(-1); return a.k && a.k.join() === k; }, k.join()), 15000));
  }
  check(`${tag}: no error on the page`, !errors.length, errors); await ctx.close();
}
await Promise.all([play('desktop', { vp: { width: 1280, height: 900 }, theme: 'dark', all: true }), play('phone', { vp: { width: 390, height: 844 }, theme: 'light' })]);
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all good'); process.exit(failed ? 1 : 0);
