// GIFs in the chats (functions/gifs.js; the game's GIF block), on the emulators with a stand-in for GIPHY on this machine
// (authConfig/giphy base, honoured only in the emulators). With no key there is no GIF button. The admin pastes a key on
// Admin portal › Region chats: one GIPHY refuses is not kept; a good one is tried, kept server-side and switches GIFs
// on, and the audit log notes it without the key. A player searches from the GIF button: trending, then words, then
// More; only what the rating allows shows; choosing one sends it at once with the words in the box, or alone; another
// player's search is answered from the server's cache; the page never asks GIPHY's API itself; Escape closes the search.
// The server refuses a GIF it never showed the writer. Answers quote a GIF line. Settings › Chat › GIFs: a still to tap,
// or nothing until tapped. The admin's chat log shows the GIF. Switching GIFs off keeps the key and takes the button
// away; saving again with the box empty switches them on. Screenshots go to test/out/.
//   npm run test:chat-gifs
import http from 'node:http';
import { player, open, ready, found, register, until, check, finish, setClaims, text, restListAdmin, clearEmulators, sleep, FS_HOST, PROJECT, OUT } from './lib.mjs';
await clearEmulators();

/* ── the stand-in GIPHY: six GIFs a page (the fifth PG, the sixth R), 401 for any key but the good one ── */
const GOOD = 'goodkey12345', hits = [];
const giphy = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), P = Object.fromEntries(u.searchParams);hits.push({ path: u.pathname, ...P });
  if (P.api_key !== GOOD) { r.writeHead(401, { 'content-type': 'application/json' }).end('{"message":"Unauthorized"}'); return; }
  const trend = u.pathname === '/v1/gifs/trending', off = Number(P.offset) || 0, pre = trend ? 'trend' : (P.q || '').replace(/[^a-z]/gi, '').slice(0, 6) || 'x';
  const data = Array.from({ length: 6 }, (_, i) => ({ id: pre + 'Gif' + (off + i), rating: i === 5 ? 'r' : i === 4 ? 'pg' : 'g', title: `${trend ? 'Trending' : P.q} ${off + i} GIF by Tester`,
    images: { fixed_width: { width: '200', height: String(120 + i * 10) } } }));
  r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ data, pagination: { total_count: trend ? 6 : 60, offset: off, count: 6 } }));
});
await new Promise(res => giphy.listen(0, '127.0.0.1', res));
const STUB = 'http://127.0.0.1:' + giphy.address().port;
const docUrl = p => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${p}`;
const adminSet = (p, fields) => fetch(docUrl(p), { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) }).then(r => r.status);
const adminGet = async p => { const r = await fetch(docUrl(p), { headers: { authorization: 'Bearer owner' } }); return r.status === 200 ? (await r.json()).fields || {} : null; };
check('the emulators are pointed at the stand-in GIPHY', await adminSet('authConfig/giphy', { base: { stringValue: STUB } }) === 200);

/* GIPHY's media: a one-pixel GIF from here, and every address the pages ask for */
const PIXEL = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'), media = [], asked = [];
const A = await player('admin'), B = await player('gifter');
for (const p of [A, B]) {
  await p.ctx.route(/^https:\/\/media\.giphy\.com\//, r => { media.push(r.request().url()); r.fulfill({ status: 200, contentType: 'image/gif', body: PIXEL }); });
  p.on('request', q => asked.push(q.url()));
}
const uidA = await open(A); await found(A, 'Adminia');
const uidB = await open(B); await found(B, 'Giffany');
await register(A); await register(B);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A); await A.waitForSelector('.layout');
const reg = await B.evaluate(() => G.S.nation.reg);
check('both nations share a region', reg && reg === await A.evaluate(() => G.S.nation.reg));

const lines = async () => (await restListAdmin(`rchat/${reg}/chat`)).map(d => ({ id: d.id, a: d.fields.a?.stringValue, x: d.fields.x?.stringValue ?? '', gf: d.fields.gf?.mapValue?.fields || null, t: Number(d.fields.t?.integerValue || 0) }));
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const tiles = p => p.$$eval('#gif-pk .gif-pk-i', l => l.map(b => b.getAttribute('aria-label')));
/* the writing box's + menu: the script marks, a GIF and (admins) a picture */
const ADD = '#rgc-addb-rgc', MENU = '#rgc-addm-rgc';
const menuOpen = p => p.evaluate(m => { const el = document.querySelector(m); return !!el && !el.hidden && el.getBoundingClientRect().height > 0; }, MENU);
const focusIs = (p, sel) => p.evaluate(sel => document.activeElement === document.querySelector(sel), sel);
const openGif = async p => { if (!(await menuOpen(p))) await p.click(ADD); await p.waitForSelector(MENU + ' [data-gif="open"]', { state: 'visible' }); await p.click(MENU + ' [data-gif="open"]'); };
const civic = (p, d) => p.evaluate(async d => { try { const api = await window.claude.use('civic'), r = await api.request(d); return r && r.data && !('ok' in r) ? r.data : r; } catch (e) { return { err: e.details?.code || e.code || String(e) }; } }, d);
const gifTrend = () => hits.filter(h => h.path === '/v1/gifs/trending' && h.api_key === GOOD && h.limit === '24');

/* ── 1. no key: no button ── */
await openChat(B); await sleep(1500);
check('with no key, the chat has no GIF button', !(await B.$('#rgc-foot [data-gif="open"]')) && await B.evaluate(() => window.EDICTUM_PROBE.GIF().GIF.on === false));
check('and GIPHY has heard nothing', hits.length === 0);
/* a duel (2026-12-19-chat-duel-pin.js) is always there to add where the player may write, so the + menu stands without GIFs */
check('with no GIFs, the + menu holds the script marks and a duel', !!(await B.$(ADD)) && !(await B.$('#rgc-form > .rgc-scrb')) && (await B.getAttribute(ADD, 'aria-label')) === 'Add script or a duel', await B.getAttribute(ADD, 'aria-label'));

/* ── 2. the admin's key ── */
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-chat"]');
check('Region chats has the GIF card, with no key yet', await until(async () => /GIFs are off: there is no GIPHY key yet/.test(await text(A, '#acx-gif')), 15000), await text(A, '#acx-gif'));
await A.fill('#acx-gif-k', 'badkey12345'); await A.click('#acx-gif-f button[type="submit"]');
check('a key GIPHY refuses is not kept', await until(async () => /GIPHY did not accept that key/.test(await text(A, '#acx-gif')), 15000), await text(A, '#acx-gif'));
check('it was tried once on GIPHY, and nothing was saved', hits.some(h => h.api_key === 'badkey12345' && h.limit === '1') && !(await adminGet('authConfig/giphy'))?.key && !(await adminGet('home/gifs')));
await A.fill('#acx-gif-k', GOOD); await A.check('#acx-gif-f input[value="g"]'); await A.click('#acx-gif-f button[type="submit"]');
check('a good key is tried, kept, and GIFs go on', await until(async () => { const t = await text(A, '#acx-gif'); return /GIPHY accepted the key/.test(t) && /GIFs are on: .*Key ending in …2345, rating G, set /.test(t); }, 15000), await text(A, '#acx-gif'));
const cfg = await adminGet('authConfig/giphy'), flag = await adminGet('home/gifs');
check('the key and rating are kept server-side, and home/gifs says GIFs are on', cfg?.key?.stringValue === GOOD && cfg.rating?.stringValue === 'g' && cfg.off?.booleanValue === false && flag?.on?.booleanValue === true, JSON.stringify({ cfg, flag }));
check('the page holds no copy of the key', !(await A.content()).includes(GOOD) && (await A.inputValue('#acx-gif-k')) === '');
const audit = await restListAdmin('adminAudit');
check('the audit log notes the new key, without it', audit.some(d => d.fields.action?.stringValue === 'gifs_key' && /…2345/.test(d.fields.reason?.stringValue || '')) && !JSON.stringify(audit).includes(GOOD));
await A.screenshot({ path: OUT + '/chat-gifs-admin.png' });

/* ── 3. a player searches ── */
await B.evaluate(() => window.EDICTUM_PROBE.GIF().gifFlag(true));
check('the GIF joins the + menu beside the writing box', await until(async () => (await B.getAttribute(ADD, 'aria-label')) === 'Add script, a GIF or a duel') && !(await B.$('#rgc-form > .rgc-scrb')) && !(await menuOpen(B)));
check('the + says it opens a menu, and its name says what is in it', (await B.getAttribute(ADD, 'aria-haspopup')) === 'menu' && (await B.getAttribute(ADD, 'aria-expanded')) === 'false' && (await B.getAttribute(ADD, 'aria-label')) === 'Add script, a GIF or a duel');
await B.fill('#rgc-x', 'hello cats');
await B.click(ADD);
const items = await B.$$eval(MENU + ' [role="menuitem"]', l => l.map(b => b.querySelector('b').textContent));
check('the + opens the menu: In your script, GIF and Duel, the first with the focus', await menuOpen(B) && (await B.getAttribute(ADD, 'aria-expanded')) === 'true' && items.join('|') === 'In your script|GIF|Duel' && await focusIs(B, MENU + ' [data-rgc="scr"]'), items.join('|'));
check('it opens above the +, inside the drawer', await B.evaluate(([a, m]) => { const r = document.querySelector(a).getBoundingClientRect(), q = document.querySelector(m).getBoundingClientRect(), d = document.getElementById('rgc-dock').getBoundingClientRect(); return q.bottom <= r.top + 1 && q.left >= d.left - 1 && q.right <= d.right + 1 && q.top >= 0; }, [ADD, MENU]));
await B.screenshot({ path: OUT + '/chat-gifs-menu.png' });
await B.keyboard.press('ArrowDown');
const k1 = await focusIs(B, MENU + ' [data-gif="open"]');
await B.keyboard.press('ArrowDown');
const k1b = await focusIs(B, MENU + ' [data-rgc="duel"]');
await B.keyboard.press('ArrowDown');
const k2 = await focusIs(B, MENU + ' [data-rgc="scr"]');
await B.keyboard.press('End');
const k3 = await focusIs(B, MENU + ' [data-rgc="duel"]');
await B.keyboard.press('Home');
check('Down, Up, Home and End walk the menu, round from the last to the first', k1 && k1b && k2 && k3 && await focusIs(B, MENU + ' [data-rgc="scr"]'));
await B.keyboard.press('Escape');
check('Escape closes the menu, not the drawer, and the + has the focus again', !(await menuOpen(B)) && (await B.getAttribute(ADD, 'aria-expanded')) === 'false' && await focusIs(B, ADD) && !!(await B.$('#rgc-dock:not([hidden])')));
await B.keyboard.press('ArrowUp');
check('Up on the + opens it at the last item', await menuOpen(B) && await focusIs(B, MENU + ' [data-rgc="duel"]'));
await B.keyboard.press('Tab');
check('Tab leaves it closed', !(await menuOpen(B)));
await B.click(ADD); await B.click('#rgc-x');
check('a click elsewhere closes it', !(await menuOpen(B)) && (await B.getAttribute(ADD, 'aria-expanded')) === 'false');
await B.click(ADD); await B.click(MENU + ' [data-rgc="scr"]');
check('In your script puts the line between [[ and ]], closes the menu and goes back to the box', /^\[\[hello cats\]\]$/.test(await B.inputValue('#rgc-x')) && !(await menuOpen(B)) && await focusIs(B, '#rgc-x'), await B.inputValue('#rgc-x'));
await B.fill('#rgc-x', 'hello cats');
await openGif(B);
check('the search opens above the box with what is trending, rated G only', await until(async () => (await tiles(B)).length === 4 && /Trending on GIPHY\. Choose one to send it with the words in the box\./.test(await text(B, '#gif-pk-s'))), JSON.stringify(await tiles(B)) + ' ' + await text(B, '#gif-pk-s'));
check('its words box has the focus, the menu has closed, and GIPHY’s attribution shows', await B.evaluate(() => document.activeElement?.id === 'gif-q') && !(await menuOpen(B)) && /Powered by GIPHY/.test(await text(B, '#gif-pk')));
check('each GIF is labelled by its title', (await tiles(B))[0] === 'Trending 0');
check('the server asked GIPHY for trending with the key, rating G, 24 and the messaging bundle', gifTrend().length === 1 && gifTrend()[0].rating === 'g' && gifTrend()[0].bundle === 'messaging_non_clips', JSON.stringify(gifTrend()));
await B.fill('#gif-q', 'cats');
check('words search GIPHY', await until(async () => /GIFs for “cats”/.test(await text(B, '#gif-pk-s')) && (await tiles(B))[0] === 'cats 0'), await text(B, '#gif-pk-s'));
const s1 = hits.filter(h => h.path === '/v1/gifs/search');
check('once, with the words and the rating', s1.length === 1 && s1[0].q === 'cats' && s1[0].rating === 'g' && s1[0].offset === '0' && s1[0].lang === 'en', JSON.stringify(s1));
await B.screenshot({ path: OUT + '/chat-gifs-picker.png' });
await B.click('#gif-pk [data-gif="more"]');
check('More GIFs adds the next page', await until(async () => (await tiles(B)).length === 8) && hits.some(h => h.path === '/v1/gifs/search' && h.offset === '24'));
await B.click('#gif-pk .gif-pk-i >> nth=1');
const line = await until(async () => (await lines()).find(l => l.a === uidB && l.gf), 15000);
check('choosing a GIF sends it at once with the words, as gf {id, w, h}', line && line.x === 'hello cats' && line.gf.id?.stringValue === 'catsGif1' && Number(line.gf.w?.integerValue) === 200 && Number(line.gf.h?.integerValue) === 130, JSON.stringify(line));
check('the search closed and the box is empty', !(await B.$('#gif-pk')) && (await B.inputValue('#rgc-x')) === '');
await A.click('.adm-return'); await ready(A); await openChat(A);
const drawn = p => p.$eval(`#rgc-list .rgc-l[data-id="${line?.id}"]`, li => li.querySelector('.rgc-x')?.textContent === 'hello cats' && li.querySelector('img.gif-img')?.getAttribute('src') === 'https://media.giphy.com/media/catsGif1/200w.webp').catch(() => false);
check('both nations see the GIF from GIPHY’s servers, under the words', await until(async () => await drawn(B) && await drawn(A), 15000));
check('fetched from GIPHY’s media servers, never its API', media.some(u => /\/media\/catsGif1\/200w\.webp$/.test(u)) && !asked.some(u => /api\.giphy\.com/.test(u)));
await B.screenshot({ path: OUT + '/chat-gifs-line.png' });

