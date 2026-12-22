// Banknotes, round four (2026-11-29) in the page: the Note Studio's Series, Sign and Paper tabs and the coin's Set,
// the secret under the UV lamp, one look for the letter paper, wax seal and decree stamp, the museum's Currency
// Gallery and Banknote Album, and Spot the Forgery in the Dispatch (the look-closer view, a right guess paid on a
// lottery ticket); no script errors.
//   python3 build.py
//   node test/currency-showcase-page.mjs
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
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });
await page.goto(BASE);
await page.fill('#d-name', 'Mintoria');
await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
const cst = async (a, v) => { await page.evaluate(([a, v]) => { const b = document.querySelector(`#cu-st [data-cst="${a}"]${v != null ? `[data-v="${v}"]` : ''}`); if (!b) throw new Error('no ' + a + ' ' + v); b.click(); }, [a, v]); await sleep(250); };
await edit(n => { delete n.onb; });
/* a nation on the map, so every page is open */
await go('map');
const cells = await page.evaluate(() => { const M = window.__game.MAP, out = [], mid = (M.ROWS / 2 | 0) * M.COLS + (M.COLS / 3 | 0); for (let c = 0; c < M.N; c++)if (M.T[c] >= 2) out.push(c); out.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)); return out.slice(0, 30); });
for (const c of cells) { await page.evaluate(c => { window.__game.S.mapPick = c; }, c); await act('settle'); if (await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 3000)) break; }
const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
await sleep(300);
check('the nation is settled', await page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));

