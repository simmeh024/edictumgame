// Portraits of state: the faces of the head of government and the cabinet, edited in Customise › Portraits and
// opened from "Edit portrait" on every cabinet card. A face without a look is the one the name drew before; a look
// adds a skin colour, hair, facial hair, headwear, dress and a detail; the head of government also has an ink, a ring and an earned
// nickname. Also: the cabinet's dress code, pieces earned in play (tried on before, saved only once earned), a renamed
// leader keeping the face, a minister who takes over bringing theirs, the Museum's former leaders, banknotes, the
// court painter's edict, and the cities' mayors, edited there too. On a desktop and a phone, in the light and dark themes.
//   python3 build.py
//   node test/portraits.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the test
// probe. Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a founded nation with a named leader */
async function start(theme, viewport) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Velmora');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const edit = (fn, arg) => page.evaluate(([src, arg]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G, arg); G.commit(n); G.render(); }, [fn.toString(), arg]);
  const nation = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation)));
  const go = async h => { await page.evaluate(h => { location.hash = '#' + h; }, h); await sleep(700); };
  await page.evaluate(() => { window.__toasts = []; new MutationObserver(() => { const t = document.getElementById('toast'); if (t && !t.hidden && t.textContent && window.__toasts[window.__toasts.length - 1] !== t.textContent) window.__toasts.push(t.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
  await edit(n => { delete n.onb; n.ruler = 'Aurelia Montague'; });
  return { ctx, page, errors, edit, nation, go };
}
/* one choice in the editor (game/lazy/ptedit.js): the row's tab, then its tile, swatch or chip */
const TAB = { s: 'face', p: 'face', z: 'face', n: 'face', c: 'face', b: 'face', l: 'face', m: 'face', xf: 'face', xe: 'face', a: 'hair', h: 'hair', e: 'hair', g: 'hair', t: 'clothes', d: 'clothes', u: 'clothes', w: 'clothes', xc: 'clothes', i: 'frame', y: 'frame', r: 'frame', k: 'frame' };
const tab = async (page, t) => { await page.waitForSelector('#pte-t-' + t); await page.click('#pte-t-' + t); };
const pick = async (page, k, v) => { await tab(page, TAB[k]); await page.click(`#pt-${k}-${v}`); };
/* the tiles of one row: [number, name, badge] */
const tiles = async (page, k) => { await tab(page, TAB[k]); return page.evaluate(k => [...document.querySelectorAll(`#pte-o [data-row="${k}"] .pte-t`)].map(b => [+b.dataset.v, b.querySelector('.pte-tn').textContent, (b.querySelector('.pte-tg') || {}).textContent || '']), k); };
const toasts = page => page.evaluate(() => (window.__toasts || []).join(' | '));
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);

try {
  /* ── desktop, light: everything ── */
  {
    const t = await start('light', { width: 1280, height: 900 }), { page, edit, nation, go } = t;
    const P = () => page.evaluate(() => Object.keys(window.__game.PT()));
    check('the probe has the portraits', (await P()).includes('ptBust'));

    /* a face without a look is the face the name drew before: the same outline, and every line of the ear, the collar and
       the coat. Only the strands of the hair were cut anew (31 December 2026, R2) */
    const same = await page.evaluate(() => {
      const X = window.__game.PT(), out = [];
      for (const seed of ['Rosalind Pemberton', 'ruler:Aurelia Montague', 'leader:abc', 'Hiroshi Lindqvist', 'Juniper Castellano'])
        for (const old of [false, true]) {
          const a = X.cvBust(seed), b = X.ptBust(seed, {}, old), joined = b.lay;
          out.push([b.d === a.d, (a.x.match(/ d="[^"]+"/g) || []).filter(d => !joined.includes(d)), old && !joined.includes(`d="${a.h}"`) ? "hair" : ""]);
        }
      return out;
    });
    check('an empty look draws the same bust and details as before', same.every(x => x[0] && !x[1].length && !x[2]), same);
    const medSame = await page.evaluate(() => { const X = window.__game.PT(), a = X.cvMed({ seed: 'Noor Delacroix', cls: 'cv-med-s' }), b = X.cvMed({ seed: 'Noor Delacroix', cls: 'cv-med-s', look: {} });
      const d = s => s.match(/ d="[^"]+"/g) || [];return d(a).filter(x => !d(b).includes(x)); });
    check('the medallion without a look has the same paths', !medSame.length, medSame);

    /* the 25 pieces of 15 November 2026: each draws in the medallion (engraved, with a skin, facing left, grey), on a
       banknote and as a silhouette, changes the bust, and is open to all */
    const p25 = await page.evaluate(() => {
      const X = window.__game.PT(), n = window.__game.S.nation, bad = [];
      const ids = [['h', 22, 26], ['e', 6, 10], ['w', 18, 25], ['d', 20, 25], ['x', 14, 19]].flatMap(([k, a, b]) => Array.from({ length: b - a }, (_, i) => [k, a + i]));
      const b0 = X.ptBust('Ottoline Varga', {}, false);
      for (const [k, v] of ids) {
        const L = { [k]: v };
        for (const look of [L, Object.assign({ s: 5 }, L), Object.assign({ f: 1 }, L)]) {
          const m = X.cvMed({ seed: 'Ottoline Varga', look, old: true });
          if (/NaN|undefined/.test(m) || !m.includes('<svg')) bad.push(k + v + ' medallion');
        }
        const b = X.ptBust('Ottoline Varga', L, false);
        if (b.lay === b0.lay) bad.push(k + v + ' draws nothing');
        if (/NaN|undefined/.test(X.ptBustArt('t' + k + v, b, '#333', 50, 20, 1, 1, false))) bad.push(k + v + ' banknote');
        if (/NaN|undefined/.test(X.ptSilhouette({ seed: 'Ottoline Varga', look: L }, '#000'))) bad.push(k + v + ' silhouette');
        if (!X.ptHas(n, k + v)) bad.push(k + v + ' not open');
      }
      return { n: ids.length, bad };
    });
    check('the 25 pieces of 15 November draw in the medallion, on a banknote and as a silhouette, and are open to all', p25.n === 25 && p25.bad.length === 0, p25);

    /* ten more of everything (19 December 2026): the drawings are a lazy page (/lazy/ptmore.js); once it is in, each new
       piece changes the bust and draws in the medallion (engraved, with a skin, facing left, grey), on a banknote and
       as a silhouette; the rings, the inks and the nicknames are there; all open to all; and the Office's leader wears
       them, in the new inks' own clothes */
    const p10 = await page.evaluate(async () => {
      const T = window.EDICTUM_PROBE.pt10(), X = window.__game.PT(), n = window.__game.S.nation, bad = [], P = T.PT10, N = T.PT10_N;
      T.pt10Mod(); for (let i = 0; i < 100 && !T.ptHook(); i++) await new Promise(r => setTimeout(r, 100));
      if (!T.ptHook()) return { bad: ['the drawings never arrived'] };
      const rows = Object.fromEntries(T.PT_ROWS.map(r => [r[0], r[2]]));
      for (const k of ['h', 'e', 'w', 'd', 'x', 's']) if (rows[k].length !== P[k] + 10 + ({ h: 5, w: 33, d: 19, x: 26, s: 1 }[k] || 0) /* the Stained Glass Pack's halo and spectacles, the Club's three helmets and wreaths, the State Banquet Pack's chef's hat and napkin, the Floating World Pack's sedge hat and fox mask, the Medieval Pack's coif and crown, the Saga Pack's cloak, the Retro Pack's headphones and sunglasses, the Nation Identity Card Pack's lanyard, the Signature Set's pen in the pocket; and round two of 31 December: twenty free and forty-four of the Shop's packs; the Once Upon a Nation Pack's bonnet, hood and nose */ || rows[k].slice(P[k], P[k] + 10).join() !== N[k].join()) bad.push(k + ': ten new names after the older ' + P[k]);
      const seed = 'Ottoline Varga', b0 = T.ptBust(seed, { h: 0 }, false), b0s = T.ptBust(seed, { h: 0, s: 3 }, false);
      for (const k of ['h', 'e', 'w', 'd', 'x', 's']) for (let v = P[k]; v < P[k] + 10; v++) {
        const L = k === 's' ? { h: 0, s: v } : k === 'h' ? { [k]: v } : { h: 0, [k]: v }, b = T.ptBust(seed, L, false);
        if (b.lay === (k === 's' ? b0s.lay : b0.lay)) bad.push(k + v + ' draws nothing');
        for (const look of [L, Object.assign({ s: 5 }, L), Object.assign({ f: 1 }, L)]) { const m = T.cvMed({ seed, look, old: true }); if (/NaN|undefined/.test(m) || !m.includes('<svg')) bad.push(k + v + ' medallion'); }
        if (/NaN|undefined/.test(X.ptBustArt('t' + k + v, b, '#333', 50, 20, 1, 1, false))) bad.push(k + v + ' banknote');
        if (/NaN|undefined/.test(T.ptSilhouette({ seed, look: L }, '#000'))) bad.push(k + v + ' silhouette');
        if (k !== 's' && !X.ptHas(n, k + v)) bad.push(k + v + ' not open');
      }
      for (let r = P.r; r < P.r + 10; r++) { if (!T.PT_RING_N[r]) bad.push('ring ' + r); if (!T.cvMed({ seed, look: { h: 0 }, ring: r }).includes('cv-rg' + r)) bad.push('ring ' + r + ' on the medallion'); }
      const mk = document.getElementById('pt-masks-10'); for (let r = P.r; r < P.r + 10; r++) if (!mk || !mk.textContent.includes('.cv-rg' + r + '::after')) bad.push('ring ' + r + ' mask');
      const inks = ['vermilion', 'rose', 'saffron', 'olive', 'turquoise', 'cobalt', 'indigo', 'sepia', 'irongall', 'silver'];
      for (const i of inks) { const x = T.PT_INKS.find(q => q[0] === i); if (!x || !/^var\(--pti-/.test(x[2]) || !getComputedStyle(document.documentElement).getPropertyValue('--pti-' + i).trim()) bad.push('ink ' + i); }
      if (T.PT_INKS[T.PT_INKS.length - 1][0] !== 'flag') bad.push('the flag ink stays last');
      const nk = T.PT_NICKS.map(q => q[0]); if (nk.length !== new Set(nk).size || nk.length < 20) bad.push('nicknames ' + nk.length);
      /* the Office: the leader's look and ink as they are, and a picture for each in the leader's files */
      const look = { s: P.s + 4, h: P.h + 3, e: P.e + 5, w: P.w + 7, d: P.d + 9, x: P.x + 8 }, m = JSON.parse(JSON.stringify(n));
      m.rpt = Object.assign({}, m.rpt || {}, { l: look, i: 'turquoise' });
      const K = T.ofcLook(m); for (const k of Object.keys(look)) if (K[k] !== look[k]) bad.push('office ' + k + ' ' + K[k]);
      if (K.ink !== 'turquoise') bad.push('office ink ' + K.ink);
      const core = await (await fetch('/office/leader-core.json')).json(), tq = await (await fetch('/office/leader-turquoise.json')).json();
      if (!core.s[look.s] || !core.h.dark[look.h] || !core.e.grey[look.e] || !core.w[look.w] || !core.x[look.x] || !tq.d[look.d]) bad.push('office pictures');
      if ([core.s.length, core.h.early.length, core.e.dark.length, core.w.length, core.x.length, tq.d.length].join() !== [P.s + 10, P.h + 15, P.e + 10, P.w + 43, P.x + 36, P.d + 29].join()) bad.push('office rows');
      return { n: 60, bad };
    });
    check('ten more of everything (19 Dec): each piece draws once its drawings arrive, with the rings, inks and nicknames, open to all and worn in the Office', p10.bad.length === 0, p10);

    /* Make the nation your own: Customise your leader, with its reward, opening Portraits on the head of government */
    await go('help'); await page.waitForSelector('.help .help-sec');
    await page.evaluate(() => { const b = document.querySelector('[data-act="help-tg"][data-k="tut"]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }); // How to play folds its sections (2026-11-20)
    const row = await page.evaluate(() => { const li = document.querySelector('#help-tut li[data-k="portrait"]'); return li ? { tag: ((li.querySelector('.tut-rw') || {}).textContent || '').replace(/\s+/g, ' '), btn: !!li.querySelector('[data-act="tut-go"][data-to="cz-sec-r"]') } : null; });
    check('Make the nation your own asks to customise the leader, for 10 land credits, 50 goods, 50 food and 100 timber', !!row && /\+10 land ?50 goods ?50 food ?100 timber/.test(row.tag) && row.btn, row);
    await page.evaluate(() => { const l = document.querySelector('#help-tut li[data-k="portrait"]'); if (l) l.scrollIntoView(); });
    await page.screenshot({ path: OUT + '/portraits-charter-1280.png' });
    if (row && row.btn) {
      await page.click('#help-tut li[data-k="portrait"] [data-act="tut-go"]');
      check('its button opens Customise › Portraits on the leader', await until(() => page.evaluate(() => location.hash === '#customise/portraits' && !!document.querySelector('#cz-sec-r #pt-p-lead.on'))));
    }

    /* the Cabinet tab: an Edit portrait for the leader and each minister */
    await go('government/cabinet');
    check('Edit portrait on the leader and every minister', await until(() => page.evaluate(() => document.querySelectorAll('[data-act="pt-edit"]').length === 8)));
    await page.click('#pt-edit-fin');
    check('it opens Customise › Portraits on that minister', await until(() => page.evaluate(() => location.hash === '#customise/portraits' && !!document.querySelector('#cz-sec-r .pt-p.on#pt-p-fin'))));
    /* a minister's own look: a top hat and a monocle */
    await page.waitForSelector('#pte-o');
    await pick(page, 'xf', 1); await pick(page, 'w', 4);
    check('the tile chosen is marked, and it alone', await page.evaluate(() => [...document.querySelectorAll('#pte-o [data-row="w"] .pte-t[aria-pressed="true"] .pte-tn')].map(o => o.textContent).join('|') === 'Top hat'));
    check('each tile has its picture', await until(() => page.evaluate(() => { const t = [...document.querySelectorAll('#pte-o .pte-t')]; return t.length > 60 && t.every(b => b.querySelector('.pte-ar svg')); })));
    /* the desk's task "Save a design in one of the Studios", first on today's desk (VIT-9N5OM) */
    await edit((n, now) => { const d = new Date(now), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); n.dd = { d: day, t: now, q: [['std', 1, 'food', 'timber'], ['iss', 5, 'iron', 'oil'], ['visit', 1, 'food', 'goods']], c: [0, 0, 0], p: [0, 0, 0] }; });
    const desk = () => page.evaluate(() => { const D = window.__game.S.nation.dd; return [D.q[0][0], D.c[0], D.p[0]].join(); }), deskWas = await desk();
    check('an unsaved draft is marked on the minister', await page.evaluate(() => /Unsaved/.test(document.getElementById('pt-p-fin').textContent)));
    await page.click('#pt-save');
    let n = await nation();
    const finName = await page.evaluate(() => window.__game.PT().cabOf(window.__game.S.nation).fin.nm);
    const deskNow = await desk();
    check('the save ends the desk’s task to save a design in one of the Studios', deskWas === 'std,0,0' && deskNow === 'std,1,1', { deskWas, deskNow });
    check('the minister’s look is saved with their name', n.cpt && n.cpt.fin && n.cpt.fin.l.w === 4 && n.cpt.fin.l.x === 1 && n.cpt.fin.n === finName, n.cpt);
    await page.screenshot({ path: OUT + '/portraits-minister-1280.png' });

    /* the dress code: Military dresses the cabinet; codes with pieces not yet earned are shut */
    await page.click('#pt-c-military');
    n = await nation();
    check('the dress code is saved', n.cdc === 'military');
    check('codes needing earned pieces are shut', await page.evaluate(() => ['classical', 'revolutionary', 'academic'].every(k => document.getElementById('pt-c-' + k).disabled) && !document.getElementById('pt-c-court').disabled));
    const looks = await page.evaluate(() => { const X = window.__game.PT(), n = window.__game.S.nation, cab = X.cabOf(n); return ['fin', 'def'].map(pf => cab[pf] ? X.ptMinLook(n, pf, cab[pf]) : null); });
    check('a minister wears the code under their own choices', looks[0] && looks[0].w === 4 && looks[0].d === 3 && looks[1] && looks[1].w === 5 && looks[1].d === 3, looks);
    check('a candidate for a post wears the code', await page.evaluate(() => { const X = window.__game.PT(); return X.ptCand(window.__game.S.nation, { nm: 'Quentin Blackwood' }, 40).look.w === 5; }));

    /* the head of government: a crown can be tried on, but only saved once earned */
    await page.click('#pt-p-lead');
    await pick(page, 'w', 2);
    check('the crown is marked as earned in play', await page.evaluate(() => /Crown.*To earn/.test(document.getElementById('pt-w-2').textContent)));
    check('a piece not yet earned cannot be saved', await page.evaluate(() => document.getElementById('pt-save').disabled && /Not yet earned/.test(document.getElementById('pte-l').textContent)));
    await edit(n => { n.lt = Date.now() - 31 * 86400000; });
    n = await nation();
    check('thirty days in office earn the crown, for good', (n.ptu || []).includes('w2'), n.ptu);
    const msg = await page.evaluate(() => { const G = window.__game, X = G.PT(), old = G.clone(G.S.nation), n = G.clone(old); n.ptu = (n.ptu || []).filter(k => k !== 'w2'); return X.ptCommit(n, old, Date.now()); });
    check('a toast says so, with a link to Portraits', msg.some(m => /the Crown/.test(m.m) && m.links.some(l => l.kind === 'portrait' && l.id === 'w2')), msg);
    await page.evaluate(() => window.__game.render());
    check('now it can be saved', await page.evaluate(() => !document.getElementById('pt-save').disabled));
    await pick(page, 'e', 1); await pick(page, 'i', 'navy'); await pick(page, 'r', 1);
    await page.click('#pt-save');
    n = await nation();
    check('the leader’s look, ink and ring are saved', n.rpt && n.rpt.l && n.rpt.l.w === 2 && n.rpt.l.e === 1 && n.rpt.i === 'navy' && n.rpt.r === 1 && !!n.rpt.b, n.rpt);
    check('saving it ticks Customise your leader', (n.tut && n.tut.lc || []).includes('portrait'), n.tut);
    await page.screenshot({ path: OUT + '/portraits-leader-1280.png' });

    /* the Cabinet tab shows it: the ink, the ring, the caption */
    await go('government/cabinet');
    const head = await page.evaluate(() => { const m = document.querySelector('.cv-lead>.cv-med'); return { cls: m.className, color: getComputedStyle(m).color, cap: (document.querySelector('.cv-lead .pt-cap') || {}).textContent || '' }; });
    check('the leader’s medallion has the ink and the ring', /cv-rg1/.test(head.cls) && head.color !== 'rgb(124, 94, 32)', head);
    check('the caption reads from the records', /Born in .* · in office since/.test(head.cap), head.cap);
    await page.screenshot({ path: OUT + '/portraits-cabinet-1280.png' });

    /* a renamed leader keeps the face */
    const before = await page.evaluate(() => document.querySelector('.cv-lead>.cv-med').outerHTML), seed0 = await page.evaluate(() => window.__game.PT().ptLeadSeed(window.__game.S.nation));
    check('naming the leader kept the face drawn before the name', /^leader:/.test(seed0), seed0);
    await edit(n => { n.ruler = 'Aurelia Montague-Vell'; });
    n = await nation();
    check('a rename keeps the seed the face came from', n.rpt.s === seed0, n.rpt);
    await page.evaluate(() => window.__game.render());
    check('and the face stays the same', await page.evaluate(b => document.querySelector('.cv-lead>.cv-med').outerHTML === b, before));

    /* nicknames: earned in office, then worn */
    await edit(n => { n.tly = Object.assign({}, n.tly); n.tly.build = (n.ptz ? n.ptz.b : 0) + 25; });
    n = await nation();
    check('twenty-five buildings in office earn “the Builder”', n.ptz && n.ptz.k.includes('builder'), n.ptz);
    await go('customise/portraits');
    await page.click('#pt-p-lead');
    await pick(page, 'k', 'builder');
    await page.click('#pt-save');
    n = await nation();
    check('the nickname is saved', n.rpt.k === 'builder');
    await go('government/cabinet');
    check('the nickname follows the name', await page.evaluate(() => /the Builder/.test(document.querySelector('.cv-lead .leader-n').textContent)));

    /* banknotes: the leader's look is engraved */
    const notes = await page.evaluate(() => { const X = window.__game.PT(), n = window.__game.S.nation, c = X.cuOf(n), a = X.cuNoteSVG(n, c), b = X.cuNoteSVG(Object.assign({}, n, { rpt: undefined }), c); return { ok: a.length > 1000, diff: a !== b }; });
    check('the banknote engraves the saved look', notes.ok && notes.diff, notes);

    /* a minister who takes over brings their face; the one who left hangs in the Museum as they looked */
    const was = await page.evaluate(() => { const X = window.__game.PT(), n = window.__game.S.nation, m = X.cabOf(n).fin; return { fin: m.nm, look: X.ptMinLook(n, 'fin', m) }; });
    await edit((n, now, G) => { G.PT().succeed(n, 'fin'); });
    n = await nation();
    check('the new leader keeps the face they had as a minister', n.ruler === was.fin && n.rpt.s === was.fin && n.rpt.f === 'fin' && n.rpt.l.w === was.look.w && n.rpt.l.d === was.look.d, { r: n.rpt, was });
    const past = (n.cuS || [])[n.cuS.length - 1] || {};
    check('the one who left keeps their portrait on file', past.p && past.p.s === seed0 && past.p.l.w === 2 && past.p.i === 'navy' && past.p.k === 'builder', past);
    check('a new leader starts without a nickname', !n.rpt.k);
    await go('government/cabinet');
    check('the caption says where they came from', await page.evaluate(() => /Formerly Finance Minister/.test((document.querySelector('.cv-lead .pt-cap') || {}).textContent || '')));
    await page.evaluate(() => { window.__game.S.muHall = 'leaders'; }); await go('museum');
    check('the Museum hangs the former leader', await until(() => page.evaluate(() => { const f = document.querySelector('.pt-former'); return !!f && /Aurelia Montague/.test(f.textContent) && /the Builder/.test(f.textContent) && !!f.querySelector('.cv-rg1'); })));
    await page.screenshot({ path: OUT + '/portraits-museum-1280.png', fullPage: false });

    /* the court painter's edict, in the manner of the old emperors */
    await edit((n, now) => { n.inbox = [{ id: 'pt-court-painter', t: now }]; });
    await page.evaluate(() => window.__game.answer('pt-court-painter', 1));
    n = await nation();
    check('the emperors’ answer paints a laurel wreath and an ermine robe in a laurel ring', n.rpt.l.w === 1 && n.rpt.l.d === 7 && n.rpt.r === 2, n.rpt);
    check('and earns all three', ['w1', 'd7', 'r2'].every(k => (n.ptu || []).includes(k)), n.ptu);
    check('the sitting is filed for the Dispatch', (n.log || []).some(l => l.k === 'portrait' && l.a === 'emperor'));

    /* more hair and dress, and a skin colour, all open from the start; picked from the list or the swatches */
    await go('customise/portraits');
    await page.click('#pt-p-lead');
    const H = await tiles(page, 'h'), D = await tiles(page, 'd'); await tab(page, 'face');
    const open = { h: H.length, d: D.length, s: await page.evaluate(() => document.querySelectorAll('#cz-sec-r [data-row="s"] .pt-ink').length), shut: H.filter(o => o[0] >= 10 && o[2] === 'To earn').length + D.filter(o => o[0] >= 9 && o[2] === 'To earn').length };
    check('thirty-nine kinds of hair, thirty-four of dress and twenty skins (the silhouette, engraved in line and eighteen colours), the new ones open', open.h === 39 && open.d === 34 && open.s === 20 && open.shut === 0, open);
    await pick(page, 'h', 11);
    check('a tile sets the part', await page.evaluate(() => window.__game.PT().PT.dr.lead.l.h === 11));
    await page.fill('#pt-find-h', 'curl');
    check('the find box narrows the tiles', await page.evaluate(() => { const t = [...document.querySelectorAll('#pte-o [data-row="h"] .pte-tn')].map(x => x.textContent); return t.length > 0 && t.length < 6 && t.every(x => /curl/i.test(x)); }));
    await page.fill('#pt-find-h', '');
    await pick(page, 's', 3);
    check('a skin swatch is chosen', await page.evaluate(() => document.getElementById('pt-s-3').getAttribute('aria-pressed') === 'true' && /Light/.test(document.getElementById('pt-l-s').parentNode.textContent)));
    await page.click('#pt-rand'); await page.click('#pt-8-0');
    check('Eight new faces keeps the face, and so the skin colour', await page.evaluate(() => document.querySelectorAll('.pte-8 button').length === 8 && window.__game.PT().PT.dr.lead.l.s === 3));
    await page.click('#pt-step');
    check('Undo takes the face off again', await page.evaluate(() => window.__game.PT().PT.dr.lead.l.h === 11));
    await pick(page, 'h', 16); await pick(page, 'd', 12);
    await page.click('#pt-save');
    n = await nation();
    check('the skin, the hair and the dress are saved', n.rpt.l.s === 3 && n.rpt.l.h === 16 && n.rpt.l.d === 12, n.rpt.l);
    await go('government/cabinet');
    const face = await page.evaluate(() => { const m = document.querySelector('.cv-lead>.cv-med'); return { skin: !!m.querySelector('path.s[fill="#deae88"]'), eye: !!m.querySelector('path.m'), clothes: !!m.querySelector('path.c') }; });
    check('the medallion is drawn in the skin colour, with the face’s features, and the clothes and hair in the ink', face.skin && face.eye && face.clothes, face);
    /* the same note, but for the ids each drawing numbers afresh */
    const plain = await page.evaluate(() => { const X = window.__game.PT(), n = window.__game.S.nation, c = X.cuOf(n), l = Object.assign({}, n.rpt.l), q = s => s.replace(/(id="|#)([a-zA-Z]+)\d+/g, '$1$2'); delete l.s;
      return q(X.cuNoteSVG(n, c)) === q(X.cuNoteSVG(Object.assign({}, n, { rpt: Object.assign({}, n.rpt, { l }) }), c)); });
    check('the banknote stays engraved in one ink', plain);
    const all = await page.evaluate(() => { const X = window.__game.PT(), out = []; for (let h = 0; h < 20; h++) for (const s of [0, 4]) out.push(X.ptBust('Mirela Oduya', { h, s, d: h % 14 }, h % 3 === 0).lay.length > 500); return out.every(Boolean); });
    check('every kind of hair and dress draws, engraved and in a skin colour', all);
    await page.screenshot({ path: OUT + '/portraits-skin-1280.png' });

    /* a choice draws the portrait and the marks, not the page: the page and the list of tiles stay where they were, and the
       game's own redraw (the clock, another tab's save) changes nothing the reader sees */
    await go('customise/portraits'); await tab(page, 'hair');
    const spot = () => page.evaluate(() => [Math.round(scrollY), document.getElementById('pte-o').scrollTop, Math.round(document.getElementById('pt-h-24').getBoundingClientRect().top), document.activeElement.id].join());
    await page.evaluate(() => { document.getElementById('pt-h-24').scrollIntoView({ block: 'center' }); document.getElementById('pt-h-24').focus({ preventScroll: true }); });
    const at0 = await spot(); await page.evaluate(() => document.getElementById('pt-h-24').click()); await sleep(300); const at1 = await spot();
    check('a tile keeps its place, the page its scroll and the tile the focus', at0 === at1, [at0, at1]);
    await page.evaluate(() => { window.__game.S.dirtyTest = 1; window.__game.render(); }); await sleep(300); const at2 = await spot();
    check('and so after the game draws the page again', at0 === at2 && await page.evaluate(() => document.getElementById('pt-h-24').getAttribute('aria-pressed') === 'true' && !!document.querySelector('#pt-h-24 .pte-ar svg')), [at0, at2]);
    await page.click('#pt-undo');

    /* the Mayan Pack's pieces: left out while the pack is not on sale, tried on while it is, saved once held, and shown on
       another nation's portrait only while the Shop says that nation holds them */
    await go('customise/portraits'); await page.click('#pt-p-lead');
    const has = async (k, L) => (await tiles(page, k)).filter(([v, , b]) => L.includes(v) && (!b || b === 'Shop' || b === 'New')).map(([v]) => v);
    const hid = { h: await has('h', [20, 21]), w: await has('w', [11, 12, 13]) }; await tab(page, 'frame'); hid.ink = await page.evaluate(() => !!document.getElementById('pt-i-jade'));
    check('the Mayan Pack’s pieces stay out of the lists while the pack is not on sale', !hid.h.length && !hid.w.length && !hid.ink, hid);
    await page.evaluate(() => { window.__game.SHOP.SHOP.cfg = { on: true, env: 'live', token: '', prices: { mayapack: 'pri_x' }, now: Date.now(), until: Date.UTC(2027, 1, 2) }; window.__game.render(); });
    await sleep(300);
    const shopOf = async k => (await tiles(page, k)).filter(t => t[2] === 'Shop').map(t => t[0]), offer = { w: await shopOf('w'), h: await shopOf('h'), x: await shopOf('xc') }; await tab(page, 'frame'); offer.ink = await page.evaluate(() => !!document.querySelector('#pt-i-jade.pt-ink-s'));
    check('on sale, they join the lists to be tried on: four headdresses, two hairstyles, the mirror, the jade ink', canon(offer.w) === canon([11, 12, 13, 64]) && canon(offer.h) === canon([20, 21]) && offer.x.includes(46) && offer.ink, offer);
    check('a Shop piece’s tile says which pack it is from', (await tab(page, 'clothes'), await page.evaluate(() => /Mayan Pack/.test(document.getElementById('pt-w-11').title))));
    await pick(page, 'w', 11); await pick(page, 'i', 'jade'); await sleep(200);
    const tryOn = await page.evaluate(() => ({ save: document.getElementById('pt-save').disabled, shop: !!document.querySelector('.pt-warn-s #pt-shop') }));
    check('tried on, the quetzal headdress and the jade ink cannot be saved yet, and the pack is a click away', tryOn.save && tryOn.shop, tryOn);
    await edit(n => { const c = n.cz || {}; n.cz = Object.assign({}, c, { u: [...new Set([...(c.u || []), 'rp-quetzal', 'rp-jaguar', 'rp-headband', 'rp-crest', 'rp-jadetail', 'rp-collar', 'rp-cape', 'rp-mantle', 'rp-spools', 'rp-nosebead', 'rp-fretring', 'rp-jade', 'rp-maize', 'rp-mirror', 'te-fret', 'cd-stela', 'cn-numerals'])] }); });
    await sleep(300);
    check('once the pack is held, the same look can be saved', await until(() => page.evaluate(() => !document.getElementById('pt-save').disabled && !document.querySelector('.pt-warn-s'))));
    await page.click('#pt-save');
    n = await nation();
    check('the headdress and the ink are saved', n.rpt.l.w === 11 && n.rpt.i === 'jade', n.rpt);
    const seen = await page.evaluate(() => { const X = window.__game.PT(), me = window.__game.S.nation, other = JSON.parse(JSON.stringify(me)); other.seed = 'another nation';
      return { mine: X.ptLead(me).look.w, ink: !!X.ptInk(me), theirs: X.ptLead(other).look.w, theirInk: X.ptInk(other) }; });
    check('another nation’s record shows them only while its finery has them', seen.mine === 11 && seen.ink && seen.theirs === undefined && seen.theirInk === null, seen);
    /* the other packs' two pieces each: offered while their own pack sells (not the Mayan Pack's), named after it, and the
       Founder's Package brings the Identity Card Pack's two */
    await page.evaluate(() => { window.__game.SHOP.SHOP.cfg = { on: true, env: 'live', token: '', prices: { orpack: 'pri_o', cartopack: 'pri_c' }, now: Date.now(), until: Date.UTC(2027, 1, 2) }; window.__game.render(); });
    await sleep(300);
    const other = { w: (await tiles(page, 'w')).filter(t => t[2] === 'Shop').map(t => t.slice(0, 2)), x: (await tiles(page, 'xe')).filter(t => t[2] === 'Shop').map(t => t.slice(0, 2)) }; await tab(page, 'frame');
    Object.assign(other, await page.evaluate(() => ({ tyr: !!document.querySelector('#pt-i-tyrian.pt-ink-s'), holo: !!document.getElementById('pt-i-holo') })));
    check('on sale, the Old Republic Pack offers its helmet, lion’s hood and Tyrian ink, the Cartographer’s Pack its pencil; packs not on sale offer nothing',
      canon(other.w) === canon([[15, 'Legionary helmet'], [59, 'Lion-skin hood']]) && canon(other.x) === canon([[12, 'Pencil behind the ear']]) && other.tyr && !other.holo, other);
    const rings = (await tiles(page, 'r')).map(t => t[1]);
    check('the rings offer the Compass ring but not the Keystone, Microprint or Acanthus rings', rings.includes('Compass') && !rings.some(r => /^(Keystone|Microprint|Acanthus)/.test(r)), rings);
    await pick(page, 'w', 15); await sleep(200);
    const warn = await page.evaluate(() => { const w = document.querySelector('.pt-warn-s'); return { t: w && w.textContent, p: w && [...w.querySelectorAll('[data-act="pt-shop"]')].map(b => b.dataset.p), save: document.getElementById('pt-save').disabled }; });
    check('tried on, the helmet names its own pack and the button goes there', /Old Republic Pack/.test(warn.t || '') && canon(warn.p) === canon(['orpack']) && warn.save, warn);
    await page.click('#pt-shop'); await sleep(300);
    check('which opens the Old Republic Pack in the Shop, showing the helmet on the leader', await until(() => page.evaluate(() => document.querySelectorAll('.shop-dr .shop-orpack .shp-tiles .shp-a[data-k="portrait"] .cv-med').length === 4)));
    await go('customise/portraits'); await page.click('#pt-p-lead'); if (await page.$('#pt-undo')) await page.click('#pt-undo');
    await page.evaluate(() => { window.__game.SHOP.SHOP.cfg = { on: true, env: 'live', token: '', prices: { founder: 'pri_f' }, now: Date.now(), until: Date.UTC(2027, 1, 2) }; window.__game.render(); });
    await sleep(300);
    await tab(page, 'frame'); const fnd = { holo: await page.evaluate(() => !!document.querySelector('#pt-i-holo.pt-ink-s')) }; await tab(page, 'clothes'); fnd.x9 = await page.evaluate(() => /Founder’s Package/.test((document.getElementById('pt-xc-9') || {}).title || ''));
    check('the Founder’s Package on sale offers its rosette, and the card pack’s Hologram ink with it', fnd.holo && fnd.x9, fnd);
    await page.evaluate(() => { window.__game.SHOP.SHOP.cfg = null; });

    /* a saved look survives a reload */
    await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation);
    const n2 = await nation();
    check('looks, code and earned pieces survive a reload', canon(n2.rpt) === canon(n.rpt) && n2.cdc === 'military' && canon(n2.cpt) === canon(n.cpt) && (n2.ptu || []).length === (n.ptu || []).length, { a: n2.rpt, b: n.rpt });
    check('desktop: no page errors', t.errors.length === 0, t.errors);
    await t.ctx.close();
  }
  /* ── mayors, in a nation of their own with a capital settled ── */
  {
    const t = await start('light', { width: 1280, height: 900 }), { page, edit, nation, go } = t;
    /* mayors sit too: a row of their own under the cabinet, the look kept on the mayor's record and drawn on the city's
       page, and an Edit portrait there that opens the editor on them */
    await go('nation');
    await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
    const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
    await go('customise/portraits');
    check('with no mayor, the editor says where mayors come from', await page.evaluate(() => !!document.querySelector('#cz-sec-r .pt-my-none') && !document.querySelector('.pt-who-my')));
    const cid = await page.evaluate(() => { const n = window.__game.S.nation; return Array.isArray(n.cities) && n.cities[0] ? n.cities[0].id : null; });
    check('the nation has a city for a mayor', !!cid, cid);
    await edit((n, now, G, id) => { n.cities.find(x => x.id === id).my = { nm: 'Ottoline Brack', tr: 'builder', t: now }; }, cid);
    await go('customise/portraits');
    const myRow = await page.evaluate(id => { const b = document.getElementById('pt-p-my-' + id); return b ? { on: b.classList.contains('on'), row: !!b.closest('.pt-who-my'), med: !!b.querySelector('svg') } : null; }, cid);
    check('a mayor gets a place, with a face, in the Mayors row', !!myRow && myRow.row && myRow.med && !myRow.on, myRow);
    const mayorMed = id => page.evaluate(id => { const X = window.__game.PT(), n = window.__game.S.nation, c = n.cities.find(x => x.id === id); return X.cxMayorMed({ id, fn: n }, X.cxCityExtras(c).my, 'x'); }, id);
    const med0 = await mayorMed(cid);
    await page.click('#pt-p-my-' + cid);
    const sheet = await page.evaluate(() => ({ pf: document.querySelector('#cz-sec-r .pt-pf').textContent, nm: document.querySelector('#cz-sec-r .pt-nm').textContent, cp: document.querySelector('#cz-sec-r .pt-cp').textContent,
      }));
    await tab(page, 'frame'); sheet.lead = await page.evaluate(() => !!document.querySelector('#pte-o [data-row="i"], #pte-o [data-row="nick"]')); sheet.ring = await page.evaluate(() => !!document.querySelector('#pte-o [data-row="r"]'));
    check('the sheet names the mayor, the city and the trait, with a ring but without the leader’s ink and nickname', sheet.ring && /^Mayor of ./.test(sheet.pf) && sheet.nm === 'Ottoline Brack' && /Master builder · in office since/.test(sheet.cp) && !sheet.lead, sheet);
    await pick(page, 'h', 12); await pick(page, 'e', 1);
    check('the mayor’s draft is marked in the row', await page.evaluate(id => /Unsaved/.test(document.getElementById('pt-p-my-' + id).textContent), cid));
    await page.click('#pt-save');
    const n = await nation();
    const rec = n.cities.find(c => c.id === cid);
    check('the look is saved on the mayor’s record', !!rec && !!rec.my && !!rec.my.l && rec.my.l.h === 12 && rec.my.l.e === 1 && rec.my.nm === 'Ottoline Brack', rec && rec.my);
    check('a toast says where it shows', await until(() => page.evaluate(() => window.__game.PT().toasts().some(m => /Ottoline Brack’s portrait is saved\. It shows on .+’s page/.test(m)))));
    const plainIds = s => s.replace(/(id="|#)([a-zA-Z]+)\d+/g, '$1$2');
    check('the city’s page draws the mayor in that look', plainIds(med0) !== plainIds(await mayorMed(cid)));
    await page.evaluate(() => document.querySelector('#cz-sec-r .pt-who').scrollIntoView());
    await page.screenshot({ path: OUT + '/portraits-mayor-1280.png' });
    const kept = await page.evaluate(() => window.__game.PT().cxCityExtras({ id: 'c1', my: { nm: 'Ada Brack', tr: 'builder', t: 5, l: { h: 3, e: 1.5, w: 999, Q: 2, x: -1, zz: 1 } } }).my);
    check('a look survives the city record’s checks, and nothing else in it does', JSON.stringify(kept.l) === '{"h":3}', kept);
    await go('cities');
    await page.evaluate(id => { const G = window.__game; G.S.cxSel = id; G.S.cxTab = 'ppl'; G.S.cityOpen = null; G.render(); }, cid);
    check('the city’s People tab has Edit portrait on the mayor', await until(() => page.evaluate(id => !!document.getElementById('pt-edit-my-' + id), cid)));
    await page.click('#pt-edit-my-' + cid);
    check('it opens Customise › Portraits on that mayor', await until(() => page.evaluate(id => location.hash === '#customise/portraits' && !!document.querySelector('#pt-p-my-' + id + '.on'), cid)));
    await edit((n, now, G, id) => { delete n.cities.find(x => x.id === id).my; }, cid);
    check('a mayor who leaves takes the look along, and the editor goes back to the head of government', await until(() => page.evaluate(() => !!document.querySelector('#pt-p-lead.on') && !!document.querySelector('#cz-sec-r .pt-my-none'))));
    check('mayors: no page errors', t.errors.length === 0, t.errors);
    await t.ctx.close();
  }
  /* ── replacing a minister with two officials on the transfer market: six people to compare. They stood side by side in
     columns too narrow for the words, and "Distinguished +2" was printed over "Skill" (VIT-S2PA5) ── */
  {
    const t = await start('dark', { width: 1536, height: 864 }), { page, edit, go } = t;
    await edit((n, now, G) => {
      n.cab = G.clone(G.PT().cabOf(n)); n.cab.fin.sk = 2;
      n.ska = [{ f: 'gone1', n: 'Wilhelmina Featherstone', t: now, tr: ['ambitious'], sk: 4, ag: 51, r: 'Finance Minister' }, { f: 'gone2', n: 'Bartholomew Okonkwo', t: now - 1, tr: ['beloved'], sk: 5, ag: 47, r: 'Defence Minister' }];
    });
    await go('government/cabinet');
    /* a label and its value that share a spot, or that stick out of their row */
    const clash = sel => page.evaluate(sel => {
      const rects = e => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter(x => x.width); }, bad = [];
      const rows = [...document.querySelectorAll(sel + ' .cv-stat')], words = rows.map(r => r.querySelector('.cv-sw').textContent.trim());
      for (const row of rows) {
        const a = row.querySelector('.cv-sl'), v = row.querySelector('.cv-sw'), box = row.getBoundingClientRect(), what = `${a.textContent} | ${v.textContent.trim()} in ${Math.round(box.width)}`;
        if (rects(a).some(x => rects(v).some(y => x.right > y.left && x.left < y.right && x.bottom > y.top + 2 && x.top < y.bottom - 2))) bad.push(what);
        if ([...rects(a), ...rects(v)].some(y => y.right > box.right + 1 || y.left < box.left - 1)) bad.push('out: ' + what);
      }
      return { cols: document.querySelectorAll(sel + ' .cv-col').length, words, bad };
    }, sel);
    for (const [name, sel, open] of [
      ['replacing a minister', '#cv-cands-fin', () => page.click('#cv-pick-fin')],
      ['choosing a successor', '.sk-succ', () => edit((n, now, G) => {
        n.skp = { pf: 'fin', nm: n.cab.fin.nm, t: now };
        G.S.result = { id: window.EDICTUM_PROBE.sk.ISSUES[0].id, o: 0, fx: 'the minister goes', t: now, before: { ...n.s }, after: { ...n.s }, enacted: [], repealed: [] }; G.S.view = 'issues';
      })],
    ]) {
      await open(); await page.waitForSelector(sel + ' .cv-col', { timeout: 8000 });
      for (const width of [1536, 1100, 732]) {
        await page.setViewportSize({ width, height: 864 }); await sleep(300);
        const c = await clash(sel);
        check(`${name}, ${width} wide: six people, and no word is printed over another`, c.cols === 6 && c.words.includes('Distinguished +2') && !c.bad.length, c);
      }
      await page.setViewportSize({ width: 1536, height: 864 });
      await page.locator(sel).screenshot({ path: OUT + `/cabinet-${sel.replace(/\W/g, '')}-1536.png` });
    }
    check('comparing six: no page errors', t.errors.length === 0, t.errors);
    await t.ctx.close();
  }
  /* ── the seven rings that are earned (31 December 2026): five with an achievement, two with the first Airport ── */
  {
    const t = await start('dark', { width: 1280, height: 900 }), { page, edit, nation, go } = t, seven = async () => (await tiles(page, 'r')).filter(x => x[0] >= 22);
    await go('customise/portraits');
    check('the seven rings are there to try on, marked as still to earn', (await seven()).length === 7 && (await seven()).every(x => x[2] === 'To earn'), await seven());
    await pick(page, 'r', 27);
    check('the Runway cannot be saved before an Airport stands', await page.evaluate(() => document.getElementById('pt-save').disabled && /Airport/.test(document.getElementById('pte-l').textContent)));
    await edit((n, now, G) => { const M = G.MAP, T = G.territory(); let c = 0; while (c < M.N && !(T.owner[c] === -1 && M.T[c] >= 2)) c++; n.loc = G.locOf(c); n.capAt = now - 60000; n.cities = [{ id: 'cap', c, nm: 'Port Alder', t: now - 9e7, b: [{ k: 'airport', d: now + 9e7 }] }]; });
    check('nor while it is being built', !((await nation()).ptu || []).includes('r27'));
    await edit((n, now) => { n.cities[0].b[0].d = now - 1000; });
    check('once it has opened, the Runway and the Flight path are held', canon(((await nation()).ptu || []).sort()) === canon(['r27', 'r28']), (await nation()).ptu);
    await page.click('#pt-save'); check('and saved on the leader', (await nation()).rpt?.r === 27, (await nation()).rpt);
    await edit((n, now) => { n.ach = Object.assign({}, n.ach, { 'bld-harb3': now }); });
    await go('achievements'); await page.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); await sleep(400);
    const cards = await page.evaluate(() => ['bld-harb3', 'exp-peak', 'cov-10', 'mus-fl3', 'mc-chart'].map(a => (document.querySelector('#ach-' + a + ' .ach-rw') || {}).textContent || a));
    check('the five achievements name their rings', cards.every((x, i) => x.includes(`the ${['Anchor', 'Mountain range', 'Morse code', 'Colonnade', 'Phases of the Moon'][i]} ring for your portraits`)), cards);
    await page.evaluate(() => document.querySelector('#ach-bld-harb3 .ach-rw button').click());
    check('and the button goes to the ring in the editor', !!(await until(() => page.evaluate(() => /customise/.test(location.hash) && document.activeElement && document.activeElement.id === 'pt-r-22'))), await page.evaluate(() => location.hash + ' ' + (document.activeElement || {}).id));
    const seen = () => page.evaluate(() => { const t = document.getElementById('pt-r-22'), o = document.getElementById('pte-o'); if (!t || !o) return false; const a = t.getBoundingClientRect(), b = o.getBoundingClientRect(); return a.top >= Math.max(0, b.top) - 1 && a.bottom <= Math.min(innerHeight, b.bottom) + 1; });
    check('and the ring is in view, in the list and on the screen', !!(await until(seen)), await page.evaluate(() => (document.getElementById('pte-o') || {}).scrollTop));
    /* the page drawn anew, as when a drawing that loads later arrives: the list is another one, at the same place. With #app
       empty the page is always drawn in full; render() leaves a page alone that would come out as it is */
    const y0 = await page.evaluate(() => { const o = window.__ptOld = document.getElementById('pte-o'), y = o.scrollTop; document.getElementById('app').innerHTML = ''; window.__game.render(); return y; });
    const place = () => page.evaluate(() => { const q = document.getElementById('pte-o'); return { now: q && q.scrollTop, other: !!q && q !== window.__ptOld }; });
    check('a new list takes up the place of the last one', y0 > 100 && !!(await until(async () => { const p = await place(); return p.other && Math.abs(p.now - y0) < 3; })), { y0, ...await place() });
    check('no script errors', !t.errors.length, t.errors); await t.ctx.close();
  }

  /* ── a phone, light and dark: the section fits and works ── */
  for (const theme of ['light', 'dark']) {
    const t = await start(theme, { width: 375, height: 812 }), { page, go } = t;
    await go('customise/portraits');
    check(`phone ${theme}: the section is open`, await until(() => page.evaluate(() => !!document.querySelector('#cz-sec-r #pte-o'))));
    await pick(page, 'e', 1); await pick(page, 'w', 4);
    check(`phone ${theme}: no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
    await page.evaluate(() => document.querySelector('#cz-sec-r .pte').scrollIntoView());
    await page.screenshot({ path: OUT + `/portraits-375-${theme}.png` });
    /* a link to a ring: below the portrait, which stays in view on a phone */
    await page.evaluate(() => window.__game.UX.unlockShow('rr-anchor'));
    const free = () => page.evaluate(() => { const t = document.getElementById('pt-r-22'), h = document.querySelector('.pte-top'); if (!t || !h) return null; const a = t.getBoundingClientRect(), b = h.getBoundingClientRect(); return { top: Math.round(a.top), low: Math.round(b.bottom), ok: a.top >= b.bottom && a.bottom <= innerHeight }; });
    check(`phone ${theme}: a link to a ring lands below the portrait`, !!(await until(async () => (await free()).ok)), await free());
    check(`phone ${theme}: no page errors`, t.errors.length === 0, t.errors);
    await t.ctx.close();
  }
} catch (e) { console.log('FAIL exception ::', e && e.stack || e); failed++; }
await browser.close(); server.close();
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