/* ── 4. the cache, Escape, a GIF alone ── */
await A.click(ADD);
check('an admin’s menu has the picture too', (await A.$$eval(MENU + ' [role="menuitem"] b', l => l.map(b => b.textContent))).join('|') === 'In your script|GIF|Picture|Duel' && (await A.getAttribute(ADD, 'aria-label')) === 'Add script, a GIF, a picture or a duel');
await openGif(A);
check('another player’s trending comes from the server’s cache, not GIPHY', await until(async () => (await tiles(A)).length === 4) && gifTrend().length === 1, String(gifTrend().length));
await A.keyboard.press('Escape');
check('Escape closes the search, gives the focus back to the +, and the drawer stays', await until(async () => !(await A.$('#gif-pk')) && await focusIs(A, ADD)) && !!(await A.$('#rgc-dock:not([hidden])')));
await sleep(1700);
await openGif(B); await until(async () => (await tiles(B)).length === 4);
await B.click('#gif-pk .gif-pk-i >> nth=0');
const alone = await until(async () => (await lines()).find(l => l.a === uidB && l.gf?.id?.stringValue === 'trendGif0'), 15000);
check('a GIF goes alone too, with no words', alone && alone.x === '', JSON.stringify(alone));
check('drawn without an empty line of words', await until(() => B.$eval(`#rgc-list .rgc-l[data-id="${alone?.id}"]`, li => !li.querySelector('.rgc-x') && !!li.querySelector('img.gif-img')).catch(() => false)));

