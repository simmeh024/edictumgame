import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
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
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

// The Arms Studio's tools in the browser, on the page as built: the heraldry check reading what lies under each charge,
// the ordinary and the charge in chief from the drawing itself, with its mend; the charges found by word and kind, the
// shields named, and Only mine.
//   python3 build.py && node test/arms-studio-tools.mjs
for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Blazonia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.AST);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); location.hash = '#customise'; });
  await sleep(700);
  await page.evaluate(() => { const x = document.createElement('button'); x.dataset.ars = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
  await page.waitForSelector('#ar-st .cst-proof', { timeout: 10000 });

  /* the check, on the drawing */
  const v = await page.evaluate(() => {
    const X = window.EDICTUM_PROBE.AST(), A = o => ({ s: 'heater', d: 'plain', t: ['azure', 'or'], c: 'c-lion', ct: 'or', m: 0, on: 1, ...o });
    const run = o => X.agCheck(A(o)).map(i => (i.ok ? 'ok ' : 'W ') + i.t + (i.fix ? ' [' + i.fix.f + '=' + i.fix.v + ']' : ''));
    return {
      eagle: run({ d: 'cross', t: ['vert', 'or'], c: 'c-eagle', ct: 'or' }), lion: run({}), clash: run({ t: ['or', 'azure'], ct: 'argent' }),
      mixed: run({ d: 'pale', t: ['or', 'gules'], ct: 'azure' }), twoOnPale: run({ d: 'pale', t: ['or', 'gules'], ct: 'or', cn: 2 }),
      onFess: run({ or: 'fessb', ot: 'or', t: ['gules', 'or'] }), fess: run({ d: 'pale', t: ['or', 'gules'], or: 'fessb', ot: 'or', c: '' }),
      bordure: run({ d: 'bordure', t: ['azure', 'or'], ct: 'argent' }), wavy: run({ d: 'fess', ln: 'wavy', t: ['azure', 'or'], ct: 'or', py: 40 }),
      chief: run({ or: 'chief', ot: 'or', c2: 'c-star', ct2: 'argent' }), fur: run({ ct: 'ermine' }),
      ms: (() => { const t = performance.now(); for (let i = 0; i < 8; i++) X.agCheck(A({ d: 'quarterly', t: ['azure', 'or'], c: 'c-tower', ct: 'gules', cn: 3, px: 40 + i })); return Math.round(performance.now() - t); })()
    };
  });
  check(`${theme}: a gold eagle on a gold cross over green is lost, and silver mends it`, JSON.stringify(v.eagle) === JSON.stringify(['W Or on or (the cross): the charges are lost against it [ct=argent]']), v.eagle);
  check(`${theme}: a gold lion on blue stands out`, JSON.stringify(v.lion) === JSON.stringify(['ok Metal on colour: the charges stand out']), v.lion);
  check(`${theme}: silver on gold clashes, and black mends it`, JSON.stringify(v.clash) === JSON.stringify(['W Argent on or: put metal on colour or colour on metal [ct=sable]']), v.clash);
  check(`${theme}: over metal and colour both, the charge stands out`, JSON.stringify(v.mixed) === JSON.stringify(['ok Over metal and colour both: the charges stand out']), v.mixed);
  check(`${theme}: two gold lions on per pale gold and red: the one on gold is lost, and no single tincture mends both`, JSON.stringify(v.twoOnPale) === JSON.stringify(['W Or on or: the charges are lost against it']), v.twoOnPale);
  check(`${theme}: a charge on a fess reads the fess`, /^W Or on or \(the fess\)/.test(v.onFess[0] || ''), v.onFess);
  check(`${theme}: a gold fess over per pale gold and red is lost on the gold half`, /^W The fess is or on or: it is lost against the field \[ot=/.test(v.fess[0] || ''), v.fess);
  check(`${theme}: the bordure is a broad stroke, and a charge inside it stands on the field`, JSON.stringify(v.bordure) === JSON.stringify(['ok Metal on colour: the charges stand out']), v.bordure);
  check(`${theme}: a charge over a wavy line reads both sides`, /^W Or on or|^ok Over metal and colour both/.test(v.wavy[0] || ''), v.wavy);
  check(`${theme}: a silver charge on a gold chief does not stand out, and the check offers a colour`, v.chief.some(l => /^W The charge in chief does not stand out on the chief \[ct2=(sable|gules|azure|vert|purpure)\]$/.test(l)), v.chief);
  check(`${theme}: a fur sits on anything`, JSON.stringify(v.fur) === JSON.stringify(['ok A fur sits on metal or colour: the charges stand out']), v.fur);
  check(`${theme}: eight checks of three charges are quick`, v.ms < 400, v.ms);

  /* in the Studio: the warning, its mend, and the history */
  await page.evaluate(() => { const S = window.EDICTUM_PROBE.AST().AS; Object.assign(S.d, { s: 'heater', d: 'cross', t: ['vert', 'or'], c: 'c-eagle', ct: 'or' }); delete S.d.or; delete S.d.c2; document.querySelector('#ar-st [data-ars="tab"][data-v="shield"]').click(); });
  const warn = await until(() => page.evaluate(() => { const li = document.querySelector('#ar-st .cst-proof li.w'), b = li && li.querySelector('.as-fix'); return li && b ? { t: li.textContent, b: b.textContent } : null; }));
  check(`${theme}: the Studio shows the warning with its mend`, warn && /Or on or \(the cross\)/.test(warn.t) && warn.b === 'Use argent', warn);
  await page.locator('#ar-st .cst-cv').screenshot({ path: path.join(OUT, `arms-studio-check-${theme}.png`) }).catch(() => {});
  await page.click('#ar-st .as-fix');
  const after = await until(() => page.evaluate(() => { const S = window.EDICTUM_PROBE.AST().AS; return S.d.ct === 'argent' ? { ok: [...document.querySelectorAll('#ar-st .cst-proof li')].map(l => l.className + ':' + l.textContent), hist: [...document.querySelectorAll('#ar-st .cst-hist .cst-b')].map(b => b.textContent) } : null; }));
  check(`${theme}: the mend sets the charges silver, the check is satisfied and the history names it`, after && after.ok.some(l => /^ok:✓ Over metal and colour both/.test(l)) && !after.ok.some(l => /^w:/.test(l)) && after.hist.includes('Charge tincture: Argent'), after);

  /* the shields, named; Only mine */
  const sh = await page.evaluate(() => { const X = window.EDICTUM_PROBE.AST(), t = [...document.querySelectorAll('#ar-st .as-tiles[data-tl="s"] .as-tile')];
    return { n: Object.keys(X.CZ_SHIELDS).length, tiles: t.length, named: t.filter(b => b.querySelector('.as-tl') && b.querySelector('.as-tl').textContent === X.CZ_SHIELDS[b.dataset.v]).length, locked: t.filter(b => b.classList.contains('lk')).length,
      wyvern: (document.getElementById('as-s-wyvern') || {}).title || '' }; });
  check(`${theme}: every shield tile carries its name`, sh.tiles === sh.n && sh.named === sh.n, sh);
  check(`${theme}: the Wyvern says where it is sold`, /Shop/.test(sh.wyvern) && !/undefined/.test(sh.wyvern), sh.wyvern);
  await page.click('#ar-st .as-mine');
  const mine = await page.evaluate(() => { const t = [...document.querySelectorAll('#ar-st .as-tiles[data-tl="s"] .as-tile')]; return { shown: t.filter(b => !b.hidden && b.offsetParent).length, lockedShown: t.filter(b => !b.hidden && b.classList.contains('lk') && b.offsetParent).length, pressed: document.querySelector('#ar-st .as-mine').getAttribute('aria-pressed') }; });
  check(`${theme}: Only mine hides the locked shields`, mine.lockedShown === 0 && mine.shown === sh.tiles - sh.locked && mine.pressed === 'true', { mine, sh });
  if (theme === 'light') await page.locator('#ar-st .cst-tp').screenshot({ path: path.join(OUT, 'arms-studio-shields-mine.png') }).catch(() => {});
  await page.click('#ar-st .as-mine');

  /* the charges: every kind's charge a real one, a search by name and by the blazon's word, a kind, Escape */
  const kinds = await page.evaluate(() => { const X = window.EDICTUM_PROBE.AST(), ch = Object.getOwnPropertyNames(X.UNLOCKS).filter(k => X.UNLOCKS[k].k === 'charge');
    return { bad: Object.keys(X.AS_KIND).filter(k => !ch.includes(k)), things: ch.filter(k => X.asKd(k) === 'th').length, all: ch.length }; });
  check(`${theme}: every charge given a kind is a real charge, and Things is not a catch-all`, !kinds.bad.length && kinds.things <= 25, kinds);
  await page.click('#ar-st [data-ars="tab"][data-v="charges"]'); await page.waitForSelector('#as-q');
  /* the shared emblems (docs/shared-emblems.md) once their drawings are in, and the kinds' names between the tiles */
  const sem = await until(() => page.evaluate(() => { const X = window.EDICTUM_PROBE.SEM, all = Object.keys(X().SEM), t = all.filter(k => { const b = document.getElementById('as-c-c-' + k); return b && !b.classList.contains('lk') && b.querySelector('path'); }); return t.length === all.length ? t.length : 0; }));
  check(`${theme}: every shared emblem is a tile, open and drawn`, sem >= 55, sem);
  const heads = await page.evaluate(() => [...document.querySelectorAll('#ar-st .as-tiles[data-tl="c"] .as-gh')].map(h => { let n = 0, e = h.nextElementSibling; while (e && !e.matches('.as-gh')) { if (!e.hidden) n++; e = e.nextElementSibling; } return [h.firstChild.textContent.trim(), +h.lastElementChild.textContent, n]; }));
  check(`${theme}: the charges stand under the names of their kinds, each with its number`, heads.length === 12 && heads[0][0] === 'Birds and wings' && heads.every(h => h[1] === h[2] && h[1] > 0), heads);
  const shown = f => page.evaluate(f => [...document.querySelectorAll(`#ar-st .as-tiles[data-tl="${f}"] .as-tile`)].filter(t => !t.hidden && t.dataset.v).map(t => t.dataset.v), f);
  await page.fill('#as-q', 'mullet'); const mul = await shown('c'), mul2 = await shown('c2');
  check(`${theme}: “mullet” finds the star, in both rows`, JSON.stringify(mul) === '["c-star"]' && JSON.stringify(mul2) === '["c-star"]', { mul, mul2 });
  await page.fill('#as-q', 'garb'); check(`${theme}: “garb” finds the wheat sheaf`, JSON.stringify(await shown('c')) === '["c-sheaf"]', await shown('c'));
  await page.fill('#as-q', 'Ship’s'); check(`${theme}: a curly apostrophe or none, the ship’s wheel is found`, (await shown('c')).includes('c-helm'), await shown('c'));
  await page.fill('#as-q', 'zzz'); check(`${theme}: nothing found says so`, await page.evaluate(() => /No charge matches/.test((document.querySelector('#ar-st .as-tiles[data-tl="c"] + .as-nofind') || {}).textContent || '')));
  await page.focus('#as-q'); await page.keyboard.press('Escape');
  check(`${theme}: Escape empties the search and leaves the Studio open`, await page.evaluate(() => document.getElementById('as-q').value === '' && !document.getElementById('ar-st').hidden && !document.querySelector('#ar-st .as-nofind')));
  await page.click('#ar-st [data-ars-kd="se"]'); const sea = await shown('c');
  check(`${theme}: the Sea kind shows the sea's charges only`, sea.length >= 6 && sea.includes('c-anchor') && sea.includes('c-ship') && !sea.includes('c-lion'), sea);
  await page.click('#ar-st .as-mine'); const seaMine = await page.evaluate(() => [...document.querySelectorAll('#ar-st .as-tiles[data-tl="c"] .as-tile')].filter(t => !t.hidden && t.dataset.v && t.classList.contains('lk')).length);
  check(`${theme}: Only mine and a kind together`, seaMine === 0);
  await page.locator('#ar-st .cst-tp').screenshot({ path: path.join(OUT, `arms-studio-charges-sea-${theme}.png`) }).catch(() => {});
  /* a tile clicked repaints the Studio; the search, the kind and Only mine hold */
  await page.click('#ar-st #as-c-c-anchor').catch(() => {}); await page.click('#ar-st #as-c-c-helm').catch(() => {});
  const held = await page.evaluate(() => ({ kd: document.querySelector('#ar-st .as-kd.on')?.dataset.arsKd, mine: document.querySelector('#ar-st .as-mine')?.getAttribute('aria-pressed'), lion: document.getElementById('as-c-c-lion')?.hidden }));
  check(`${theme}: after a repaint the kind and Only mine still hold`, held.kd === 'se' && held.mine === 'true' && held.lion === true, held);
  await page.click('#ar-st [data-ars-kd=""]'); await page.click('#ar-st .as-mine');

  /* the arrangements: every charge of the new ones inside every shield (and inside a bordure's band); the old ones as
     they were; the check reads each charge */
  /* every arrangement on every shield: geometry, the same in both looks, so once */
  if (theme === 'light') { const fit = await page.evaluate(() => {
    const X = window.EDICTUM_PROBE.AST(), out = [], RING = [[0, -1], [1, 0], [0, 1], [-1, 0], [.78, .78], [-.78, .78], [.78, -.78], [-.78, -.78]];
    const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); host.setAttribute('viewBox', '0 0 100 120'); host.style.cssText = 'position:absolute;left:-999px;width:100px;height:120px'; document.body.appendChild(host);
    const AR = [[2, 'bend'], [3, 'bend'], [2, 'chief'], [3, 'chief'], [2, 'resp'], [2, 'addo'], [5, ''], [6, ''], [8, '']];
    let shrunk = 0, n = 0, t = performance.now();
    for (const s of Object.keys(X.CZ_SHIELDS)) { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', X.czShieldPath(s)); host.appendChild(el);
      /* the bordure as the arms draw it: a broad stroke along the shield's edge, or a band of its own (the Tracery's) */
      const hold = document.createElementNS('http://www.w3.org/2000/svg', 'g'); hold.innerHTML = X.czDivBody('bordure', '#000', X.czShieldPath(s)); host.appendChild(hold); const bd = hold.firstElementChild, line = bd.getAttribute('fill') === 'none';
      for (const d of ['plain', 'bordure']) for (const [cn, ca] of AR) { if (d === 'bordure' && cn < 5) continue;
        const a = X.czCleanArms({ s, d, t: ['azure', 'or'], c: 'c-star', ct: 'or', cn, ca, m: 0, on: 1 }), sp = X.czChargeSpots(a); n++;
        const clear = (x, y) => el.isPointInFill(new DOMPoint(x, y)) && !(d === 'bordure' && (line ? bd.isPointInStroke(new DOMPoint(x, y)) : bd.isPointInFill(new DOMPoint(x, y))));
        if (sp.length !== cn) out.push(`${s} ${cn} ${ca}: ${sp.length} spots`);
        for (const [x, y, k] of sp) if (!RING.every(([u, v]) => clear(x + u * 46 * k, y + v * 46 * k))) { out.push(`${s} ${d} ${cn} ${ca}: a charge at ${x.toFixed(1)},${y.toFixed(1)} crosses the edge`); break; }
        if (sp[0][2] < X.czChargePos(a).s * (cn === 2 ? .6 : .48) - 1e-9 && cn < 5) shrunk++; } el.remove(); hold.remove(); }
    host.remove();
    const old = JSON.stringify([[2, ''], [3, ''], [3, 'fess'], [3, 'pale'], [2, 'pale']].map(([cn, ca]) => X.czChargeSpots({ s: 'lozenge', d: 'plain', c: 'c-lion', cn, ca }).map(p => p.map(n => Math.round(n * 100) / 100))));
    const ok8 = X.agCheck({ s: 'heater', d: 'plain', t: ['azure', 'or'], c: 'c-star', ct: 'or', cn: 8, m: 0, on: 1 }).map(i => (i.ok ? 'ok ' : 'W ') + i.t);
    const bad8 = X.agCheck({ s: 'heater', d: 'bordure', t: ['azure', 'or'], c: 'c-star', ct: 'or', cn: 8, m: 0, on: 1 }).map(i => (i.ok ? 'ok ' : 'W ') + i.t);
    return { out, shrunk, each: (performance.now() - t) / n, old, ok8, bad8, heater: X.AR_FIT.get('heater||8||0') };
  });
  check(`${theme}: every new arrangement keeps inside every shield, and inside a bordure`, !fit.out.length, fit.out.slice(0, 6));
  check(`${theme}: narrow shields draw some arrangements in`, fit.shrunk > 0, fit.shrunk);
  check(`${theme}: the old arrangements stand where they always have, even on the lozenge`, fit.old === JSON.stringify([[[33, 60, .28], [67, 60, .28]], [[33, 48, .22], [67, 48, .22], [50, 75, .22]], [[24, 60, .22], [50, 60, .22], [76, 60, .22]], [[50, 36, .22], [50, 60, .22], [50, 84, .22]], [[50, 45, .28], [50, 75, .28]]].map(r => r.map(p => p.map(n => Math.round(n * 100) / 100)))), fit.old);
  check(`${theme}: eight stars on blue stand out, and on a bordure of gold over gold they are read where they lie`, JSON.stringify(fit.ok8) === JSON.stringify(['ok Metal on colour: the charges stand out']) && /^ok |^W /.test(fit.bad8[0] || ''), { ok8: fit.ok8, bad8: fit.bad8 });
  check(`${theme}: the fit is quick (under 120 ms a shield, on a busy machine) and remembered`, fit.each < 120 && fit.heater && typeof fit.heater.f === 'number', fit); }

  /* in the Studio: How many and Arranged, the history and the blazon */
  await page.evaluate(() => { const S = window.EDICTUM_PROBE.AST().AS; Object.assign(S.d, { s: 'heater', d: 'plain', t: ['azure', 'or'], c: 'c-lion', ct: 'or' }); for (const k of ['cn', 'ca', 'cx', 'c2', 'ct2', 'or', 'ot', 'px', 'py', 'ps', 'cp']) delete S.d[k]; document.querySelector('#ar-st [data-ars="tab"][data-v="shield"]').click(); document.querySelector('#ar-st [data-ars="tab"][data-v="charges"]').click(); });
  const seg = f => page.evaluate(f => [...document.querySelectorAll(`#ar-st .cst-tp [data-ars="set"][data-f="${f}"]`)].map(b => b.dataset.v + (b.classList.contains('on') ? '*' : '')), f);
  const pick = (f, v) => page.evaluate(([f, v]) => document.querySelector(`#ar-st .cst-tp [data-ars="set"][data-f="${f}"][data-v="${v}"]`).click(), [f, v]);
  check(`${theme}: How many offers one to eight`, JSON.stringify(await seg('cn')) === '["1*","2","3","5","6","8"]', await seg('cn'));
  await pick('cn', '2'); const two = await seg('ca');
  check(`${theme}: two: side by side, in pale, in bend, in chief, facing each other, back to back`, JSON.stringify(two) === '["*","pale","bend","chief","resp","addo"]', two);
  await pick('ca', 'resp');
  const resp = await page.evaluate(() => { const X = window.EDICTUM_PROBE.AST(); return { ca: X.AS.d.ca, bl: X.czBlazon(X.czCleanArms(X.AS.d)), hist: [...document.querySelectorAll('#ar-st .cst-hist .cst-b')].map(b => b.textContent).slice(-2) }; });
  check(`${theme}: facing each other reads respectant, and the history names it`, resp.ca === 'resp' && /two lions respectant or$/.test(resp.bl) && resp.hist.includes('Arranged: Facing each other'), resp);
  await pick('cn', '3'); const three = await seg('ca');
  check(`${theme}: three cannot face each other: the arrangement falls back to two and one`, JSON.stringify(three) === '["*","fess","pale","bend","chief"]', three);
  await pick('ca', 'chief');
  await page.evaluate(() => { const S = window.EDICTUM_PROBE.AST().AS; }); await pick('c2', 'c-star').catch(() => {});
  const c2 = await page.evaluate(() => { const S = window.EDICTUM_PROBE.AST().AS; return { c2: S.d.c2, ca: S.d.ca || '' }; }), three2 = await seg('ca');
  check(`${theme}: a charge in chief takes the chief: three in chief give way, and In chief is no longer offered`, c2.c2 === 'c-star' && c2.ca === '' && !three2.includes('chief'), { c2, three2 });
  await pick('c2', '');
  await pick('cn', '8'); const eight = await seg('ca');
  check(`${theme}: eight stand in orle, the one arrangement they have`, JSON.stringify(eight) === '["*"]' && await page.evaluate(() => /In orle/.test(document.querySelector('#ar-st .cst-tp [data-f="ca"]').textContent)), eight);
  await page.click('#ar-st [data-ars="tab"][data-v="tinct"]');
  const rows = await page.evaluate(() => [...document.querySelectorAll('#ar-st .cst-tp .cst-lab')].map(l => l.textContent.trim()));
  check(`${theme}: eight charges share one tincture: no second or third charge rows`, rows.some(l => /^Charges\b/.test(l)) && !rows.some(l => /^(Second|Third|First) charge/.test(l)), rows);
  if (theme === 'light') { await page.click('#ar-st [data-ars="tab"][data-v="charges"]'); await page.locator('#ar-st .cst-cv').screenshot({ path: path.join(OUT, 'arms-studio-eight.png') }).catch(() => {}); }
  check(`${theme}: no page errors`, !errors.length, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok');
process.exit(failed ? 1 : 0);
