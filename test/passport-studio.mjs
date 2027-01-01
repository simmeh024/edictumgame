// The Passport Studio as a true studio (31 December 2026, docs/customise.md), driven in a browser: a piece of the cover is
// dragged, sized and turned by hand and by the keys, each a step Undo takes back; a ready layout starts over; words, a foil
// for one piece, zoom and the full stage; the stamp maker with its second ink and its wear; the pages' own print; colours of
// the nation's own, tried on before they are earned and saved after; versions kept, named, compared, gone back to; what was
// drawn is on the Passport page and in the stamp others collect. The second book and its designs. And on a phone, with a finger.
//   python3 build.py
//   node test/passport-studio.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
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
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* the passport's own functions, as the game made them */
async function start(opts, stamps) {
  const ctx = await browser.newContext(opts), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
  await page.goto(BASE); await page.fill('#d-name', 'Lampwick'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  if (stamps) await page.evaluate(N => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now(); delete n.onb; n.pp = { v: Object.fromEntries(Array.from({ length: N }, (_, i) => ['x' + i, ['Land ' + i, '', now - i * 36e5, 'ps-circle', 'pb-single', 'pi-violet', '', '', 'ADMITTED', '']])), p: Array.from({ length: 40 }, (_, k) => Array.from({ length: 10 }, (_, i) => k * 10 + i < N ? 'x' + (k * 10 + i) : 0)) }; G.commit(n); G.render(); }, stamps);
  return { page, errors, ctx };
}
const open = async (p, tab) => { await p.evaluate(() => { location.hash = '#customise/passport'; }); await p.waitForSelector(`#cz-sec-p .pp-look-b[data-v="${tab}"]`); await sleep(300); await p.click(`#cz-sec-p .pp-look-b[data-v="${tab}"]`); await p.waitForSelector('#pp-stu:not([hidden]) .pps-tabs', { timeout: 15000 }); await sleep(250); };
const { page, errors } = await start({ viewport: { width: 1366, height: 768 } });
const press = async (a, v, p = page) => { await p.click(`#pp-stu [data-pps="${a}"]${v === undefined ? '' : `[data-v="${v}"]`}`); await sleep(120); };
/* the pieces as the stage has them: where they are, how large, how far turned */
const pieces = (p = page) => p.evaluate(() => [...document.querySelectorAll('#pps-art g[data-l]')].map(g => { const m = /translate\(([-\d.]+),([-\d.]+)\)(?: rotate\(([-\d.]+)\))?/.exec(g.getAttribute('transform')) || [], b = g.querySelector('.pps-bx').getBoundingClientRect(), v = g.ownerSVGElement.getBoundingClientRect(); return { i: +g.dataset.l, x: +m[1], y: +m[2], r: +(m[3] || 0), w: Math.round(b.width), on: g.classList.contains('sel'), k: v.width / g.ownerSVGElement.viewBox.baseVal.width }; }).sort((a, b) => a.i - b.i));
const names = (p = page) => p.evaluate(() => [...document.querySelectorAll('#pp-stu .pps-lays .nm')].map(b => b.textContent.trim()).reverse());
const at = (i, h, p = page) => p.evaluate(([i, h]) => { const g = document.querySelector(`#pps-art g[data-l="${i}"]`), r = (h ? g.querySelector(`[data-h="${h}"]`) : g.querySelector('.pps-bx')).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [i, h]);
const drag = async (a, d) => { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(a[0] + d[0] / 2, a[1] + d[1] / 2, { steps: 3 }); await page.mouse.move(a[0] + d[0], a[1] + d[1], { steps: 3 }); await page.mouse.up(); await sleep(150); };
const near = (a, b, e) => Math.abs(a - b) <= e, slide = async (k, v) => { await page.evaluate(([k, v]) => { const e = document.querySelector(`#pp-stu [data-pps-r="${k}"]`); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]); await sleep(150); };
const colour = async (id, v) => { await page.fill('#' + id, v); await sleep(200); };
const kept = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation.pp || {})));

