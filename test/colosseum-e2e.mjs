import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Par Pari's Season I crates in the browser, on the page as built, with no Firestore (a local game): every one of the
// thirty-six Colosseum pieces drawn by the game's own code as its crate shows it, with nothing undefined; the two colours
// locked in Settings, with the crate that gives them, until their crate is opened, then offered there; the nation
// wearing the rest; and the Obsidian achievement, secret, earned with the Victor's crate. A picture of all of them
// (test/out/colosseum-<tag>-gallery.png) and of the nation wearing them. Light on a desktop, dark on a phone. Opening a
// crate on the Par Pari page, with the server, is in test/par-pari-e2e.mjs.
//   python3 build.py && node test/colosseum-e2e.mjs
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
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
const pwMod = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const pw = pwMod.chromium ? pwMod : pwMod.default;
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', tag === 'desk' ? 'Flavia' : 'Vespasia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  /* a capital, so the nation has land on the map */
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  for (let k = 0; k < 40 && !(await page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); k++) await sleep(150);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); location.hash = '#nation'; }); await sleep(300);

  /* before any crate: none of the thirty-six is the nation's, and each says which crate gives it */
  const shut = await page.evaluate(() => { const X = window.EDICTUM_PROBE.ppc, mine = new Set(X.czMine()); return { held: X.PPC_IDS.filter(id => mine.has(id)), how: X.unlockHow('t-spectator'), vic: X.unlockHow('pn-colosseum'), bits: X.ppcBits(window.__game.S.nation) }; });
  check(`${tag}: before any crate, none of the thirty-six is the nation’s`, shut.held.length === 0 && shut.bits === 0, shut.held);
  check(`${tag}: and each says which crate gives it`, shut.how === 'From the Tessera crate of Par Pari’s Season I, for reaching Parchment in it.' && /the Victor crate of Par Pari’s Season I, for reaching Porphyry in it/.test(shut.vic), shut);
  await page.evaluate(() => { const G = window.__game; G.S.view = 'settings'; G.render(); }); await sleep(500);
  const lockedAcc = await page.evaluate(() => { const e = document.getElementById('cz-acc-sand'); return e ? { locked: e.classList.contains('locked'), how: (e.querySelector('.cz-how') || {}).textContent || '' } : null; });
  check(`${tag}: Settings shows Arena Sand locked, with its crate`, !!lockedAcc && lockedAcc.locked && /Tessera crate/.test(lockedAcc.how), lockedAcc);

  /* every piece, as the crate shows it, and the parts of each drawn by the game's own hooks; the Sea Battle's drawings come
     with the lazy pcart.js, and until then a plain stand-in shows */
  await page.waitForFunction(() => window.EDICTUM_PROBE.pcl.art(1), null, { timeout: 15000 });
  const art = await page.evaluate(() => {
    const X = window.EDICTUM_PROBE.ppc, n = window.__game.S.nation, safe = f => { try { return f(); } catch (e) { return 'ERR ' + e.message; } }, o = {};
    for (const id of X.PPC_IDS) o[id] = safe(() => X.ppcFig(id, n));
    const a = { s: 'heater', d: 'plain', t: ['gules', 'argent'], c: '', ct: 'argent', m: 0, on: 1 };
    o.$parmula = safe(() => X.arms({ ...a, s: 'parmula' })); o.$murmillo = safe(() => X.arms({ ...a, c: 'c-murmillo', ct: 'or' })); o.$palm = safe(() => X.arms({ ...a, c: 'c-vpalm', ct: 'vert' }));
    o.$velarium = safe(() => X.flag({ ...(n.flag || {}), p: 'velarium' })); o.$eflag = safe(() => X.flag({ ...(n.flag || {}), e: 'e-vpalm' }));
    o.$arcade = safe(() => X.framed('f-arcade', X.flag(n.flag || {}))); o.$arcades = safe(() => X.pat('p-arcades', 7)); o.$net = safe(() => X.pat('p-retiarius', 7));
    o.$ludi = safe(() => X.stamp('s-ludi', n)); o.$sand = safe(() => X.land(n, { big: 1, te: 'te-sand', tb: 'tb-podium' }));
    o.$plain = safe(() => X.land(n, { big: 1 })); o.$te = safe(() => X.land(n, { big: 1, te: 'te-sand' })); o.$tb = safe(() => X.land(n, { big: 1, tb: 'tb-podium' }));
    /* the Sea Battle's: the plain arms with the ram on them, the trident, the ships in two sizes, the rolling water */
    o.$ram = safe(() => X.arms({ ...a, s: 'ram' })); o.$ram2 = safe(() => X.arms({ ...a, s: 'ram', c: 'c-trident', ct: 'or' })); o.$roll = safe(() => X.land(n, { big: 1, tb: 'tb-rollwater' })); o.$ships = safe(() => X.pat('p-warships', 7)); o.$etri = safe(() => X.flag({ ...(n.flag || {}), e: 'e-trident' }));
    o.$wax = safe(() => X.wax(n, 'ls-s-laurel')); o.$lion = safe(() => X.post(n, 'lm-lion', Date.now())); o.$ave = safe(() => X.sign(n, 'lg-s-ave'));
    return o;
  });
  const bad = Object.entries(art).filter(([, v]) => typeof v !== 'string' || !v || /^ERR |undefined|NaN/.test(v)).map(([k, v]) => k + ': ' + String(v).slice(0, 120));
  check(`${tag}: all thirty-six pieces draw, with nothing undefined`, !bad.length, bad);
  check(`${tag}: the parmula’s bronze rim, the murmillo’s grille and the palm on the arms`, art.$parmula.includes('M7,16Q50,2 93,16V104Q50,118 7,104Z') && /evenodd/.test(art.$murmillo) && (art.$palm.match(/M[\d.]+,[\d.]+L/g) || []).length > 12, art.$parmula.slice(0, 120));
  check(`${tag}: the awning, the arcade frame, the storeys and the net`, art.$velarium !== art.$eflag && art.$arcade.length > art.$eflag.length && /<pattern/.test(art.$arcades) && /scale\(-2\.44,2\.44\)/.test(art.$net) && (art.$net.match(/Q[\d.-]+,[\d.-]+ /g) || []).length > 40, art.$arcade.slice(0, 120));
  check(`${tag}: the land in raked sand, and its border the podium wall, as Customise and the crate draw them`, art.$te !== art.$plain && art.$te.includes('#e6c684') && /A[\d.]+,[\d.]+ 0 0 1/.test(art.$te) && art.$tb !== art.$plain && art.$tb.includes('#fbf4e2') && art.$tb.includes('#4a3826'), { te: art.$te.length, tb: art.$tb.length, plain: art.$plain.length });
  check(`${tag}: the Sea Battle: the ram on a plain shield and not under a charge, the trident, the ships and the rolling water`, art.$ram.length > art.$ram2.length + 400 && art.$ram2 !== art.$murmillo && art.$roll !== art.$plain && /<pattern/.test(art.$ships) && art.$ships.length > 900 && art.$etri !== art.$eflag, { ram: art.$ram.length, ram2: art.$ram2.length, roll: art.$roll.length, ships: art.$ships.length });
  check(`${tag}: the stamp, the seal, the lion and the salute`, /LET THE</.test(art.$ludi) && />GAMES</.test(art.$ludi) && />BEGIN</.test(art.$ludi) && art.$sand.length > 400 && /ls-s-laurel/.test(art.$wax) && /VENATIO/.test(art.$lion) && /Those about to govern salute you/.test(art.$ave), { ludi: art.$ludi.slice(0, 80), lion: art.$lion.slice(0, 80) });

  /* the gallery: every piece in its crate, on the page, and a picture of it */
  const look = await page.evaluate(a => {
    const X = window.EDICTUM_PROBE.ppc, box = document.createElement('div'); box.id = 'prc-test'; box.className = 'prc-dlg';
    box.style.cssText = 'position:relative;z-index:9999;max-width:980px;margin:16px auto';
    box.innerHTML = X.PPC_CRATES.map(([g, gk, nm, ids]) => `<h3 style="text-align:left;margin:14px 0 2px">${g}. ${nm} <small>· ${gk}</small></h3><ul class="prc-got">${ids.map(id => `<li><span class="prc-pic">${a[id]}</span><span><b>${id}</b></span></li>`).join('')}</ul>`).join('');
    document.body.prepend(box); scrollTo(0, 0);
    const sized = [...box.querySelectorAll('.prc-pic')].map(e => { const r = e.getBoundingClientRect(), c = e.firstElementChild, q = c ? c.getBoundingClientRect() : { width: 0, height: 0 }; return [Math.round(r.width), Math.round(q.width), Math.round(q.height)]; });
    return { n: sized.length, empty: sized.filter(s => s[1] < 8 || s[2] < 8).length, wide: document.documentElement.scrollWidth - innerWidth };
  }, art);
  check(`${tag}: in the gallery, thirty-six pieces, each drawn at a size`, look.n === 36 && look.empty === 0, look);
  await page.locator('#prc-test').screenshot({ path: path.join(OUT, `colosseum-${tag}-gallery.png`) });
  await page.evaluate(() => document.getElementById('prc-test').remove());

  /* the crates opened (a local game: the server's check is in test/par-pari-ops.test.mjs) */
  const open = await page.evaluate(() => {
    const X = window.EDICTUM_PROBE.ppc, G = window.__game, A = X.ACH_BY_ID['odd-ppvictor'], before = A.f({ n: G.S.nation });
    for (const g of [1, 2, 3, 4, 5, 6]) X.ppcOpen(g);
    const five = A.f({ n: G.S.nation }), mine5 = new Set(X.czMine());
    X.ppcOpen(7);
    const mine = new Set(X.czMine());
    return { bits: X.ppcBits(G.S.nation), held5: X.PPC_IDS.filter(id => mine5.has(id)).length, held: X.PPC_IDS.filter(id => mine.has(id)).length, t: A.t, sec: !!A.sec, fm: A.fm, before, five, after: A.f({ n: G.S.nation }), name: A.n };
  });
  check(`${tag}: six crates opened give thirty pieces, the Victor’s the last six`, open.held5 === 30 && open.held === 36 && open.bits === 127, open);
  check(`${tag}: Victor of the First Games, obsidian and secret, earned with the Victor’s crate alone`, open.t === 'o' && open.sec && open.fm === 'bool' && open.before === 0 && open.five === 0 && open.after === 1 && open.name === 'Victor of the First Games', open);

  /* Settings offers the two colours, and the nation wears the rest */
  await page.evaluate(() => { const G = window.__game; G.S.view = 'settings'; G.render(); }); await sleep(500);
  const acc = await page.evaluate(() => { const e = document.getElementById('cz-acc-sand'), l = document.getElementById('cz-acc-laurel'); return { sand: !!e && e.tagName === 'BUTTON', laurel: !!l && l.tagName === 'BUTTON' }; });
  check(`${tag}: Settings offers Arena Sand and Victor’s Laurel`, acc.sand && acc.laurel, acc);
  await page.evaluate(() => document.querySelector('button#cz-acc-laurel').click()); await sleep(300);
  const col = await page.evaluate(() => ({ a: document.documentElement.dataset.accent, v: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() }));
  check(`${tag}: Victor’s Laurel colours the game`, col.a === 'laurel' && col.v === (theme === 'dark' ? '#b4d27c' : '#4f7326'), col);
  const worn = await page.evaluate(() => {
    const G = window.__game, X = window.EDICTUM_PROBE.ppc, n = G.clone(G.S.nation);
    n.cz = Object.assign({}, n.cz || {}, { te: 'te-sand', tb: 'tb-podium', pn: 'pn-colosseum', cd: 'cd-colosseum', t: 't-victor', p: 'p-arcades', f: 'f-arcade', st: 's-ludi', ins: 'in-ludi',
      a: Object.assign({ s: 'heater', d: 'plain', t: ['gules', 'or'], c: '', ct: 'or', m: 0, on: 1 }, (n.cz || {}).a || {}, { s: 'parmula', c: 'c-vpalm' }) });
    n.flag = Object.assign({}, n.flag, { p: 'velarium', e: 'e-murmillo' }); G.commit(n); G.render();
    const c = X.cz(G.S.nation); return { te: c.te, tb: c.tb, pn: c.pn, cd: c.cd, t: c.t, p: c.p, f: c.f, st: c.st, ins: c.ins, s: c.a && c.a.s, ch: c.a && c.a.c, fp: G.S.nation.flag.p, e: G.S.nation.flag.e };
  });
  check(`${tag}: every slot keeps its Colosseum piece`, worn.te === 'te-sand' && worn.tb === 'tb-podium' && worn.pn === 'pn-colosseum' && worn.cd === 'cd-colosseum' && worn.t === 't-victor' && worn.p === 'p-arcades'
    && worn.f === 'f-arcade' && worn.st === 's-ludi' && worn.ins === 'in-ludi' && worn.s === 'parmula' && worn.ch === 'c-vpalm' && worn.fp === 'velarium' && worn.e === 'e-murmillo', worn);
  const sea = await page.evaluate(() => {
    const G = window.__game, X = window.EDICTUM_PROBE.ppc, was = G.S.nation, n = G.clone(was); Object.assign(n.cz, { tb: 'tb-rollwater', t: 't-admiral', p: 'p-warships' }); n.cz.a = { ...n.cz.a, s: 'ram', c: 'c-trident' }; n.flag = { ...n.flag, e: 'e-trident' };
    G.commit(n); G.render(); const c = X.cz(G.S.nation), out = [c.tb, c.t, c.p, c.a.s, c.a.c, G.S.nation.flag.e].join(); G.commit(G.clone(was)); G.render(); return out;
  });
  check(`${tag}: and those of the Sea Battle`, sea === 'tb-rollwater,t-admiral,p-warships,ram,c-trident,e-trident', sea);
  await page.evaluate(() => { const G = window.__game; G.S.view = 'nation'; G.render(); scrollTo(0, 0); }); await sleep(800);
  const card = await page.evaluate(() => { const h = document.querySelector('.hero.cd-colosseum'); return h ? getComputedStyle(h).backgroundImage : ''; });
  check(`${tag}: the nation’s card in travertine, the Colosseum along its foot`, /data:image\/svg\+xml/.test(card), card.slice(0, 80));
  await page.screenshot({ path: path.join(OUT, `colosseum-${tag}-nation.png`) });
  if (tag === 'phone') check('phone: nothing wider than the screen', look.wide <= 0, look.wide);
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
