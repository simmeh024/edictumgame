// The Games, round three, in the page: the week before GAMES_V3 still holds five events, but next week's draw already shows
// five besides the national sport and the host's swap can hold a new event; from GAMES_V3 the page holds six events, a
// new event's "Why this score" counts its buildings, training on it works, the help page says six, the computer nations
// compete in the new events, the medal ceremony shows all six, and the six events' tools fit on a phone.
//   python3 build.py
//   node test/games-round3.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the
// test probe, with the clock set to the week before GAMES_V3 and moved on from there.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gameSource } from '../game/source.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const html = gameSource();
const V3 = +html.match(/const GAMES_V3=(\d+)/)[1], WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5);
const at = e => EPOCH + e * WEEK + 2 * 864e5 + 3 * 3600e3;

let failed = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) failed++; };
const { chromium } = await import('playwright');
const browser = await chromium.launch();
const errs = [];
const setup = async (label, vp, t) => {
  const page = await (await browser.newContext(vp)).newPage();
  page.on('pageerror', e => errs.push(label + ': ' + e.message));
  await page.clock.setFixedTime(t);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Sixfold'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation);
  await page.evaluate(() => {
    const G = window.__game, M = G.GM2(), n = M.clone(G.S.nation), now = Date.now();
    for (const k of Object.keys(n.s)) n.s[k] = Math.min(100, Math.max(n.s[k], 70)); n.s.corrupt = 10; n.s.crime = 10;
    n.pop = 30; n.popAt = now;
    const cap = M.stockCap(n); n.stock = { food: cap, timber: cap, iron: cap, oil: 0, goods: cap }; n.stockAt = now; n._stockSet = true;
    M.commit(n); G.S.view = 'games'; G.render();
  });
  return page;
};
const game = (page, f, a) => page.evaluate(f, a);
const toWeek = async (page, e) => {
  await page.clock.setFixedTime(at(e));
  await game(page, () => { const G = window.__game, M = G.GM2(); M.commit(M.clone(G.S.nation)); G.S.view = 'games'; G.render(); });
};