try {
  /* ── the cover by hand ── */
  await open(page, 'c');
  let P = await pieces(); const L0 = P;
  check('the cover is on the stage with its five pieces to press', P.length === 5 && P.every(p => p.w > 20) && !P.some(p => p.on), P);
  await page.mouse.click(...await at(2)); await sleep(150); P = await pieces();
  check('a piece pressed is chosen and its tools open', P[2].on && await page.evaluate(() => document.querySelector('#pp-stu [data-pps="g"].on').dataset.v === 'L' && !!document.getElementById('pps-insp')) && !(await page.evaluate(() => !!document.querySelector('#pp-stu [data-pps="undo"]:not(:disabled)'))));
  const N = await names(); check('and the pieces are listed by name', N.join() === 'Title,Name of the nation,Coat of arms,Word,Chip mark', N);
  await drag(await at(2), [70, -60]); let Q = await pieces();
  check('dragged, it goes where the hand goes', near(Q[2].x - P[2].x, 70 / P[2].k, 1.5) && near(Q[2].y - P[2].y, -60 / P[2].k, 1.5), [P[2], Q[2]]);
  await drag(await at(2), [-68, 0]); check('near the middle it goes to the middle', (await pieces())[2].x === 150, (await pieces())[2]);
  const w = (await pieces())[2].w; await drag(await at(2, 's'), [40, 40]); check('its corner sizes it', (await pieces())[2].w > w + 40, [w, (await pieces())[2].w]);
  { const a = await at(2, 'r'); await drag(a, [90, 100]); } const turned = (await pieces())[2].r; check('its knob turns it', turned > 30 && turned < 130, turned);
  await page.keyboard.press('Control+z'); await sleep(120); check('each is one step back', (await pieces())[2].r === 0);
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Control+z'); await sleep(80); } check('back to where it began', JSON.stringify((await pieces()).map(p => [p.x, p.y])) === JSON.stringify(L0.map(p => [p.x, p.y])) && await page.evaluate(() => document.querySelector('#pp-stu [data-pps="undo"]').disabled));

  /* ── by the keys ── */
  await press('pick', 0); await page.focus('#pps-view'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Shift+ArrowDown'); await sleep(200); P = await pieces();
  check('the arrow keys move the chosen piece, further with Shift', P[0].x === L0[0].x + 1 && P[0].y === L0[0].y + 10, [L0[0], P[0]]);
  await page.focus('#pps-view'); await page.keyboard.press('Delete'); await sleep(150); check('Delete takes it away', (await pieces()).length === 4 && (await names())[0] === 'Name of the nation');
  await page.focus('#pps-view'); await press('pick', 0); await page.focus('#pps-view'); await page.keyboard.press('Escape'); await sleep(120); check('Escape lets it go, and the Studio stays', !(await pieces()).some(p => p.on) && await page.evaluate(() => !document.getElementById('pp-stu').hidden));

  /* ── new pieces, each with its foil; a ready layout starts over ── */
  await press('add', 't'); await page.fill('#pps-lt', 'per aspera <b>'); await sleep(250);
  const art = () => page.evaluate(() => document.querySelector('#pps-art > svg').outerHTML), first = await art();
  check('words of its own are on the cover as they are typed', first.includes('PER ASPERA') && !/<b>/i.test(first));
  { const p = await pieces(), last = p[p.length - 1]; check('a new piece lands where there is room', p.every((q, i) => i === p.length - 1 || Math.abs(q.y - last.y) > 12), p.map(q => q.y)); }
  await press('lf', 'pf-gold'); check('in a foil of its own', (await art()) !== first && await page.evaluate(() => document.querySelector('#pps-insp [data-pps="lf"].on').dataset.v) === 'pf-gold');
  for (let i = 0; i < 14; i++) { const b = await page.$('#pp-stu [data-pps="add"][data-v="l"]:not(:disabled)'); if (!b) break; await b.click(); await sleep(50); }
  check('a dozen pieces and no more', (await pieces()).length === 12 && await page.evaluate(() => [...document.querySelectorAll('#pp-stu [data-pps="add"]')].every(b => b.disabled)), (await pieces()).length);
  await page.screenshot({ path: path.join(OUT, 'passport-studio-cover.png') });
  await press('lay', 'framed'); P = await pieces(); const fr = await names(); check('a ready layout starts over, its rings are pieces too, and bent words have a frame their own size', fr.filter(t => t === 'Ring').length === 2 && P[fr.indexOf('Name of the nation')].w < 190 * P[0].k, [fr, P]);

  /* ── zoom and the full stage ── */
  const wide = () => page.evaluate(() => Math.round(document.getElementById('pps-art').getBoundingClientRect().width)), z1 = await wide(); await press('zin'); await press('zin'); const z2 = await wide();
  await page.mouse.click(...await at(3)); await sleep(120); check('zoomed in twice it is twice as large, and can still be pressed', near(z2, z1 * 2, 3) && (await pieces())[3].on, [z1, z2]);
  await press('big'); check('the full stage puts the tools away', await page.evaluate(() => !document.querySelector('.pps-tools').offsetParent && document.getElementById('pps-stage').getBoundingClientRect().width > innerWidth - 40)); await press('nud', 's+');
  await page.focus('#pps-view'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await sleep(150); check('Escape brings them back', await page.evaluate(() => !!document.querySelector('.pps-tools').offsetParent));
  await press('zout'); await press('zout');

  /* ── a colour of its own is only tried on until it is earned ── */
  await press('g', 'col'); await colour('pps-c-cc', '#e8d9a0');
  const tr = await page.evaluate(() => ({ say: document.querySelector('.pps-say')?.textContent || '', ok: document.getElementById('pps-ok-cc').textContent }));
  check('a colour not earned yet is tried on, says how it is earned, and how the foil reads on it', /^Trying on #E8D9A0, which is not saved\. Earn the gold achievement .Ambassador at Large/.test(tr.say) && /can hardly be read/.test(tr.ok), tr);
  await press('save'); await sleep(500); let pp = await kept(); check('saved, the pieces are kept and the colour is not', /^\w[\d.,-]/.test(pp.c.L) && !pp.c.cc && pp.dh.length === 1, pp);

  /* ── a hundred stamps later ── */
  await page.close(); const B = await start({ viewport: { width: 1366, height: 768 } }, 100), pg = B.page; errors.push(...B.errors);
  const on = f => pg.evaluate(f), prs = (a, v) => press(a, v, pg);
  await open(pg, 'c'); await pg.fill('#pps-c-cc', '#e8d9a0'); await sleep(250); check('with a hundred stamps the colour is there to keep', !(await on(() => document.querySelector('.pps-say'))) && await on(() => /can hardly be read/.test(document.getElementById('pps-ok-cc').textContent)));
  await prs('clear'); check('“Make it readable” puts the foil right', await on(() => /reads well/.test(document.getElementById('pps-ok-cc').textContent)), await on(() => document.getElementById('pps-ok-cc').textContent));

  /* ── the pages' own print ── */
  await pg.click('#pps-t-g'); await sleep(200); await prs('g', 'pat'); await prs('print', '1'); const pr = () => on(() => (document.querySelector('#pps-art > svg').outerHTML.match(/<(path|use)/g) || []).length), p1 = await pr();
  await prs('gat', '2'); check('the pages’ own print, in the middle or all over', (await pr()) > p1 + 10, [p1, await pr()]);
  await pg.evaluate(() => { const e = document.querySelector('#pp-stu [data-pps-r="g0"]'); e.value = 12; e.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(200); check('its sliders say what they are at', await on(() => document.getElementById('pps-v-g0').textContent) === '12'); await pg.screenshot({ path: path.join(OUT, 'passport-studio-print.png') });

  /* ── the stamp maker ── */
  await pg.click('#pps-t-s'); await sleep(200); await prs('g', 'sh'); await pg.click('#pp-stu [data-f="s.sh"][data-v="ps-circle"]').catch(() => {}); await sleep(150); await prs('g', 'L');
  const s0 = await names(pg); check('the stamp has its pieces too', s0.includes('Date') && s0.includes('Top line') && s0.includes('Bottom line'), s0);
  await prs('add', 't'); await pg.fill('#pps-lt', 'via north'); await sleep(200); await prs('g', 'ink'); await pg.click('#pp-stu [data-f="s.i2"][data-v="pi-red"]'); await sleep(150); await pg.click('#pp-stu [data-f="s.wr"][data-v="3"]'); await sleep(150);
  await prs('g', 'L'); await prs('pick', s0.length); await prs('lf', '2'); await pg.click(`#pp-stu [data-pps="pick"][data-v="${s0.indexOf('Date')}"]`); await sleep(120); await prs('ld', '1');
  const st = await on(() => document.querySelector('#pps-art svg').outerHTML); check('words in the second ink, and the date in figures', /VIA NORTH/.test(st) && /#b0262b/i.test(st) && />\d\d\.\d\d\.\d\d</.test(st), st.slice(0, 600)); await pg.screenshot({ path: path.join(OUT, 'passport-studio-stamp.png') });

  /* ── versions ── */
  await pg.click('#pps-t-v'); await sleep(200); await prs('vsave'); await pg.fill('#pp-stu [data-pps-n="0"]', 'Summer'); await pg.keyboard.press('Tab'); await sleep(250);
  check('a design is kept as a version under a name', await on(() => { const d = window.__game.S.nation.pp.dv; return d.length === 1 && d[0].nm === 'Summer' && !!d[0].s.L && !!d[0].g.gp && !!d[0].c.cc; }));
  await prs('save'); await sleep(500); await open(pg, 'c'); await pg.click('#pp-stu [data-f="c.col"]:not(.locked):not(.on)'); await sleep(150); await prs('save'); await sleep(500); await open(pg, 'c'); await pg.click('#pps-t-v'); await sleep(200);
  const pair = await on(() => [...document.querySelectorAll('.pps-pair figcaption')].map(e => e.textContent)), rows = await on(() => document.querySelectorAll('#pp-stu [data-pps="load"]').length); await prs('cmp', 'v0');
  check('two designs stand side by side', pair.length === 2 && (await on(() => document.querySelectorAll('.pps-pair figcaption')[1].textContent)) === 'Summer', pair); check('the designs replaced are listed under the versions', rows === 3, rows); await pg.screenshot({ path: path.join(OUT, 'passport-studio-versions.png') });
  await prs('load', 'v0'); await prs('save'); await sleep(500); const J = await on(() => { const p = window.__game.S.nation.pp; return [p.c.cc === p.dv[0].c.cc && p.s.L === p.dv[0].s.L && p.g.gp === p.dv[0].g.gp, p.dh.length]; }); check('gone back to and saved, the passport is the version again', J[0] && J[1] === 3, J);
  await open(pg, 'c'); await pg.click('#pps-t-v'); await sleep(200); await prs('vdel', '0'); check('deleted, it is gone', await on(() => !window.__game.S.nation.pp.dv)); await pg.keyboard.press('Escape'); await sleep(300);

  /* ── the photograph of the holder (game/lazy/ppphoto.js) ── */
  await open(pg, 'g'); await pg.click('#pp-stu [data-pps="view"][data-v="b"]'); await pg.waitForFunction(() => document.querySelectorAll('#pp-stu svg[viewBox="0 0 80 100"] feGaussianBlur').length >= 2, null, { timeout: 15000 });
  const photo = await on(() => [...document.querySelectorAll('#pp-stu .pps-art svg[viewBox="0 0 80 100"]')].map(s => ({ wait: s.hasAttribute('data-ppf'), parts: s.querySelectorAll('path').length, grey: !!s.querySelector('feColorMatrix'), ns: [...s.querySelectorAll('*')].every(e => e.namespaceURI === 'http://www.w3.org/2000/svg'), w: s.getBoundingClientRect().width })));
  check('the identity page shows the holder\u2019s photograph, and the grey one beside the stamp', photo.length === 2 && photo.every(p => !p.wait && p.parts > 30 && p.ns && p.w > 20) && !photo[0].grey && photo[1].grey, photo); await pg.screenshot({ path: path.join(OUT, 'passport-studio-holder.png') }).catch(() => {}); await pg.keyboard.press('Escape'); await sleep(300);

  /* ── the passport itself ── */
  await on(() => { location.hash = '#passport'; }); await sleep(900); const book = await on(() => document.querySelector('#view, main').innerHTML); { const cc = (await on(() => JSON.parse(JSON.stringify(window.__game.S.nation.pp)))).c.cc; check('the Passport page draws it in its own colour', !!cc && book.includes(cc) && /PASSPORT/.test(book), cc); }
  check('no script errors on a laptop', errors.length === 0 && B.errors.length === 0, errors.concat(B.errors).slice(0, 5)); await pg.close();

  /* ── the second book (docs/customise.md): pages XXI to XL, and what their stamps bring ── */
  { const C = await start({ viewport: { width: 1366, height: 768 } }, 219), q = C.page, ev = (f, a) => q.evaluate(f, a);
    await ev(() => { location.hash = '#passport'; }); await sleep(700); const head = await ev(() => document.querySelector('.vh').textContent);
    check('219 stamps of 400: all the land is earned, and the page says what the next one brings', /219 of 400 stamps/.test(head) && /all 10 land credits earned · 0 of 10 designs from the new pages \(at 220 stamps the Hot-air balloon device for the passport\)/.test(head), head);
    const jump = await ev(() => { const e = document.querySelector('.pp-jump'); return [e.options.length, [...e.querySelectorAll('optgroup')].map(o => o.label + ':' + o.children.length), e.options[23].textContent]; }); check('the list of pages has both books', jump[0] === 44 && jump[1].join() === 'Pages I to XX:20,Pages XXI to XL:20' && /^Page XXII · 9 stamps/.test(jump[2]), jump);
    await q.selectOption('.pp-jump', '22'); await sleep(900); check('page XXI has its stamps', await ev(() => [...document.querySelectorAll('.pp-spread .pp-page')].some(e => /XXI$/.test(e.textContent.trim()) && e.querySelectorAll('.pp-st').length === 10)));
    await q.click('[data-act="pp-tab"][data-v="arrange"]'); await sleep(400); const half = () => ev(() => [document.querySelector('[data-act="pp-half"].on').textContent, document.querySelectorAll('.pp-arr-p').length, document.querySelector('.pp-arr-no').textContent, document.querySelectorAll('.pp-arr .pp-st').length]);
    let h = await half(); check('Arrange opens at the book with room, twenty pages at a time', /XXI to XL · 19\/200/.test(h[0]) && h[1] === 20 && h[2] === 'XXI' && h[3] === 19, h);
    await q.focus('.pp-arr [data-act="pp-slot"].pp-st[data-k="20"][data-i="0"]'); await q.keyboard.press('Enter'); await sleep(300); await q.click('[data-act="pp-half"][data-v="0"]'); await sleep(400); h = await half();
    const id = await ev(() => window.__game.S.nation.pp.p[20][0]); check('a stamp picked up stays in the hand when the other book is opened', h[2] === 'I' && h[3] === 200 && await ev(() => /page XXI, place 1/.test(document.querySelector('.pp-bar').textContent)), h);
    await q.focus('.pp-arr [data-act="pp-slot"].pp-st[data-k="2"][data-i="4"]'); await q.keyboard.press('Enter'); await sleep(400); check('and changes places with one there', await ev(() => window.__game.S.nation.pp.p[2][4]) === id && await ev(() => !!window.__game.S.nation.pp.p[20][0]));
    await ev(() => { const G = window.__game, n = G.clone(G.S.nation); n.pp.v.last = ['Last Land', '', Date.now(), 'ps-circle', 'pb-single', 'pi-violet', '', '', 'ADMITTED', '']; n.pp.p[21][9] = 'last'; G.commit(n); G.render(); }); await sleep(500);
    check('the 220th stamp brings the Hot-air balloon', await ev(() => window.__game.S.nation.pp.cr) === 11 && await q.waitForFunction(() => /220 stamps in your passport: the Hot-air balloon device/.test(document.getElementById('toast').textContent), null, { timeout: 20000 }).then(() => true, () => false));   /* it waits for the message before it to go */
    await open(q, 'c'); const pick = async (tab, g, field, v) => { await q.click('#pps-t-' + tab); await sleep(120); await q.click(`#pp-stu [data-pps="g"][data-v="${g}"]`); await sleep(120); await q.click(`#pp-stu [data-f="${field}"][data-v="${v}"]`); await sleep(120); return ev(() => !document.querySelector('.pps-say')); };
    const free = [await pick('c', 'tex', 'c.tex', 'px-herring'), await pick('c', 'orn', 'c.orn', 'po-rope'), await pick('c', 'emb', 'c.emb', 'pk-loco'), await pick('s', 'sh', 's.sh', 'ps-suitcase'), await pick('s', 'bd', 's.bd', 'pb-track'), await pick('s', 'ic', 's.ic', 'pk-balloon')]; check('five new designs are free to use, and the balloon is there', free.every(Boolean), free);
    await q.click('#pps-t-g'); await sleep(120); await q.click('#pp-stu [data-pps="g"][data-v="pat"]'); await sleep(150); const lock = await ev(() => { const b = document.querySelector('#pp-stu [data-v="pg-routes"]'); if (b) b.click(); return !!b; }); await sleep(200);
    check('one that waits is tried on, and says at how many stamps it comes', lock && /Trying on.*Flight paths.*Collect 240 entry stamps/.test(await ev(() => document.querySelector('.pps-say')?.textContent || '')), await ev(() => document.querySelector('.pps-say')?.textContent));
    await press('save', undefined, q); await sleep(500); check('saved, the passport has them', await ev(() => { const p = window.__game.S.nation.pp; return [p.c.tex, p.c.orn, p.c.emb, p.s.sh, p.s.bd, p.s.ic].join() === 'px-herring,po-rope,pk-loco,ps-suitcase,pb-track,pk-balloon' && p.g.pat !== 'pg-routes' && window.__game.S.nation.cz.u.includes('pk-balloon') && !window.__game.S.nation.cz.u.includes('pg-routes'); }), await ev(() => window.__game.S.nation.pp.s));
    check('no script errors with a second book', C.errors.length === 0, C.errors.slice(0, 5)); await q.close(); }

  /* ── a phone, with a finger ── */
  const F = await start({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), ph = F.page, cdp = await F.ctx.newCDPSession(ph); await open(ph, 'c');
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), T0 = await pieces(ph), a = await at(2, '', ph);
  await touch('touchStart', ...a); for (let i = 1; i <= 6; i++) { await touch('touchMove', a[0] + i * 5, a[1] + i * 4); await sleep(30); } await touch('touchEnd'); await sleep(300); const T1 = await pieces(ph);
  check('on a phone a finger drags a piece', near(T1[2].x - T0[2].x, 30 / T0[2].k, 6) && near(T1[2].y - T0[2].y, 24 / T0[2].k, 6) && T1[2].on, [T0[2], T1[2]]);
  const pf = await ph.evaluate(() => { const st = document.getElementById('pp-stu'); st.scrollTop = 700; const s = document.getElementById('pps-stage').getBoundingClientRect(), f = document.querySelector('.pps-foot'); return { over: st.scrollWidth > innerWidth + 1, top: s.top, foot: f.scrollWidth <= f.clientWidth + 1 && [...f.querySelectorAll('button')].every(b => b.getBoundingClientRect().height >= 30) }; });
  check('its size and turn are under the thumb, the stage stays in sight, and nothing is wider than the screen', !pf.over && pf.top >= -10 && pf.top < 60 && pf.foot, pf);
  await press('nud', 's+', ph); check('the buttons there size it', (await pieces(ph))[2].w > T1[2].w, [T1[2].w, (await pieces(ph))[2].w]); await ph.screenshot({ path: path.join(OUT, 'passport-studio-phone.png') });
  await ph.click('#pps-t-v'); await sleep(250); check('the versions fit there too', await ph.evaluate(() => document.getElementById('pp-stu').scrollWidth <= innerWidth + 1 && document.querySelectorAll('.pps-pair figure').length === 2));
  check('no script errors on a phone', F.errors.length === 0, F.errors.slice(0, 5));
} catch (e) { check('the suite ran to its end', false, e.message.slice(0, 700)); }

await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
