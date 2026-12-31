import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });

/* public/ as Hosting would serve it, without the Firebase config, so the game starts in its local mode */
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* The Script Studio's second half (31 December 2026, docs/script-studio.md): one letter drawn again or locked, the finer
   pen, inks of the nation's own, alphabets kept and compared, the places beyond the first four, the script writing itself,
   the Codebreaker and the scripts of the past. The first half is script-studio.mjs. */
const S = (f, a) => page.evaluate(f, a), G = f => page.evaluate(`(()=>{const g=window.__game,X=g.SCR(),Y=window.EDICTUM_PROBE.script2(),D=Y.SCS.d;return (${f})(g,X,Y,D);})()`);
const shot = (n, o) => page.screenshot({ path: path.join(OUT, 'script2-' + n + '.png'), ...(o || {}) });
await page.emulateMedia({ colorScheme: 'dark' });
await page.goto(BASE);
await page.fill('#d-name', 'Port Alder');
await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 60000 });
await S(() => { const g = window.__game, m = g.clone(g.S.nation); m.motto = 'Steady as the Tide'; m.ruler = 'Ada Brook'; m.founded = Date.now() - 40 * 864e5; m.scr = { s: 4242, f: 'wedge' }; g.commit(m); const m2 = g.clone(g.S.nation); m2.scrT = Date.now() - 20 * 864e5; g.commit(m2); g.render(); const b = [...document.querySelectorAll('button')].find(b => /Settle by the sea/.test(b.textContent)); if (b) b.click(); });
check('the capital is founded', await until(() => S(() => (window.__game.S.nation.cities || []).length === 1), 15000)); await sleep(1500);
await S(() => { location.hash = '#nation'; });

/* the card on the nation page: it writes itself */
check('the script card offers “Watch it written”', await until(() => S(() => !!document.querySelector('#scr-card [data-scr-play]')), 15000));
const plain0 = await S(() => document.querySelector('#scr-card [data-scw] .scr-l').innerHTML);
await page.click('#scr-card [data-scr-play]');
check('it is written stroke by stroke', await until(() => S(() => !!document.querySelector('#scr-card [data-scw] .scr-l mask')), 20000));
await sleep(500); await shot('writing');
check('and stands there as before once it is done', await until(() => S(h => document.querySelector('#scr-card [data-scw] .scr-l').innerHTML === h, plain0), 15000));

/* one letter drawn again, locked */
await page.click('#scr-card [data-scs="open"]');
check('the Studio opens', await until(() => S(() => !!document.querySelector('#sc-st .scs-key .scr-k')), 20000));
const L = c => G(`(g,X,Y,D)=>{const s=X.scrSet?X.scrSet(D):null,i='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.indexOf('${c}');return X.scrSVG({...D,cp:0},'${c}',{label:''});}`);
const K0 = await L('K'), M0 = await L('M');
await page.click('#sc-st .scs-key [data-scs="ed"][data-v="K"]');
await page.click('#scs-again');
const K1 = await L('K');
check('Redraw it gives K another sign and leaves the others', K1 !== K0 && (await L('M')) === M0);
await page.click('#scs-lock');
check('K is locked', await until(() => S(() => document.querySelector('#scs-lock').getAttribute('aria-pressed') === 'true')));
await page.click('#sc-st [data-scs="done"]');
await page.click('#sc-st [data-scs="new"]');
check('New letters changes M and keeps the locked K', (await L('K')) === K1 && (await L('M')) !== M0);
await page.click('#sc-st [data-scs="tab"][data-v="style"]');
await page.click('#sc-st .scs-fam[data-v="ang"]');
check('another family keeps it too', (await L('K')) === K1);
await page.click('#sc-st [data-scs="undo"]');