/* ── desktop: the week before, the first week of six, and the week after ── */
{
  const page = await setup('desktop', { viewport: { width: 1280, height: 900 } }, at(V3 - 1));
  const before = await game(page, () => { const M = window.__game.GM2(), e = M.edOf(Date.now());
    return { e, evs: M.edEvents(e), rows: document.querySelectorAll('#main .gev').length, head: document.querySelector('#main header.vh').textContent,
      next: M.edDrawn(e + 1), note: (document.querySelector('#main .gm-draw') || {}).textContent || '', fresh: M.GEV_NEW }; });
  ok(before.e === V3 - 1 && before.evs.length === 5 && before.rows === 5 && /send teams to five events/.test(before.head), 'the week before round three still holds five events, and says so');
  ok(before.evs.every(k => !before.fresh.includes(k)), 'none of them new');
  ok(before.next.length === 6 && /one of those five for another event/.test(before.note), `next week's draw already shows five besides the national sport (${before.next.slice(1).join(', ')})`);

  await page.click('#main [data-act="g-bid"]');
  const sw = await game(page, () => { const M = window.__game.GM2(), e1 = M.edOf(Date.now()) + 1, d = M.edDrawn(e1);
    return { d, out: [...document.querySelectorAll('#gm-sw-o option')].map(o => o.value).filter(Boolean), ins: [...document.querySelectorAll('#gm-sw-i option')].map(o => o.value).filter(Boolean), fresh: M.GEV_NEW }; });
  const newIn = sw.ins.find(k => sw.fresh.includes(k));
  ok(sw.out.length === 5 && sw.out.every(k => sw.d.includes(k)) && sw.ins.length === 12 && sw.ins.every(k => !sw.d.includes(k)), `the swap offers next week's five drawn events out and the twelve others in (${sw.ins.length})`);
  ok(!!newIn, `a new event can be swapped in (${newIn})`);
  /* chosen and set in one go: on a slow machine the page's one late redraw after a start (its lazy code, the menu's
     markers) fell between the two and took the choice with it */
  await page.evaluate(([o, i]) => { for (const [id, v] of [['gm-sw-o', o], ['gm-sw-i', i]]) { const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('#main [data-act="g-swap"]').click(); }, [sw.out[0], newIn]);
  const bid = await game(page, () => { const G = window.__game, M = G.GM2(), b = M.c3MyBid(G.S.nation, M.edOf(Date.now()) + 1); return { sw: b.sw, note: (document.querySelector('#main .gm-bsw') || {}).textContent || '' }; });
  ok(bid.sw === sw.out[0] + '>' + newIn && /would swap/.test(bid.note), `the bid asks for it (${bid.sw})`);

  /* the bid's mascot: twenty-six shapes and thirty-two names, a new one chosen */
  const e1 = V3;
  const pick0 = await game(page, e => ({ ms: document.querySelectorAll(`#gm-ms-${e} option`).length, mn: document.querySelectorAll(`#gm-mn-${e} option`).length }), e1);
  ok(pick0.ms === 26 && pick0.mn === 32, `the mascot picker offers ${pick0.ms} shapes and ${pick0.mn} names`);
  await page.selectOption(`#gm-ms-${e1}`, 'owl');
  await page.selectOption(`#gm-mn-${e1}`, 'Waffle');
  const pick1 = await game(page, e => { const G = window.__game, M = G.GM2(), b = M.c3MyBid(G.S.nation, e); return { ms: b.ms, mn: b.mn, hint: (document.querySelector('#main .gm-bidm .gm-pick .hint') || {}).textContent || '' }; }, e1);
  ok(pick1.ms === 'owl' && pick1.mn === 'Waffle' && /Waffle the Owl/.test(pick1.hint), `the bid keeps the new mascot (${pick1.mn} the ${pick1.ms})`);

  /* the first week of six */
  await toWeek(page, V3);
  const wk = await game(page, inn => { const G = window.__game, M = G.GM2(), e = M.edOf(Date.now()), h = M.gamesHost(e);
    const li = [...document.querySelectorAll('#main .gev')].find(x => x.querySelector(`[data-act="g-focus"][data-ev="${inn}"]`));
    if (li) li.querySelector('details.gw').open = true;
    return { e, host: h.id === M.myId(), evs: M.edEvents(e), rows: document.querySelectorAll('#main .gev').length, head: document.querySelector('#main header.vh').textContent,
      swapped: /swapped the/.test(document.querySelector('#main .games-now').textContent), why: li ? li.querySelector('details.gw').textContent : '', hint: li ? li.querySelector('.hint').textContent : '' }; }, newIn);
  ok(wk.e === V3 && wk.host && wk.evs.length === 6 && wk.rows === 6, `from round three the page holds six events (${wk.evs.join(', ')})`);
  ok(/send teams to six events/.test(wk.head), 'and says six');
  ok(wk.evs.includes(newIn) && wk.swapped, `our swap holds the new event (${newIn}) and the page says so`);
  const masc = await game(page, () => (document.querySelector('#main .gm-masc figcaption b') || {}).textContent || '');
  ok(masc === 'Waffle the Owl', `the opening ceremony shows the host's new mascot (${masc})`);
  ok(/at most 15/.test(wk.why) && !/undefined|NaN/.test(wk.why) && wk.hint.length > 5, `its "Why this score" counts its buildings: ${wk.why.replace(/\s+/g, ' ').slice(0, 140)}…`);

  const tr0 = await game(page, () => { const G = window.__game, M = G.GM2(), en = M.entryOf(G.S.nation, M.edOf(Date.now())); return en ? (en.tr || {}) : {}; });
  await page.click(`#main [data-act="g-train"][data-ev="${newIn}"]`);
  const tr1 = await game(page, ev => { const G = window.__game, M = G.GM2(), en = M.entryOf(G.S.nation, M.edOf(Date.now())); return { tr: en.tr || {}, sc: en.sc[ev], chip: [...document.querySelectorAll('#main .chip')].map(c => c.textContent) }; }, newIn);
  ok((tr1.tr[newIn] || 0) === (tr0[newIn] || 0) + 1 && tr1.chip.includes('Trained ×1') && tr1.sc > 0, `training on the ${newIn} is booked, and the entry scores ${tr1.sc}`);

  const npc = await game(page, () => { const M = window.__game.GM2(), e = M.edOf(Date.now()), R = M.gamesResults(e), out = {};
    for (const k of M.edEvents(e)) { const rows = R.res[k]; out[k] = { n: rows.length, npc: rows.filter(r => r.p.npc && r.v > 0).length }; } return out; });
  ok(Object.values(npc).every(v => v.npc >= 3), `the computer nations compete in all six (${Object.entries(npc).map(([k, v]) => k + ' ' + v.npc).join(', ')})`);

  const help = await game(page, async () => { const nap = ms => new Promise(f => setTimeout(f, ms)); await window.EDICTUM_PROBE.lazy().lzLoad('help'); location.hash = '#help/games'; for (let i = 0; i < 50 && !document.querySelector('.help #help-games'); i++) await nap(100); const t = document.querySelector('#main').textContent; location.hash = '#games'; await nap(400); return t; });
  ok(/in six events: the host’s national sport and five more drawn for that week, from 17 in all/.test(help) && /swap one of the five drawn events/.test(help), 'the help page says six events, five drawn from seventeen');

  /* the week after: six podiums in the ceremony */
  await toWeek(page, V3 + 1);
  await page.click('#main [data-act="g-cer"]');
  const cer = await game(page, () => ({ evs: document.querySelectorAll('#g-cer .gc-ev').length, day: document.querySelectorAll('#g-cer .gc-day li').length }));
  ok(cer.evs === 6 && cer.day === 6, `the medal ceremony shows six podiums and the day for each (${cer.evs}, ${cer.day})`);
  await page.click('[data-act="g-cer-close"]');
  const after = await game(page, () => ({ pods: document.querySelectorAll('#main .pods .podc').length, rec: document.querySelectorAll('#main .grec tbody tr').length }));
  ok(after.pods === 6, `last week's results show six podiums (${after.pods})`);
}

/* ── phone, in the first week of six: the page fits ── */
{
  const page = await setup('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, at(V3));
  const fit = await game(page, () => ({ w: document.documentElement.scrollWidth, v: window.innerWidth, tools: document.querySelectorAll('#main .gev-x').length,
    wide: [...document.querySelectorAll('#main .gev, #main .gev-x')].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1).length }));
  ok(fit.tools === 6 && fit.w <= fit.v && !fit.wide, `on a phone the six events' tools fit (${fit.w}px of ${fit.v})`);
}
/* ── a bid above 600 (VIT-NUYVO): it stays what it is when the game is opened again, and a raise adds to it ── */
{
  const BV = +html.match(/const GM_BID_V=(\d+)/)[1], page = await setup('bid', { viewport: { width: 1280, height: 900 } }, at(BV - 1));
  const pill = () => game(page, () => ([...document.querySelectorAll('#main .pill')].map(p => p.textContent).find(t => /You bid with strength/.test(t)) || ''));
  await page.click('#main [data-act="g-bid"]');
  const first = await pill();
  ok(/strength \d+$/.test(first), `a bid is placed (${first})`);
  await game(page, () => { const G = window.__game, M = G.GM2(), n = M.clone(G.S.nation); M.c3MyBid(n, M.edOf(Date.now()) + 1).s = 850; M.commit(n); });
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation);
  await game(page, () => { const G = window.__game; G.S.view = 'games'; G.render(); });
  const kept = await pill(), row = await game(page, () => document.querySelector('#main .bids li').textContent.replace(/\s+/g, ' '));
  ok(/ 850$/.test(kept) && /850/.test(row), `opened again, the bid is still 850 (${kept}; ${row.trim()})`);
  const btn = await game(page, () => document.querySelector('#main [data-act="c3-raise"]').textContent);
  await page.click('#main [data-act="c3-raise"]');
  const up = await pill();
  ok(/ 862$/.test(btn) && / 862$/.test(up), `"${btn}" does what it says (${up})`);
}
ok(!errs.length, 'no errors in the page' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
