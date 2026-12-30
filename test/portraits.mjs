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
const toasts = page => page.evaluate(() => (window.__toasts || []).join(' | '));
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);

try {
  /* ── desktop, light: everything ── */
  {
    const t = await start('light', { width: 1280, height: 900 }), { page, edit, nation, go } = t;
    const P = () => page.evaluate(() => Object.keys(window.__game.PT()));
    check('the probe has the portraits', (await P()).includes('ptBust'));

    /* a face without a look is the face the name drew before */
    const same = await page.evaluate(() => {
      const X = window.__game.PT(), out = [];
      for (const seed of ['Rosalind Pemberton', 'ruler:Aurelia Montague', 'leader:abc', 'Hiroshi Lindqvist', 'Juniper Castellano'])
        for (const old of [false, true]) {
          const a = X.cvBust(seed), b = X.ptBust(seed, {}, old), joined = b.lay;
          out.push(b.d === a.d && joined.includes(a.x) && (!old || joined.includes(`d="${a.h}"`)));
        }
      return out;
    });
    check('an empty look draws the same bust, hair and details as before', same.every(Boolean), same);
    const medSame = await page.evaluate(() => { const X = window.__game.PT(), a = X.cvMed({ seed: 'Noor Delacroix', cls: 'cv-med-s' }), b = X.cvMed({ seed: 'Noor Delacroix', cls: 'cv-med-s', look: {} });
      const d = s => (s.match(/ d="[^"]+"/g) || []).join('');return d(a) === d(b); });
    check('the medallion without a look has the same paths', medSame);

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
      for (const k of ['h', 'e', 'w', 'd', 'x', 's']) if (rows[k].length !== P[k] + 10 + ({ w: 9, x: 7 }[k] || 0) /* the Stained Glass Pack's halo and spectacles, the Club's three helmets and wreaths, the State Banquet Pack's chef's hat and napkin, the Floating World Pack's sedge hat and fox mask, the Medieval Pack's coif and crown, the Saga Pack's cloak, the Retro Pack's headphones and sunglasses, the Nation Identity Card Pack's lanyard, the Signature Set's pen in the pocket */ || rows[k].slice(P[k], P[k] + 10).join() !== N[k].join()) bad.push(k + ': ten new names after the older ' + P[k]);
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
      if ([core.s.length, core.h.early.length, core.e.dark.length, core.w.length, core.x.length, tq.d.length].join() !== [P.s + 10, P.h + 10, P.e + 10, P.w + 19, P.x + 16, P.d + 10].join()) bad.push('office rows');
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
    for (let i = 0; i < 4; i++) await page.click('#pt-w-n');
    await page.click('#pt-x-n');
    check('the steppers show the choice', await page.evaluate(() => [...document.querySelectorAll('#cz-sec-r .pt-step output')].map(o => o.textContent).join('|').includes('Top hat')));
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
    for (let i = 0; i < 2; i++) await page.click('#pt-w-n');
    check('the crown is marked as earned in play', await page.evaluate(() => /Crown.*Earned/.test(document.querySelector('#cz-sec-r .pt-rows').textContent)));
    check('a piece not yet earned cannot be saved', await page.evaluate(() => document.getElementById('pt-save').disabled && /Not yet earned/.test(document.querySelector('#cz-sec-r .pt-prev').textContent)));
    await edit(n => { n.lt = Date.now() - 31 * 86400000; });
    n = await nation();
    check('thirty days in office earn the crown, for good', (n.ptu || []).includes('w2'), n.ptu);
    const msg = await page.evaluate(() => { const G = window.__game, X = G.PT(), old = G.clone(G.S.nation), n = G.clone(old); n.ptu = (n.ptu || []).filter(k => k !== 'w2'); return X.ptCommit(n, old, Date.now()); });
    check('a toast says so, with a link to Portraits', msg.some(m => /the Crown/.test(m.m) && m.links.some(l => l.kind === 'portrait' && l.id === 'w2')), msg);
    await page.evaluate(() => window.__game.render());
    check('now it can be saved', await page.evaluate(() => !document.getElementById('pt-save').disabled));
    await page.click('#pt-e-n'); await page.click('#pt-i-navy'); await page.click('#pt-r-n');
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
    await page.click('#pt-k-builder');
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
    const open = await page.evaluate(() => ({ h: document.querySelectorAll('#pt-h-s option').length, d: document.querySelectorAll('#pt-d-s option').length, s: document.querySelectorAll('#cz-sec-r .pt-skin').length,
      shut: [...document.querySelectorAll('#pt-h-s option, #pt-d-s option')].filter(o => +o.value >= (o.parentNode.id === 'pt-h-s' ? 10 : 9) && /earned/.test(o.textContent)).length }));
    check('thirty-four kinds of hair, twenty-nine of dress and nineteen skins (the engraving and eighteen colours; ten of each since 19 Dec), the new ones open', open.h === 34 && open.d === 29 && open.s === 19 && open.shut === 0, open);
    await page.selectOption('#pt-h-s', '11');
    check('picking from the list sets the part', await until(() => page.evaluate(() => /^Curly/.test(document.querySelector('#pt-h-s').closest('.pt-o').querySelector('output').textContent))));
    await page.click('#pt-s-3');
    check('a skin swatch is chosen', await page.evaluate(() => document.getElementById('pt-s-3').getAttribute('aria-pressed') === 'true' && /Light/.test(document.getElementById('pt-l-s').parentNode.textContent)));
    await page.click('#pt-rand');
    check('Draw again keeps the skin colour', await page.evaluate(() => window.__game.PT().PT.dr.lead.l.s === 3));
    await page.selectOption('#pt-h-s', '16'); await page.selectOption('#pt-d-s', '12');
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

    /* a change keeps the control that made it where it was on the screen. On the owner's screen (15 Nov 2026) every
       change slid the page down by 107 px, which could not be made to happen here; it is copied by growing the
       section's heading, above the editor, once the change has been drawn, with the browser's own scroll anchoring off */
    await go('customise/portraits');
    const keep = async (sel, act) => {
      /* the change before still holds its control for 900 ms after its click (ptStay), and this one starts 700 ms in: once
         its last fix had scrolled the page back 143 px, the skin swatch sat under the sticky #cz-dock and the click went to
         the preview (19 Dec 2026, CI: {"t0":277,"t1":354}; the 77 px is the heading's growth over its own margin) */
      await until(() => page.evaluate(() => !window.__game.PT().PT.keep), 3000);
      await page.evaluate(() => { const h = document.querySelector('#cz-sec-r > h2'); if (h) h.style.marginTop = ''; });
      await page.evaluate(s => { const e = document.querySelector(s), d = document.getElementById('cz-dock'); scrollBy(0, e.getBoundingClientRect().top - 420); const b = d ? d.getBoundingClientRect().bottom : 0; if (b > 380) scrollBy(0, -(b - 380)); }, sel);
      await sleep(300);
      const t0 = await page.evaluate(s => {
        document.documentElement.style.overflowAnchor = 'none';
        /* armed by the change itself (the click, or the pick from a list), so a late redraw from an earlier step cannot
           grow the heading before the control is pressed: on CI (27 Nov 2026) one did, the stepper slid 77 px and the
           mouse clicked the empty page above it */
        let armed = false; const arm = () => { armed = true; };
        for (const t of ['click', 'input', 'change']) addEventListener(t, arm, { capture: true, once: true });
        const o = new MutationObserver(() => { if (!armed) return; o.disconnect(); const h = document.querySelector('#cz-sec-r > h2'); if (h) h.style.marginTop = '107px'; });
        o.observe(document.getElementById('app'), { childList: true, subtree: true, attributes: true });
        return document.querySelector(s).getBoundingClientRect().top;
      }, sel);
      await act(sel); await sleep(700);
      const t1 = await page.evaluate(s => { document.documentElement.style.overflowAnchor = ''; return document.querySelector(s).getBoundingClientRect().top; }, sel);
      return { t0: Math.round(t0), t1: Math.round(t1), grew: await page.evaluate(() => (document.querySelector('#cz-sec-r > h2') || {}).style?.marginTop) };
    };
    const at = async s => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
    const h0 = await page.evaluate(() => document.getElementById('pt-h-s').value);
    let k = await keep('#pt-h-n', async s => { const [x, y] = await at(s); await page.mouse.click(x, y); });
    check('a stepper keeps its arrow under the pointer when the page above it grows', k.grew === '107px' && Math.abs(k.t1 - k.t0) <= 2, k);
    check('and the step is taken', await page.evaluate(h => document.getElementById('pt-h-s').value !== h, h0));
    k = await keep('#pt-s-5', async s => { const [x, y] = await at(s); await page.mouse.click(x, y); });
    check('so does a skin swatch', Math.abs(k.t1 - k.t0) <= 2, k);
    k = await keep('#pt-d-s', s => page.selectOption(s, '5'));
    check('and a part picked from the list', Math.abs(k.t1 - k.t0) <= 2, k);
    /* the reader's own scrolling right after a change is left alone */
    await page.evaluate(() => { const h = document.querySelector('#cz-sec-r > h2'); if (h) h.style.marginTop = ''; });
    await page.evaluate(() => { const e = document.querySelector('#pt-n-n'); scrollBy(0, e.getBoundingClientRect().top - 420); });
    await sleep(300);
    const [nx, ny] = await at('#pt-n-n');
    await page.mouse.click(nx, ny); await page.mouse.wheel(0, 300); await sleep(700);
    const ny1 = (await at('#pt-n-n'))[1];
    check('scrolling away straight after a change is not undone', ny - ny1 >= 250, { before: Math.round(ny), after: Math.round(ny1) });

    /* the Mayan Pack's pieces: left out while the pack is not on sale, tried on while it is, saved once held, and shown on
       another nation's portrait only while the Shop says that nation holds them */
    await go('customise/portraits'); await page.click('#pt-p-lead');
    const hid = await page.evaluate(() => ({ h: [...document.querySelectorAll('#pt-h-s option')].some(o => [20, 21].includes(+o.value)), w: [...document.querySelectorAll('#pt-w-s option')].some(o => [11, 12, 13].includes(+o.value)), ink: !!document.getElementById('pt-i-jade') }));
    check('the Mayan Pack’s pieces stay out of the lists while the pack is not on sale', !hid.h && !hid.w && !hid.ink, hid);
    await page.evaluate(() => { window.__game.SHOP.SHOP.cfg = { on: true, env: 'live', token: '', prices: { mayapack: 'pri_x' }, now: Date.now(), until: Date.UTC(2027, 1, 2) }; window.__game.render(); });
    await sleep(300);
    const offer = await page.evaluate(() => ({ w: [...document.querySelectorAll('#pt-w-s option')].filter(o => /\(Mayan Pack\)/.test(o.textContent)).map(o => +o.value), h: [...document.querySelectorAll('#pt-h-s option')].filter(o => /\(Mayan Pack\)/.test(o.textContent)).map(o => +o.value), ink: !!document.querySelector('#pt-i-jade.pt-ink-s') }));
    check('on sale, they join the lists to be tried on: three headdresses, two hairstyles, the jade ink', canon(offer.w) === canon([11, 12, 13]) && canon(offer.h) === canon([20, 21]) && offer.ink, offer);
    await page.selectOption('#pt-w-s', '11'); await sleep(200); await page.click('#pt-i-jade'); await sleep(200);
    const tryOn = await page.evaluate(() => ({ save: document.getElementById('pt-save').disabled, shop: !!document.querySelector('.pt-warn-s #pt-shop'), ring: !!document.querySelector('.pt-prev .cv-med') }));
    check('tried on, the quetzal headdress and the jade ink cannot be saved yet, and the pack is a click away', tryOn.save && tryOn.shop, tryOn);
    await edit(n => { const c = n.cz || {}; n.cz = Object.assign({}, c, { u: [...new Set([...(c.u || []), 'rp-quetzal', 'rp-jaguar', 'rp-headband', 'rp-crest', 'rp-jadetail', 'rp-collar', 'rp-cape', 'rp-mantle', 'rp-spools', 'rp-nosebead', 'rp-fretring', 'rp-jade', 'te-fret', 'cd-stela', 'cn-numerals'])] }); });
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
    const other = await page.evaluate(() => { const o = s => [...document.querySelectorAll(s + ' option')].map(x => [+x.value, x.textContent]);
      return { w: o('#pt-w-s').filter(([v]) => v >= 14 && v <= 17), x: o('#pt-x-s').filter(([v]) => v >= 9 && v <= 13), tyr: !!document.querySelector('#pt-i-tyrian.pt-ink-s'), holo: !!document.getElementById('pt-i-holo') }; });
    check('on sale, the Old Republic Pack offers its helmet and Tyrian ink, the Cartographer’s Pack its pencil; packs not on sale offer nothing',
      canon(other.w) === canon([[15, 'Legionary helmet (Old Republic Pack)']]) && canon(other.x) === canon([[12, 'Pencil behind the ear (Cartographer’s Pack)']]) && other.tyr && !other.holo, other);
    const rings = []; for (let i = 0; i < 12; i++) { await page.click('#pt-r-n'); await sleep(60); rings.push(await page.textContent('#pt-l-r + .pt-step output')); }
    check('the ring steps through the Compass ring but not the Keystone, Microprint or Acanthus rings', rings.some(r => /^Compass/.test(r)) && !rings.some(r => /^(Keystone|Microprint|Acanthus)/.test(r)), rings);
    await page.selectOption('#pt-w-s', '15'); await sleep(200);
    const warn = await page.evaluate(() => { const w = document.querySelector('.pt-warn-s'); return { t: w && w.textContent, p: w && [...w.querySelectorAll('[data-act="pt-shop"]')].map(b => b.dataset.p), save: document.getElementById('pt-save').disabled }; });
    check('tried on, the helmet names its own pack and the button goes there', /Old Republic Pack/.test(warn.t || '') && canon(warn.p) === canon(['orpack']) && warn.save, warn);
    await page.click('#pt-shop'); await sleep(300);
    check('which opens the Old Republic Pack in the Shop, showing the helmet on the leader', await until(() => page.evaluate(() => document.querySelectorAll('.shop-dr .shop-orpack .shp-tiles .shp-a[data-k="portrait"] .cv-med').length === 2)));
    await go('customise/portraits'); await page.click('#pt-p-lead'); if (await page.$('#pt-undo')) await page.click('#pt-undo');
    await page.evaluate(() => { window.__game.SHOP.SHOP.cfg = { on: true, env: 'live', token: '', prices: { founder: 'pri_f' }, now: Date.now(), until: Date.UTC(2027, 1, 2) }; window.__game.render(); });
    await sleep(300);
    const fnd = await page.evaluate(() => ({ holo: !!document.querySelector('#pt-i-holo.pt-ink-s'), x9: [...document.querySelectorAll('#pt-x-s option')].some(o => o.value === '9' && /Founder’s Package/.test(o.textContent)) }));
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
      lead: !!document.querySelector('#cz-sec-r [data-act="pt-ink"], #cz-sec-r [data-act="pt-ring"], #cz-sec-r .pt-nicks') }));
    check('the sheet names the mayor, the city and the trait, without the leader’s ink, ring and nickname', /^Mayor of ./.test(sheet.pf) && sheet.nm === 'Ottoline Brack' && /Master builder · in office since/.test(sheet.cp) && !sheet.lead, sheet);
    await page.selectOption('#pt-h-s', '12'); await page.selectOption('#pt-e-s', '1');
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
    const kept = await page.evaluate(() => window.__game.PT().cxCityExtras({ id: 'c1', my: { nm: 'Ada Brack', tr: 'builder', t: 5, l: { h: 3, e: 1.5, w: 99, Q: 2, x: -1, zz: 1 } } }).my);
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
  /* ── a phone, light and dark: the section fits and works ── */
  for (const theme of ['light', 'dark']) {
    const t = await start(theme, { width: 375, height: 812 }), { page, go } = t;
    await go('customise/portraits');
    check(`phone ${theme}: the section is open`, await until(() => page.evaluate(() => !!document.querySelector('#cz-sec-r .pt-rows'))));
    await page.click('#pt-e-n'); await page.click('#pt-w-n');
    check(`phone ${theme}: no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
    await page.evaluate(() => document.querySelector('#cz-sec-r .pt-sheet').scrollIntoView());
    await page.screenshot({ path: OUT + `/portraits-375-${theme}.png` });
    check(`phone ${theme}: no page errors`, t.errors.length === 0, t.errors);
    await t.ctx.close();
  }
} catch (e) { console.log('FAIL exception ::', e && e.stack || e); failed++; }
await browser.close(); server.close();
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