/* ── 5. answers ── */
await A.click(`#rgc-list .rgc-more[data-id="${line?.id}"]`); await A.click('.rgc-menu [data-rgc="reply"]');
check('answering a GIF line names it in the bar', await until(async () => /GIF · hello cats/.test(await text(A, '#rgc-rebar'))));
await A.fill('#rgc-x', 'Nice one'); await A.press('#rgc-x', 'Enter');
check('the answer quotes it with the GIF mark', await until(() => B.$$eval('#rgc-list .rgc-l', l => { const li = l.find(x => x.querySelector('.rgc-x')?.textContent === 'Nice one'); return !!li && !!li.querySelector('.rgc-q .gif-qm') && /hello cats/.test(li.querySelector('.rgc-q').textContent); }), 15000));

/* ── 6. the server's checks ── */
await sleep(1700);
check('a GIF the server never showed the writer is refused', (await civic(B, { op: 'rcPost', reg, x: '', gf: { id: 'neverShown1', w: 200, h: 200 } })).err === 'gif_unknown');
check('nor one it showed another player only', (await civic(A, { op: 'rcPost', reg, x: '', gf: { id: 'catsGif2', w: 200, h: 140 } })).err === 'gif_unknown');
check('nor one GIPHY rated R, which the search never showed', (await civic(B, { op: 'rcPost', reg, x: '', gf: { id: 'trendGif5', w: 200, h: 170 } })).err === 'gif_unknown');
check('a malformed GIF is refused', (await civic(B, { op: 'rcPost', reg, x: 'hi', gf: { id: '../x', w: 1, h: 1 } })).err === 'gif_bad');