/* ── the Note Studio ── */
await go('customise');
await until(() => page.evaluate(() => [...document.querySelectorAll('[data-cst="open"]')].some(b => !b.dataset.v)));
await page.evaluate(() => [...document.querySelectorAll('[data-cst="open"]')].find(b => !b.dataset.v).click());
await until(() => page.evaluate(() => !!document.querySelector('#cu-st:not([hidden]) .cst-tabs')));
const tabs = await page.$$eval('#cu-st .cst-tab', b => b.map(x => x.textContent));
check('the note has Series, Sign and Paper tabs after Back', tabs.slice(1, 5).join(',') === 'Back,Series,Sign,Paper', tabs);
await cst('tab', 'series');
check('the series sheet shows every value', await page.$$eval('.cst-ser-c', b => b.length) === 10);
await cst('serplan');
const sheet = await page.$$eval('.cst-ser-l', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
check('a different subject on each value', new Set(sheet.map(t => t.replace(/^[\d,]+ /, '').split('Back')[0])).size >= 8, sheet);
check('the family check lists the series', await page.evaluate(() => [...document.querySelectorAll('.cst-ser-chk li')].some(l => /subjects through the series/.test(l.textContent))));
await page.evaluate(() => document.querySelector('.cst-ser-c[data-v="20"]').click()); await sleep(300);
await cst('serpor', 'harbour'); await cst('serbk', 'lighthouse');
check('one value takes its own subject and back', await page.evaluate(() => /20 The harbourBack: lighthouse/.test(document.querySelector('.cst-ser-c[data-v="20"]').textContent.replace(/\s+/g, ''))) || await page.evaluate(() => /The harbour/.test(document.querySelector('.cst-ser-c[data-v="20"]').textContent) && /lighthouse/.test(document.querySelector('.cst-ser-c[data-v="20"]').textContent)));
await page.screenshot({ path: path.join(OUT, 'cushow-series.png') });

await cst('tab', 'sign');
await cst('sgtpl', 1);
const tap = (x, y) => page.evaluate(([x, y]) => { const pad = document.querySelector('#cst-sgpad'), p = new DOMPoint(x, y).matrixTransform(pad.getScreenCTM()); pad.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: p.x, clientY: p.y })); }, [x, y]);
await cst('sgc', 's'); await tap(1, 6); await sleep(150); await tap(7, 6); await sleep(150); await tap(7, 6); await sleep(150);
await cst('sgdot'); await tap(9, 13); await sleep(200);
const hint = await page.evaluate(() => [...document.querySelectorAll('#cst-right .hint')].map(h => h.textContent).find(t => /strokes/.test(t)));
check('the sign has the template’s strokes, a bar and a dot', /3 of 10 strokes, 1 of 6 dots/.test(hint || ''), hint);
check('the amount shows the drawn sign', await page.evaluate(() => !!document.querySelector('.cst-sg-amt .cu-amt-s svg.cu-sgn')));
check('the see-through mark draws the sign', await page.evaluate(() => /<path d="M[\d.]+ [\d.]+[CL]/.test((document.querySelector('.cst-front .cst-note [clip-path]') || {}).outerHTML || '') || !!document.querySelector('.cst-front .cst-note g[transform*="scale"] path[stroke-width]')));
await page.screenshot({ path: path.join(OUT, 'cushow-sign.png') });

await cst('tab', 'paper');
check('a cheque, a lottery ticket and a bond', await page.evaluate(() => !!document.querySelector('.cst-pap-g .cu-chq') && !!document.querySelector('.cst-pap-g .cu-tkt') && !!document.querySelector('.cst-pap-g .cu-bond')));
await cst('pbc', 8);
check('the bond takes eight coupons', await page.evaluate(() => [...document.querySelectorAll('.cu-bond text')].filter(t => /^COUPON/.test(t.textContent)).length) === 8);
await page.screenshot({ path: path.join(OUT, 'cushow-paper.png') });

await cst('tab', 'sec');
await page.fill('#cst-t-sct', 'Look closer, traveller');
await page.evaluate(() => document.querySelector('[data-cst="set"][data-f="note.scs"][data-v="key"]').click()); await sleep(250);
await cst('tab', 'style');
check('the style tab offers one look for paper, seal and stamp', await page.evaluate(() => ['olp', 'ols', 'olst'].every(a => document.querySelector(`[data-cst="${a}"]`))));

await cst('mode', 'coin'); await cst('ctab', 'set'); await cst('cset', 1);
const widths = await page.$$eval('.cst-cs', s => s.map(x => parseFloat(x.style.width)));
check('the coin set grows value by value', widths.length === 6 && widths.every((w, i) => !i || w > widths[i - 1]), widths);
check('the coin tabs have Set after Metal', (await page.$$eval('#cu-st .cst-tab', b => b.map(x => x.textContent))).slice(0, 2).join() === 'Metal,Set');
await page.screenshot({ path: path.join(OUT, 'cushow-coinset.png') });
await cst('mode', 'note');
await cst('save');
const cur = await page.evaluate(() => window.__game.S.nation.cur);
check('saved: the subjects, sign, secret, coupons and coin set', !!(cur && cur.note && cur.note.ov && cur.note.ov[20] && cur.note.ov[20].por === 'harbour' && cur.note.ov[20].bk === 'lighthouse' && cur.note.sgn && cur.note.sct === 'Look closer, traveller' && cur.note.scs === 'key' && cur.note.pbc === 8 && cur.coin && cur.coin.st === 1), cur);
await cst('tab', 'style');
for (const a of ['olp', 'ols', 'olst']) await cst(a);
const cz = await page.evaluate(() => { const c = window.__game.S.nation.cz || {}; return [c.lp, c.ls, c.st]; });
check('one look: letter paper, wax seal and decree stamp from the bank', cz.join() === 'lp-cu,ls-cu,s-cu', cz);
await cst('close');
await sleep(400);
await page.fill('input[placeholder^="Search"]', 'bank');
await sleep(500);
check('the bank’s stamp and wax carry the drawn sign in Customise', await until(() => page.evaluate(() => !!document.querySelector('[data-czid="s-cu"] .cz-enx-cu svg.cu-sgn') && !!document.querySelector('[data-czid="ls-cu"] .dm-wax.ls-cu svg.cu-sgn')), 4000));

/* ── the secret, under the UV lamp of the up-close view ── */
await go('nation');
/* the currency is on the Nation page's Honours tab (Nation page speed, 30 Nov 2026) */
await page.click('#nv-tab-honours'); await until(() => page.evaluate(() => !!document.querySelector('[data-act="cu-view"]')));
await page.evaluate(() => document.querySelector('[data-act="cu-view"]').click());
await until(() => page.evaluate(() => !!document.querySelector('#cu-view[open]')));
await page.click('#cu-view [data-cuv-uv]');
await sleep(200);
const lit = await page.evaluate(() => getComputedStyle(document.querySelector('#cu-view .cuv-notes .cu-sct')).opacity);
check('the UV lamp shows the hidden mark', lit === '1', lit);
await page.evaluate(() => document.querySelector('#cu-view .cuv-notes .cu-sct').dispatchEvent(new MouseEvent('click', { bubbles: true })));
await sleep(200);
check('the secret reads out under the lamp', /Look closer, traveller/.test(await page.evaluate(() => document.querySelector('#cuv-sct-r').textContent)));
await page.screenshot({ path: path.join(OUT, 'cushow-uv.png') });
await page.evaluate(() => document.getElementById('cu-view').close());

/* ── the museum ── */
await go('museum');
await page.evaluate(() => { window.__game.S.muHall = 'money'; window.__game.render(); }); await sleep(500);
const rows = await page.evaluate(() => window.__game.CUX().cuGalRows().length);
check('the gallery shows every currency of the region', await page.$$eval('.cug-c', c => c.length) === Math.min(12, rows) && rows > 1, rows);
await page.selectOption('[data-cug="who"]', 'npc'); await sleep(400);
check('the gallery filters to computer nations', await page.$$eval('.cug-c', c => c.length) === rows - 1);
await page.selectOption('[data-cug="who"]', ''); await sleep(300);
await page.screenshot({ path: path.join(OUT, 'cushow-gallery.png') });
const npc = await page.evaluate(() => window.__game.CUX().cuGalRows().find(r => r.x.npc).x.id);
await page.evaluate(([id]) => { const G = window.__game, n = G.clone(G.S.nation); n.gft = (n.gft || []).concat({ id: 'gtest2', to: id, k: 'chq', m: 0, t: Date.now() }); G.commit(n); G.render(); }, [npc]);
const alb = await page.evaluate(id => (window.__game.S.nation.cuA || {})[id], npc);
check('a gift puts the nation’s note in the album', Array.isArray(alb) && alb[1] === 'g', alb);
await page.evaluate(() => { window.__game.S.muHall = 'album'; window.__game.render(); }); await sleep(500);
check('the album shows it in a pocket, and the rest of the region as empty pockets', await page.evaluate(id => !!document.querySelector(`.cua-b[data-k="${id}"]`) && document.querySelectorAll('.cua-p.cua-none').length > 0, npc));
await page.screenshot({ path: path.join(OUT, 'cushow-album.png') });

/* ── Spot the forgery ── */
/* every kind of forgery on plain and awkward notes (VIT-1G6G3: a black note's "wrong" main colour was the same black) */
const same = await page.evaluate(() => {
  const G = window.__game, X = G.CUX(), CU = G.CU, bad = [], bare = s => s.replace(/\bcu[a-z]\d+/g, ''), base = G.clone(X.cuGalRows().find(r => r.x.npc).x.n);let s = 7, n = 0;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, svg = (m, c) => bare(CU.noteSVG(m, c, { lite: 1, hz: 1, nocache: 1 }));
  for (const [c1, c2] of [['#000000', '#FFFFFF'], ['#141416', '#777777'], ['#FFFFFF', '#000000'], ['#6B5B3A', '#2D4A2B'], ['#1D6A5C', '#7A2E2E']]) for (const more of [{}, { era: 'deco', strip: 0 }, { lay: 'minimal' }, { fx: { frame: 'foil' } }]) {
    const m = Object.assign(G.clone(base), { cur: { note: { c1, c2, ...more } } }), c = CU.cuOf(m), real = svg(m, c);
    for (const d of X.cuFgDetails(c.note, m)) { const note = { ...c.note, ...d.fx(c.note, r, m, c) };for (const f in note) if (note[f] === undefined) delete note[f];n++;if (svg(m, { ...c, note }) === real) bad.push([d.k, c1, more]); }
  }
  return { n, bad };
});
check('every forgery is drawn differently from the genuine note', same.n > 100 && same.bad.length === 0, same);
await go('dispatch');
await until(() => page.$('#dsp-p-forge'));
check('the Dispatch prints the seizure: a genuine note and three to choose from', await page.evaluate(() => document.querySelectorAll('#dsp-p-forge .fg-note').length === 4 && document.querySelectorAll('#dsp-p-forge [data-act="fg-pick"]').length === 3));
await page.evaluate(() => document.querySelector('#dsp-p-forge [data-act="fg-zoom"][data-i="2"]').click());
await until(() => page.evaluate(() => !!document.querySelector('#fg-view[open]')));
check('a note looked at closely beside a genuine one', await page.evaluate(() => document.querySelectorAll('#fg-view .fgv-note').length === 2 && !!document.querySelector('#fg-view [data-act="fg-pick"]')));
await page.evaluate(() => document.querySelector('#fg-view [data-fgv-close]').click()); await sleep(200);
const P = await page.evaluate(() => { const G = window.__game, X = G.CUX(), p = X.cuFgPuzzle(Date.now()); return { k: p.k, r: p.res, a: X.cuFgAmt(G.S.nation, p.res), s: X.stockNow(G.S.nation, Date.now())[p.res] }; });
await page.evaluate(k => document.querySelector(`#dsp-p-forge [data-act="fg-pick"][data-i="${k}"]`).click(), P.k);
await sleep(300);
const after = await page.evaluate(r => { const G = window.__game; return { s: G.S.nation.stock[r], h: G.S.nation.cuFh, t: (G.S.nation.tly || {}).cufg }; }, P.r);
check('a right guess is paid and kept', after.h && after.h.length === 1 && after.h[0].ok === 1 && after.h[0].a === P.a && after.s >= P.s + P.a - 0.5 && after.t === 1, { P, after });
check('no more guesses today', await page.evaluate(() => !document.querySelector('#dsp-p-forge [data-act="fg-pick"]')));
await page.evaluate(() => document.querySelector('#dsp-p-forge [data-act="fg-scratch"]').click()); await sleep(300);
check('the scratched ticket shows the prize', await page.evaluate(([a]) => new RegExp('\\+' + a + ' ').test(document.querySelector('#dsp-p-forge .fg-paid').textContent), [P.a]));
await page.evaluate(() => document.getElementById('dsp-p-forge').scrollIntoView({ block: 'start' }));
await page.screenshot({ path: path.join(OUT, 'cushow-forgery.png') });


/* Settings › Accessibility › Colour blindness: no puzzle's clue is a colour, and today's answered one stays as it was */
const clues = () => page.evaluate(() => { const X = window.__game.CUX(), now = Date.now();return Array.from({ length: 80 }, (_, i) => X.cuFgPuzzle(now + i * 864e5).d).filter(d => d.col).length; });
const judged = () => page.evaluate(() => [...document.querySelectorAll('#dsp-p-forge .fg-note')].map(e => e.outerHTML.replace(/\bcu[a-z]\d+/g, '')).join('') + document.querySelector('#dsp-p-forge .fg-done > p:not(.dsp-vh)').textContent);
const col0 = await clues(), was = await judged();
await act('ax', { f: 'cb', v: 'deu' });await sleep(300);
const col1 = await clues();await page.evaluate(() => window.__game.render());await sleep(300);
check('with Colour blindness set, a colour is never the clue', col0 > 5 && col1 === 0, [col0, col1]);
check('today’s answered notes stay as they were judged', was.length > 1000 && (await judged()) === was);
await act('ax', { f: 'cb', v: 'off' });

check('no script errors', errors.length === 0, errors);
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
