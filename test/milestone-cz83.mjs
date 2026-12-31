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

// The 8.3 billion citizens gift: once the server finds every player nation's people passing 8.3 billion, it writes a
// line in every region's chat (sys 'mile'), which the game draws with a button to the gift: one box, holding the
// obsidian achievement 8.3 Billion, I Was Here and the Multitudo card pattern. There is no Firestore in this test: the
// milestone's time is set by hand (CZ83.at, as home/citizens or the chat line would give it) and the chat line is drawn
// into a list of its own with the chat's own rgcLine.
//   python3 build.py && node test/milestone-cz83.mjs
const DAY = 864e5;
for (const [theme, viewport, tag] of [['light', { width: 1280, height: 860 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_CZ83 = 1; try { localStorage.setItem('statehood.mlkopen.v1', '1'); } catch (e) {} });
  await page.goto(BASE);
  await page.fill('#d-name', 'Multitudia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  /* founded two days ago, after the other milestones' cuts, so no other gift is due */
  await page.evaluate(d => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.founded = Date.now() - 2 * d; G.commit(n); G.render(); }, DAY);
  const setAt = t => page.evaluate(([t]) => { const C = window.__game.CZ83P().CZ83; C.at = t; C.told = false; }, [t]);
  /* the toast: shown, or waiting its turn behind the founding's notices */
  const toastBtn = () => page.evaluate(() => { const T = window.__game.CZ83P().TOASTQ, is = x => !!(x && x.act && x.act.a === 'cz83-gift'); return is(T.cur) || T.q.some(is); });
  const shown = () => page.evaluate(() => !!document.getElementById('cz83'));
  /* the chat line, drawn by the chat's own rgcLine into a list of its own, shown over the page */
  const drawLine = (t, mix) => page.evaluate(([t, mix]) => {
    const Q = window.__game.CZ83P(), m = { id: Q.CZ83_ID, a: 'milestone', nm: 'Edictum', x: 'The game just surpassed 8.3 billion simulated citizens gamewide! Get a free gift here.', t, st: 'admin', tm: true, sys: 'mile', ...(mix ? { mix: true } : {}) };
    let box = document.getElementById('cz83-test-chat');
    if (!box) { box = document.createElement('div'); box.id = 'cz83-test-chat'; box.className = 'rgc-dock-test'; box.style.cssText = 'position:fixed;left:8px;bottom:8px;width:min(360px,calc(100vw - 16px));z-index:60;background:var(--sheet);border:1px solid var(--rule);padding:6px'; document.body.appendChild(box); }
    box.innerHTML = '<ul class="rgc-list" style="list-style:none;margin:0;padding:0">' + Q.rgcLine(m, false, null, window.__game.S.uid || '', false, null) + '</ul>';
    const b = box.querySelector('[data-act="cz83-gift"]'), li = box.querySelector('li');
    return { btn: b ? b.textContent : null, head: (box.querySelector('.rgc-sh span') || {}).textContent || '', cls: li ? li.className : '', menu: !!box.querySelector('.rgc-more'), chip: (box.querySelector('.cz83-chip') || {}).textContent || '' };
  }, [t, mix]);

  /* before the milestone */
  await sleep(2600);
  const before = await page.evaluate(() => { const Q = window.__game.CZ83P(), n = window.__game.S.nation; return { due: Q.cz83Due(n), mix: Q.cz83ChatMix([{ id: 'a', t: 1 }]).length, ach: !!(n.ach && n.ach['odd-cz83']), u: Q.unlocksOf(n).has('p-multitudo') }; });
  check(`${tag}: nothing before the milestone`, !before.due && before.mix === 1 && !before.ach && !before.u, before);
  check(`${tag}: no toast before it`, !(await toastBtn()));

  /* the milestone, passed an hour ago (after this nation was founded: it is within the month after) */
  const t0 = Date.now() - 3600e3;
  await setAt(t0);
  check(`${tag}: a toast offers the gift`, await until(toastBtn, 6000));
  const line = await drawLine(t0, false);
  check(`${tag}: the chat line says it and has the button`, line.btn === 'Get a free gift here' && /System · Milestone/.test(line.head) && /cz83-chat/.test(line.cls) && /rgc-cast/.test(line.cls), line);
  check(`${tag}: the server's line keeps its menu`, line.menu, line);
  const mixLine = await drawLine(t0, true);
  check(`${tag}: a line kept by the game has no menu`, !mixLine.menu && mixLine.btn, mixLine);
  await page.screenshot({ path: path.join(OUT, `cz83-${tag}-chat.png`) });
  if (tag === 'desk') await page.locator('#cz83-test-chat').screenshot({ path: path.join(OUT, 'cz83-chat-line.png') }).catch(() => {});
  /* kept in the region's list: placed by its time, never twice */
  const mix = await page.evaluate(t0 => { const Q = window.__game.CZ83P(), L = [{ id: 'x1', t: t0 - 5000 }, { id: 'x2', t: t0 + 5000 }], out = Q.cz83ChatMix(L);
    const again = Q.cz83ChatMix(out), late = Q.cz83ChatMix([{ id: 'y', t: t0 + 9000 }]);
    return { ids: out.map(m => m.id), again: again.length, top: late[0] && late[0].id }; }, t0);
  check(`${tag}: the line goes in the region's list at its time`, JSON.stringify(mix.ids) === JSON.stringify(['x1', 'milestoneCitizens83b', 'x2']), mix);
  check(`${tag}: and only once`, mix.again === 3, mix);
  check(`${tag}: above a full window of later lines`, mix.top === 'milestoneCitizens83b', mix);

  /* the button opens the gift */
  await page.click('#cz83-test-chat [data-act="cz83-gift"]');
  check(`${tag}: the button opens the gift`, await until(shown, 3000));
  const ui = await page.evaluate(() => ({ h: document.getElementById('cz83-h').textContent, d: document.getElementById('cz83-d').textContent, boxes: document.querySelectorAll('#cz83 .m50-box').length,
    focus: document.activeElement && document.activeElement.id, ok: document.getElementById('cz83-ok').hidden, say: document.getElementById('cz83-say').textContent,
    items: document.querySelectorAll('#cz83 .m100-reg li').length, top: (() => { const r = document.querySelector('#cz83 .m50').getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + 20); return !!(el && el.closest('#cz83')); })(),
    over: (() => { const d = document.querySelector('#cz83 .m50').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth + 0.5; })() }));
  check(`${tag}: one box, the heading and the box focused`, ui.boxes === 1 && /8\.3 billion citizens/.test(ui.h) && /Multitudia was here/.test(ui.d) && ui.focus === 'cz83-box', ui);
  check(`${tag}: an achievement and a pattern inside`, ui.items === 2 && /Click the box/.test(ui.say) && ui.ok === true, ui);
  check(`${tag}: on top of the chat and the page, and fits the screen`, ui.top && ui.over, ui);
  await sleep(300); await page.screenshot({ path: path.join(OUT, `cz83-${tag}-closed.png`) });
  /* Later closes it; the toast's button brings it back */
  await page.click('#cz83-later'); await sleep(300);
  check(`${tag}: Later closes it`, !(await shown()));
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'cz83-gift'; document.body.appendChild(b); b.click(); b.remove(); });
  check(`${tag}: the toast's button opens it again`, await until(shown, 3000));

  /* the box */
  await page.click('#cz83-box'); await sleep(1000);
  await page.screenshot({ path: path.join(OUT, `cz83-${tag}-open.png`) });
  if (tag === 'desk') await page.locator('#cz83 .m50').screenshot({ path: path.join(OUT, 'cz83-dialog.png') }).catch(() => {});
  const got = await page.evaluate(() => { const Q = window.__game.CZ83P(), n = window.__game.S.nation; return { c: n.cz83, ach: !!(n.ach && n.ach['odd-cz83']), tier: Q.ACH_BY_ID['odd-cz83'].t, name: Q.ACH_BY_ID['odd-cz83'].n,
    u: Q.unlocksOf(n).has('p-multitudo'), ok: document.getElementById('cz83-ok').hidden, go: document.getElementById('cz83-go').hidden, later: document.getElementById('cz83-later').hidden, say: document.getElementById('cz83-say').textContent, open: document.getElementById('cz83-g').classList.contains('open') }; });
  check(`${tag}: the box sets n.cz83`, got.c === 1 && got.open, got);
  check(`${tag}: the obsidian achievement 8.3 Billion, I Was Here`, got.ach && got.tier === 'o' && got.name === '8.3 Billion, I Was Here', got);
  check(`${tag}: the Multitudo pattern unlocked`, got.u, got);
  check(`${tag}: Collect and the Customise link show, Later goes`, !got.ok && !got.go && got.later && /yours/.test(got.say), got);
  await page.evaluate(() => window.__game.CZ83P().cz83Open());
  check(`${tag}: opening again changes nothing`, await page.evaluate(() => window.__game.S.nation.cz83 === 1));
  await page.click('#cz83-ok'); await sleep(300);
  check(`${tag}: Collect closes it`, !(await shown()));
  const after = await drawLine(t0, false);
  check(`${tag}: the line now says the gift is opened, without the button`, !after.btn && /Gift opened/.test(after.chip), after);
  check(`${tag}: no longer kept in the list once opened`, await page.evaluate(() => window.__game.CZ83P().cz83ChatMix([]).length === 0));
  check(`${tag}: cz83 kept when the record is normalised`, await page.evaluate(() => window.__game.S.nation.cz83 === 1));
  await page.evaluate(() => { const b = document.getElementById('cz83-test-chat'); if (b) b.remove(); });

  /* the pattern in Customise › Banner */
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(900);
  await page.evaluate(() => { const b = document.querySelector('[data-act="cz-sec"][data-v="b"]'); if (b) b.click(); }); await sleep(700);
  await page.evaluate(() => document.getElementById('cz-kr-p').click()); await sleep(400); /* its picker (docs/customise.md) */
  const ban = await page.evaluate(() => { const p = document.getElementById('cz-p-p-multitudo'); return { p: p ? !p.classList.contains('locked') && !!p.querySelector('svg.czp circle') : null }; });
  check(`${tag}: Multitudo usable in Customise › Banner`, !!ban.p, ban);
  if (ban.p) { await page.click('#cz-p-p-multitudo'); await sleep(400); }
  const cz = await page.evaluate(() => { const c = window.__game.S.nation.cz || {}; return { p: c.p, u: c.u || [] }; });
  check(`${tag}: the pattern can be chosen and is vouched for in cz.u`, cz.p === 'p-multitudo' && cz.u.includes('p-multitudo'), cz);
  if (tag === 'desk') { await page.locator('#cz-p-p-multitudo').screenshot({ path: path.join(OUT, 'cz83-pattern.png') }).catch(() => {}); await page.screenshot({ path: path.join(OUT, 'cz83-customise.png') }); }

  /* who may open it: founded before the milestone, whenever; founded after, only within the month after */
  const who = await page.evaluate(d => { const Q = window.__game.CZ83P(), now = Date.now(), at = now - 40 * d, n = { name: 'X', founded: 0 };
    return { old: Q.cz83Can({ ...n, founded: at - d }, now, at), late: Q.cz83Can({ ...n, founded: at + d }, now, at), soon: Q.cz83Can({ ...n, founded: at + d }, at + 2 * d, at), npc: Q.cz83Can({ ...n, founded: at - d, npc: true }, now, at),
      none: (() => { const was = Q.CZ83.at; Q.CZ83.at = 0; const v = Q.cz83Can({ ...n, founded: at - d }, now); Q.CZ83.at = was; return v; })() }; }, DAY);
  check(`${tag}: a nation founded before it may open it 40 days on`, who.old, who);
  check(`${tag}: one founded after it may within the month, not after`, who.soon && !who.late, who);
  check(`${tag}: never a computer nation, never before the milestone`, !who.npc && !who.none, who);
  /* a nation founded after it, 40 days on: no button, and the gift says its time is over */
  await page.evaluate(d => { const G = window.__game, n = G.clone(G.S.nation); delete n.cz83; n.founded = Date.now() - 10 * d; G.commit(n); G.render(); const C = G.CZ83P().CZ83; C.at = Date.now() - 40 * d; C.told = false; }, DAY);
  const late = await drawLine(Date.now() - 40 * DAY, false);
  check(`${tag}: too late: the line has no button`, !late.btn && !late.chip, late);
  await page.evaluate(() => window.__game.CZ83P().cz83Show());
  check(`${tag}: too late: no gift`, !(await shown()));
  check(`${tag}: and the pattern goes with the record`, await page.evaluate(() => !window.__game.CZ83P().unlocksOf(window.__game.S.nation).has('p-multitudo')));
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0);