/* ── 7. Settings › Chat › GIFs ── */
const toSettings = async () => { await B.evaluate(() => { if (window.G.CHAT().RGC.open) document.querySelector('#rgc-dock [data-rgc="close"]')?.click(); }); await B.evaluate(() => { G.S.view = 'settings'; G.render(); }); await B.click('#sg-tab-chat'); await B.waitForSelector('#set-chat-gif'); };
const tapBtn = `#rgc-list .rgc-l[data-id="${line?.id}"] [data-gif="play"]`;
await toSettings();
check('Settings › Chat has a GIFs card that says what GIPHY sees', /GIFs/.test(await text(B, '#set-chat-gif')) && /GIPHY sees your IP address/.test(await text(B, '#set-chat-gif')));
await B.check('#set-chat-gif input[value="still"]');
check('the choice is kept on this device', await B.evaluate(() => localStorage.getItem('edictum.gif.show')) === 'still');
await openChat(B);
check('a still GIF shows a still picture with a play mark', await until(() => B.$eval(tapBtn, b => b.getAttribute('aria-pressed') === 'false' && /\/200w_s\.gif$/.test(b.querySelector('img').src) && /GIF/.test(b.textContent)).catch(() => false)));
await B.click(tapBtn);
check('tapping it plays it; tapping again stops it', await until(() => B.$eval(tapBtn, b => b.getAttribute('aria-pressed') === 'true' && /\/200w\.webp$/.test(b.querySelector('img').src)).catch(() => false))
  && (await B.click(tapBtn), await until(() => B.$eval(tapBtn, b => b.getAttribute('aria-pressed') === 'false' && /\/200w_s\.gif$/.test(b.querySelector('img').src)).catch(() => false))));
