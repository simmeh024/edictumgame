// The Airline Studio (29 December 2026, docs/air-routes.md) in a browser: its card in Customise before and after the first
// Airport; the emblems by kind and by word, the shield's charges among them; badge, colours, aircraft and name; Undo; a
// draft kept, saved and shown on the nation page and the Air routes page; and the other way, the airline's emblems and the
// region symbols in the Arms Studio (docs/shared-emblems.md), kept through a reload; a phone and the dark.
//   python3 build.py && node test/airline-studio.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v.split('/')[0], v)); await sleep(400); };
const S = (f, a) => page.evaluate(f, a);
const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
const txt = sel => S(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
const shot = async (n, full) => page.screenshot({ path: path.join(OUT, 'airline-studio-' + n + '.png'), fullPage: !!full });
const air = () => S(() => JSON.parse(JSON.stringify(window.__game.S.nation.air || [])));
const fill = v => edit(new Function('n', 'now', `n.stock={food:${v},timber:${v},iron:${v},oil:${v},goods:${v}};n.stockAt=now;n._stockSet=true;`));
const port = o => edit(new Function('n', 'now', `const c=n.cities[0];c.b=c.b.filter(b=>b.k!=='airport').concat(Object.assign({k:'airport',s:now-9*864e5,d:now-8*864e5,a:1},${JSON.stringify(o)}));`));

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Karveth');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  /* on open land within reach of a computer nation's capital */
  await go('map');
  const spots = await S(() => { const G = window.__game, M = G.MAP, A = window.EDICTUM_PROBE.air(), T = A.territory(), P = [...A.airPorts(T).at.values()], out = [];
    const xy = c => [M.cx[c], M.cy[c]], w = M.cx[1] - M.cx[0];
    for (let c = 0; c < M.N; c += 7) { if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] >= 0) continue; const [x, y] = xy(c); let near = 1e9; for (const B of P) { const [p, q] = xy(B.c); near = Math.min(near, Math.hypot(p - x, q - y) / w); } if (near > 14 && near < 26) out.push([near, c]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, 20).map(o => o[1]); });
  check('computer nations have Airports', spots.length > 0, spots);
  for (const c of spots) { await S(c => { window.__game.S.mapPick = c; }, c); await act('settle'); if (await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 3000)) break; }
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});


  /* closed to a nation without an Airport: a card that says when it opens */
  await go('customise'); await sleep(700); let r = await txt('.cz-stc-airline'); check('its card stands among the Studios, and says when it opens', /Airline Studio/.test(r) && /Opens with your first Airport/.test(r), r);
  await page.click('.cz-stc-airline'); await sleep(400); check('and opens nothing yet', !(await S(() => { const e = document.getElementById('al-st'); return !!e && !e.hidden; })));
  await fill(2000); await port({}); await sleep(300); await go('customise'); await sleep(900);
  const open = async () => { await page.click('.cz-stc-airline'); return until(() => S(() => !!document.querySelector('#al-st .als-main .als-sky svg.alf')), 10000); };
  check('with an Airport it opens on an aircraft of its own at its gate', await open()); await sleep(900);
  const d = () => S(() => JSON.parse(JSON.stringify(window.EDICTUM_PROBE.airline().ALST.d))), tab = async t => { await page.click(`#al-st [data-als="tab"][data-v="${t}"]`); await sleep(250); }, set = (f, v) => page.click(`#al-st [data-als="set"][data-f="${f}"][data-v="${v}"]`);
  check('the focus is inside, nothing is changed yet', await S(() => !!document.activeElement.closest('#al-st')) && await page.isDisabled('#al-st [data-als="save"]') && await page.isDisabled('#al-st [data-als="undo"]'));

  /* the emblems, kind by kind, and found by a word */
  await until(() => S(() => !!document.querySelector('#al-st [data-f="m"][data-v="fox"]')), 8000);
  const K = () => S(() => [...document.querySelectorAll('#als-body .als-k')].filter(k => !k.hidden).map(k => [k.querySelector('h3').firstChild.textContent.trim(), +k.querySelector('i').textContent, [...k.querySelectorAll('button')].filter(b => !b.hidden).length])), vis = () => S(() => [...document.querySelectorAll('#als-body [data-f="m"]')].filter(b => !b.hidden && b.offsetParent).map(b => b.dataset.v));
  let k = await K(); check('every kind has a heading with its number', k.length >= 12 && k[0][0] === 'Your own' && k.every(x => x[1] === x[2] && x[1] > 0), k); await shot('emblem');
  let v = await vis(); check('the airline’s drawings, the region symbols and the shield’s charges are all there, none twice', ['swallow', 'jet', 'fox', 'whale', 'c-lion', 'c-tower', 'c-fleur'].every(x => v.includes(x)) && new Set(v).size === v.length && !v.some(x => /^c-(al|rs)-/.test(x)), v.length);
  check('a charge the nation has not earned is not offered', !v.includes('c-crown') && !v.includes('c-dragon'));
  await page.click('#al-st [data-als="kd"][data-v="se"]'); v = await vis(); k = await K(); check('a kind shows its emblems only', k.length === 1 && k[0][0] === 'Sea' && v.includes('whale') && v.includes('c-helm') && !v.includes('swallow'), v); await shot('sea');
  await page.click('#al-st [data-als="kd"][data-v=""]'); await page.fill('#als-q', 'garb'); check('a word of heraldry finds the charge', JSON.stringify(await vis()) === '["c-sheaf"]', await vis());
  await page.fill('#als-q', 'zzz'); check('nothing found says so', (await vis()).length === 0 && await page.isVisible('#al-st .als-none'));
  await page.focus('#als-q'); await page.keyboard.press('Escape'); check('Escape empties the search and leaves the Studio open', (await page.inputValue('#als-q')) === '' && (await vis()).length > 100 && await page.isVisible('#al-st'));

  /* a charge from the shield as the emblem; a step back and on */
  await set('m', 'c-lion'); await sleep(300); check('a shield’s charge becomes the emblem', (await d()).lg.m === 'c-lion' && await page.isEnabled('#al-st [data-als="save"]')); await shot('lion');
  await page.click('#al-st [data-als="undo"]'); const un = (await d()).lg.m; await page.click('#al-st [data-als="redo"]'); check('Undo and Redo', un !== 'c-lion' && (await d()).lg.m === 'c-lion', un);
  await tab('badge'); await set('g', 1); await set('k', 1); await set('t', 1); await set('z', 1); let x = (await d()).lg; check('the badge, what is behind the emblem, how it stands and its size', x.g === 1 && x.k === 1 && x.t === 1 && x.z === 1, x); await shot('badge');
  await tab('colours'); await set('f', 11); await set('a', 20); await set('l', 7); x = (await d()).lg; check('three colours', x.f === 11 && x.a === 20 && x.l === 7, x); await set('a', 11); x = (await d()).lg; check('the emblem is never lost in its badge: the two trade places', x.a === 11 && x.f === 20, x); await page.click('#al-st [data-als="swap"]');
  await tab('aircraft'); await set('c', 20); await set('b', 11); await set('p', 5); await set('o', 1); x = await d(); check('the aircraft: two paints, a pattern, and the emblem on its tail', x.c === 20 && x.b === 11 && x.p === 5 && x.lg.o === 1, x); await shot('aircraft');
  await tab('name'); await page.fill('#als-nm', 'Bl'); await page.click('#al-st [data-als="save"]'); await sleep(300); check('a name of two letters is not saved, and the reason stands under the field', !(await S(() => window.__game.S.nation.aln)) && /An airline’s name has 3 to 24 characters\./.test(await txt('#als-nm-why')) && (await S(() => document.activeElement.id)) === 'als-nm');
  await page.fill('#als-nm', 'Blue Heron'); check('the name is on the aircraft as it is typed', /Blue Heron/i.test(await txt('#als-stage .als-sky'))); await set('w', 5); await shot('name');

  /* closed with changes: kept on the device; saved */
  await page.keyboard.press('Escape'); await sleep(500); check('Escape closes it, and Customise says a draft waits', await S(() => document.getElementById('al-st').hidden) && /Draft waiting/.test(await txt('.cz-stc-airline')), await txt('.cz-stc-airline'));
  /* the desk's task "Save a design in one of the Studios", first on today's desk (VIT-9N5OM) */
  await edit((n, now, G) => { const d = new Date(now), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); n.dd = { d: day, t: now, q: [['std', 1, 'food', 'timber'], ['iss', 5, 'iron', 'oil'], ['visit', 1, 'food', 'goods']], c: [0, 0, 0], p: [0, 0, 0] }; });
  const desk = () => S(() => { const D = window.__game.S.nation.dd; return [D.q[0][0], D.c[0], D.p[0]]; }), before = await desk();
  await open(); check('the draft is back', (await d()).n === 'Blue Heron' && (await d()).lg.m === 'c-lion'); await page.click('#al-st [data-als="save"]'); await sleep(700);
  const aln = await S(() => window.__game.S.nation.aln); check('saved on the nation', aln && aln.n === 'Blue Heron' && aln.c === 20 && aln.p === 5 && aln.lg.m === 'c-lion' && aln.lg.w === 5, aln); check('closed, the focus back on its card, no draft left', await S(() => document.getElementById('al-st').hidden && !!document.activeElement.closest('.cz-stc-airline')) && !/Draft waiting/.test(await txt('.cz-stc-airline')));
  const after = await desk(); check('the save ends the desk’s task to save a design in one of the Studios', before.join() === 'std,0,0' && after.join() === 'std,1,1', { before, after });

  /* where it is seen */
  await go('nation/honours'); await until(() => S(() => !!document.querySelector('#airline-card svg.alf'))); check('on the nation page: logo, name and aircraft', /Blue Heron/.test(await txt('#airline-card')) && !!(await page.$('#airline-card svg.alg')));
  /* and in words, in the nation's summary (31 December 2026) */
  await go('nation/overview'); const sum = () => S(() => [...document.querySelectorAll('.overview > p')].map(p => p.textContent.trim())); let P = await until(async () => { const L = await sum(); return L.length > 4 && L; }) || await sum();
  check('the nation’s summary has a paragraph on the airline, above the one on its currency', P.filter(p => /Blue Heron/.test(p) && /national airline/.test(p)).length === 1 && /Blue Heron/.test(P[P.length - 2]) && /a livery of its own design/.test(P[P.length - 2]) && /the Airport of /.test(P[P.length - 2]), P); await page.locator('.overview').screenshot({ path: path.join(OUT, 'airline-studio-summary.png') });
  await port({ s: Date.now() - 1000, d: Date.now() + 36e5 }); await sleep(400); P = await sum(); check('while the Airport is being built it waits for its runway', /Blue Heron, has painted its first aircraft .* waits only for the runway at /.test(P[P.length - 2]), P[P.length - 2]);
  await edit(n => { for (const c of n.cities) c.b = c.b.filter(b => b.k !== 'airport'); }); await sleep(400); P = await sum(); check('and without an Airport the summary says nothing of an airline', !P.some(p => /airline/.test(p)), P); await port({}); await sleep(300);
  await go('airroutes'); await until(() => page.$('#arp-t-line')); await page.click('#arp-t-line'); await until(() => S(() => !!document.querySelector('#arp-brand svg.alf'))); check('on the Air routes page, with a way into the Studio', /Blue Heron/i.test(await txt('#arp-brand')) && !!(await page.$('#arp-brand [data-als="open"]')));

  /* the other way: the airline's emblems and the region symbols on the shield */
  await S(() => { const b = document.createElement('button'); b.dataset.ars = 'open'; document.body.appendChild(b); b.click(); b.remove(); }); await until(() => page.$('#ar-st [data-ars="tab"][data-v="charges"]')); await page.click('#ar-st [data-ars="tab"][data-v="charges"]');
  check('the shield offers the airline’s swallow and the whale of the regions', await until(() => S(() => ['al-swallow', 'rs-whale'].every(k => { const b = document.getElementById('as-c-c-' + k); return b && b.querySelector('path') && !b.classList.contains('lk'); })), 8000));
  await page.click('#as-c-c-al-swallow'); await sleep(400); check('chosen, it is on the shield and in the blazon', /swallow volant/.test(await txt('#ar-st .as-blazon')), await txt('#ar-st .as-blazon')); await page.screenshot({ path: path.join(OUT, 'airline-studio-arms.png') });
  await S(() => { const b = [...document.querySelectorAll('#ar-st [data-ars="save"]')][0]; if (b) b.click(); }); await sleep(700); const arm = await S(() => { const n = window.__game.S.nation; return n.cz && n.cz.a && n.cz.a.c; }); check('and saved with the arms', arm === 'c-al-swallow', arm);

  /* the page read anew: the charge is known before its drawing is */
  await sleep(1200); await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); check('after a reload the arms still bear it', (await S(() => { const n = window.__game.S.nation; return n.cz && n.cz.a && n.cz.a.c; })) === 'c-al-swallow');
  await go('nation/honours'); check('and it is drawn once its file is in', await until(() => S(() => !document.querySelector('#view [data-sem], main [data-sem]') && !!window.EDICTUM_PROBE.SEM().semArt('al-swallow')), 12000));

  /* a phone, and the dark */
  await page.setViewportSize({ width: 390, height: 844 }); await go('customise'); await sleep(600); await open(); await sleep(500); check('nothing wider than a phone', await S(() => document.getElementById('al-st').scrollWidth <= innerWidth + 1), await S(() => document.getElementById('al-st').scrollWidth)); await shot('phone');
  await S(() => { document.getElementById('al-st').scrollTop = 700; }); await sleep(250); check('the aircraft stays in sight while an emblem is chosen', await S(() => { const q = document.querySelector('#al-st .als-sky').getBoundingClientRect(); return q.top < 20 && q.bottom > 90; }));
  await S(() => { document.documentElement.dataset.theme = 'dark'; }); await sleep(300); await shot('phone-dark');
  check('no error on any page', errors.length === 0, errors.slice(0, 5));
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++; await shot('error').catch(() => {});
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