/* the finer pen */
await page.click('#sc-st [data-scs="tab"][data-v="pen"]');
const set = async (f, v) => { await page.click(`#sc-st [data-scs="set"][data-f="${f}"][data-v="${v}"]`); await sleep(60); }, at = k => G(`(g,X,Y,D)=>D['${k}']`);
await set('ct', '2'); await set('rd', '3'); await set('cp', '1'); await set('nm', 'rods'); await set('jn', 'foot'); await set('fx', 'bleed');
for (const [k, v] of [['ht', '115'], ['gp', '3']]) await S(([k, v]) => { const r = document.getElementById('scs-' + k); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, [k, v]);
check('contrast, turns, first letters, numerals, joins, ink effect, height and spacing', JSON.stringify([await at('ct'), await at('rd'), await at('cp'), await at('nm'), await at('jn'), await at('fx'), await at('ht'), await at('gp')]) === '[2,3,1,"rods","foot","bleed",115,3]', JSON.stringify(await G('(g,X,Y,D)=>D')));
await S(() => { const r = document.getElementById('scs-ink'); r.value = '#3a6b2f'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
check('an ink of its own colour', (await at('ink')) === '#3a6b2f');
await shot('pen');

/* every place at once, each view */
await page.click('#sc-st [data-scs="on-all"]');
check('Everywhere turns all eleven places on', (await G('(g,X,Y,D)=>D.on.length')) === 11);
const see = {};
for (const v of ['coin', 'note', 'pass', 'town', 'letter', 'title']) {
  await page.click(`#sc-st .scs-use[data-v="${v}"]`); await sleep(250);
  see[v] = await until(() => S(v => { const c = document.getElementById('scs-cv'), n = c.querySelectorAll('path').length; return v === 'pass' ? !!c.querySelector('img.scs-pass:not(.old)') : n > 4; }, v), 15000); await shot('see-' + v);
}
check('coin, banknote, identity card, map and towns, letter and page each draw', Object.values(see).every(Boolean), JSON.stringify(see));
check('the cards below carry small drawings of their own', await until(() => S(() => [...document.querySelectorAll('#sc-st .scs-use')].every(b => b.querySelector('svg,canvas,img'))), 15000));

/* alphabets kept, compared, and opened again */
await page.click('#sc-st [data-scs="tab"][data-v="kept"]');
await page.fill('#scs-knm', 'Harbour hand');
await page.click('#sc-st [data-scs="keep"]');
check('the alphabet is kept and stands beside the one in use', await until(() => S(() => (window.__game.S.nation.scrV || []).length === 1 && window.__game.S.nation.scrV[0].nm === 'Harbour hand' && /Harbour hand/.test(document.getElementById('scs-cv').textContent))));
await shot('side-by-side');
const was = await L('A');
await page.click('#sc-st [data-scs="new"]');
check('new letters leave the kept one alone', (await L('A')) !== was && await S(() => window.__game.S.nation.scrV.length === 1));
await page.click('#scs-right [data-scs="take"]');
check('“Work on this one” brings it back', (await L('A')) === was);
await page.click('#scs-save');
check('saved: the script it replaced goes to the museum', await until(() => S(() => { const n = window.__game.S.nation; return n.scr && n.scr.nm === 'rods' && n.scr.on.length === 11 && n.scrH && n.scrH.length === 2 && n.scrH[1].c.s === 4242; })), JSON.stringify(await S(() => [window.__game.S.nation.scr, window.__game.S.nation.scrH])));
await page.setViewportSize({ width: 390, height: 844 }); await sleep(400);
const ph = await S(() => { const e = document.getElementById('sc-st'), s = document.getElementById('scs-strip'); return { w: e.scrollWidth, vw: innerWidth, strip: s && getComputedStyle(s).display !== 'none', order: ['scs-bar', 'scs-film', 'scs-stage', 'scs-right', 'scs-left'].map(i => Math.round(document.getElementById(i).getBoundingClientRect().top)) }; });
check('on a phone: no sideways scroll, the name stays in sight, tools under the stage', ph.w <= ph.vw + 1 && ph.strip && ph.order.every((v, i) => !i || v >= ph.order[i - 1]), JSON.stringify(ph));
await shot('phone'); await S(() => { document.getElementById('sc-st').scrollTop = 900; }); await sleep(150); await shot('phone-tools');
await page.setViewportSize({ width: 1280, height: 900 });
await page.keyboard.press('Escape');

/* where it shows */
await S(() => { location.hash = '#nation/honours'; });
await until(() => S(() => { const b = [...document.querySelectorAll('button,a')].find(b => /See notes and coins up close/.test(b.textContent)); if (b) b.click(); return !!b; }), 15000);
check('the coin has the name round its foot', await until(() => S(() => { const n = window.__game.S.nation; return [...document.querySelectorAll('svg.cu-coin g > title')].some(t => t.textContent === n.name && t.parentElement.querySelectorAll('path').length); }), 15000));
await sleep(600); await shot('coins'); await page.keyboard.press('Escape'); await sleep(300);
await S(() => { location.hash = '#cities'; });
check('the city’s name plate', await until(() => S(() => !!document.querySelector('.cx-terrain-title .scr-plate svg')), 15000)); await sleep(700); await shot('city');
await S(() => { const g = window.__game, m = g.clone(g.S.nation); m.flag = Object.assign({}, m.flag, { tx: 'Alder', tf: 'scr', tc: '#101418', ts: window.EDICTUM_PROBE.script2().scrForFlag(m.scr, 'Alder') }); g.commit(m); location.hash = '#nation'; });
check('the words on the flag stand in the script', await until(() => S(() => { const f = window.__game.S.nation.flag; return f.tf === 'scr' && !!f.ts && document.querySelectorAll('svg[viewBox="0 0 300 200"] .scr-in path').length > 0; }), 10000)); await sleep(500); await shot('nation');
await S(() => { location.hash = '#map'; }); await sleep(2500);
for (let i = 0; i < 7; i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '+' && b.offsetParent); if (b) b.click(); }); await sleep(350); }
await sleep(900); await shot('map');
check('close up, the capital has its name in the script under its label', await until(() => S(() => [...document.querySelectorAll('canvas')].some(c => c._cp && c._cp.scr > 0)), 8000));
await S(() => { location.hash = '#issues'; });
await until(() => S(() => !!document.querySelector('.issue-card')), 15000); await S(() => document.querySelector('.issue-card').click());
check('an edict has its title in the script over it', await until(() => S(() => !!document.querySelector('.scr-plate + h1.h1')), 10000)); await sleep(400); await shot('edict');