await toSettings(); await B.check('#set-chat-gif input[value="tap"]'); await openChat(B);
check('with "nothing until I tap", the frame is empty: no picture asked of GIPHY', await until(() => B.$eval(tapBtn, b => !!b.querySelector('svg.gif-ph') && !b.querySelector('img')).catch(() => false)));
await B.click(tapBtn);
check('and a tap plays it', await until(() => B.$eval(tapBtn, b => b.getAttribute('aria-pressed') === 'true' && /\/200w\.webp$/.test(b.querySelector('img')?.src || '')).catch(() => false)));

/* ── 8. the admin's chat log, switching off and on ── */
await A.evaluate(() => document.querySelector('#rgc-dock [data-rgc="close"]')?.click());
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-chat"]');
check('the admin’s chat log shows the GIF', await until(() => A.$$eval('#acx-log .acx-l', l => l.some(li => li.querySelector('img.gif-img')?.getAttribute('src') === 'https://media.giphy.com/media/catsGif1/200w.webp' && /hello cats/.test(li.textContent))), 15000));
await A.click('#acx-gif [data-gifadm="off"]');
check('Switch GIFs off keeps the key and turns GIFs off', await until(async () => /GIFs are switched off\. The key is kept/.test(await text(A, '#acx-gif')), 15000) && (await adminGet('home/gifs'))?.on?.booleanValue === false && (await adminGet('authConfig/giphy'))?.key?.stringValue === GOOD);
await B.evaluate(() => window.EDICTUM_PROBE.GIF().gifFlag(true));
check('the GIF goes from the chat; the + menu keeps the script marks and a duel', await until(async () => !(await B.$('#rgc-form [data-gif="open"]')) && (await B.getAttribute(ADD, 'aria-label')) === 'Add script or a duel'));
check('GIF lines already sent still show', !!(await B.$(`#rgc-list .rgc-l[data-id="${line?.id}"] .gif-l`)));
check('the search says GIFs are off (each server reads the settings again within a minute)', await until(async () => (await civic(B, { op: 'gifFind', q: 'dogs' })).on === false, 75000, 5000));
await A.click('#acx-gif-f button[type="submit"]');
check('Save and switch GIFs on, with the box empty, uses the kept key', await until(async () => /GIFs are on/.test(await text(A, '#acx-gif')), 15000) && (await adminGet('home/gifs'))?.on?.booleanValue === true);
check('the audit log notes off and on', await until(async () => { const a = await restListAdmin('adminAudit'); return a.some(d => d.fields.action?.stringValue === 'gifs_off') && a.some(d => d.fields.action?.stringValue === 'gifs_on'); }));

/* ── 9. on a phone ── */
await B.setViewportSize({ width: 390, height: 844 });
await B.evaluate(() => window.EDICTUM_PROBE.GIF().gifFlag(true));
await openChat(B);
await until(async () => !!(await B.$(ADD)));
await B.click(ADD);
check('on a phone the menu opens whole above the +, not clipped by the box', await menuOpen(B) && await B.evaluate(([a, m]) => { const r = document.querySelector(a).getBoundingClientRect(), el = document.querySelector(m), q = el.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + 8); return q.left >= 0 && q.right <= innerWidth + 1 && q.top >= 0 && q.bottom <= r.top + 1 && !!hit && el.contains(hit); }, [ADD, MENU]));
await B.screenshot({ path: OUT + '/chat-gifs-phone-menu.png' });
await B.click(MENU + ' [data-gif="open"]');
check('on a phone the search fits above the box', await until(async () => (await tiles(B)).length === 4) && await B.evaluate(() => { const r = document.getElementById('gif-pk').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.width > 300; }));
await B.screenshot({ path: OUT + '/chat-gifs-phone.png' });

giphy.close();
await finish();