/* the museum's Gallery of Leaders */
check('the museum shows the scripts of the nation', /Scripts of Port Alder/.test(await G('(g,X,Y)=>Y.scrHistHTML({n:g.S.nation})')));

/* another nation's cipher */
const other = await S(() => { const x = window.__game.allNations().find(y => !y.me && y.n && (y.n.motto || '').length > 12) || window.__game.allNations().find(y => !y.me); return x && x.id; });
await S(id => { location.hash = '#visit/' + encodeURIComponent(id); }, other);
check('another nation’s page offers to break its cipher', await until(() => S(() => !!document.querySelector('#scr-card [data-cbk="open"]')), 15000));
await page.click('#scr-card [data-cbk="open"]');
check('the Codebreaker opens with two lines in their signs', await until(() => S(() => document.querySelectorAll('#cb-st .cbk-l').length === 2 && document.querySelectorAll('#cb-st .cbk-c svg').length > 20), 20000));
await shot('cipher');
const q = () => S(() => { const q = window.EDICTUM_PROBE.script2().CBK.q, M = window.EDICTUM_PROBE.script2().code(); return q && { left: q.left, given: Object.keys(q.given).length, won: q.won || '', todo: M.signs(q).filter(s => q.g[s] !== q.plain(s)).map(s => [s, q.plain(s)]) }; });
await page.click('#cbk-hint'); let Q = await q();
check('the clerks give a letter', Q.left === 2 && Q.given === 1, JSON.stringify(Q));
const [s0, a0] = Q.todo[0], bad = Q.todo[1][1];
await page.click(`#cb-st .cbk-c[data-v="${s0}"]`); await page.keyboard.press(bad.toLowerCase());
check('a typed letter stands under every same sign', await S(([s, c]) => [...document.querySelectorAll(`#cb-st .cbk-c[data-v="${s}"] b`)].every(b => b.textContent === c), [s0, bad]));
await page.click(`#cb-st .cbk-c[data-v="${s0}"]`); await page.click(`#cbk-k-${a0}`);
check('and is replaced by another', !(await q()).todo.some(t => t[0] === s0));
await page.setViewportSize({ width: 390, height: 844 }); await sleep(200);
check('on a phone it does not scroll sideways', await S(() => { const e = document.querySelector('#cb-st .cbk'); return e.scrollWidth <= e.clientWidth + 1 && document.getElementById('cb-st').scrollWidth <= innerWidth + 1; })); await shot('cipher-phone');
await page.setViewportSize({ width: 1280, height: 900 });
for (let i = 0; i < 26; i++) { Q = await q(); if (Q.won || !Q.todo.length) break; await page.click(`#cb-st .cbk-c[data-v="${Q.todo[0][0]}"]`); await page.keyboard.press(Q.todo[0][1]); }
check('with every letter right the cipher is broken, and counted', await until(async () => (await q()).won === 'new' && await S(() => (window.__game.S.nation.cb || {}).n === 1 && !!document.querySelector('#cb-st .cbk-won'))));
await shot('cipher-won');
await page.click('#cb-st [data-cbk="next"]');
check('another nation’s cipher follows', await until(async () => { const v = await q(); return v && !v.won && v.given === 0; }));
await page.keyboard.press('Escape');
check('Escape closes it, and the page says the cipher is broken', await until(() => S(() => document.getElementById('cb-st').hidden && /cipher is broken/.test(document.querySelector('#scr-card [data-cbk="open"]').textContent))));
check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
