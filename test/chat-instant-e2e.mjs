// The chat opens and sends at once (28 Dec 2026), on the emulators with a slow road to the server: a line written to the
// alliance stands in the channel before the server has answered, once, and the box is free again; a refused one goes and
// its words come back; after a reload the alliance's tab and its lines are there from this browser before the server has
// said which alliances there are, and what the server says takes their place; and the drawer opens on its newest lines,
// with the older ones there a moment later.
//   npm run test:chat-instant
import { player, open, ready, found, register, until, check, finish, clearEmulators, sleep, nationDoc, restListAdmin, chatTab, ownSave, FS_HOST, PROJECT, OUT } from './lib.mjs';
await clearEmulators();
const B = await player('writer'), uid = await open(B); await found(B, 'Chatterly'); await register(B);
const owner = { authorization: 'Bearer owner', 'content-type': 'application/json' }, docUrl = path => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
const s = v => ({ stringValue: v }), n = v => ({ integerValue: String(v) });
for (let i = 0; i < 6; i++) {
  await fetch(docUrl('nations/' + uid) + '?updateMask.fieldPaths=pop', { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { pop: { doubleValue: 12 } } }) });
  await B.evaluate(() => { const n = G.clone(G.S.nation); n.pop = 12; n.popAt = Date.now(); G.commit(n); });
  if (await until(async () => { const d = await nationDoc(uid); return d && d.rec && d.rec.pop >= 11.9; }, 8000)) break;
}
const civic = d => B.evaluate(d => Promise.resolve(window.claude.use('civic')).then(a => a.request(d)).then(r => ({ ok: true, r }), e => ({ ok: false, message: e.message })), d);
const made = await civic({ op: 'alFound', name: 'The Chat Pact', ty: 'def', acc: 'open' });
const aid = made.ok ? made.r.aid || made.r.id || await until(() => B.evaluate(() => G.ALX().alMine()?.id || ''), 15000) : '';
check('an alliance is founded', !!aid, JSON.stringify(made));
/* sixty lines of a friend, the newest an hour old */
const now = Date.now(), put = (id, x, t) => fetch(docUrl(`alliances/${aid}/chat/${id}`), { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { a: s('a-friend'), nm: s('Quillmark'), x: s(x), t: n(t) } }) }).then(r => r.status);
const st = await Promise.all(Array.from({ length: 60 }, (_, i) => put('old' + String(i).padStart(2, '0'), 'Word ' + i + ' of a friend', now - 36e5 - (60 - i) * 60000)));
check('sixty lines stand in its channel', st.every(x => x === 200), [...new Set(st)].join());

const dock = '#rgc-dock:not([hidden])', openIt = async () => { if (!(await B.$(dock))) await B.click('.rgc-btn'); await B.waitForSelector(dock); };
await B.waitForSelector('.rgc-btn', { timeout: 20000 }); await openIt();
await until(() => B.$('#rgc-tab-ally'), 20000); await chatTab(B, 'ally');
const all0 = () => B.evaluate(() => { const b = document.getElementById('rgc-body'); return { lines: [...document.querySelectorAll('#rgc-list .rgc-l .rgc-x')].filter(x => /of a friend$/.test(x.textContent)).length, end: Math.round(b.scrollHeight - b.scrollTop - b.clientHeight), items: document.querySelectorAll('#rgc-list .rgc-l').length }; });
check('the channel shows them all, on the newest', await until(async () => { const q = await all0(); return q.lines === 60 && q.end < 4; }, 15000), JSON.stringify(await all0()));

/* ── its own line, before the server has answered ── */
let hold = 3000; await B.ctx.route(/\/civic$/, async r => { if (r.request().method() === 'POST') await sleep(hold); await r.continue().catch(() => {}); });
const state = () => B.evaluate(() => ({ pend: [...document.querySelectorAll('#rgc-list .rgc-l.pend .rgc-x')].map(x => x.textContent), all: [...document.querySelectorAll('#rgc-list .rgc-l .rgc-x')].map(x => x.textContent), box: (document.getElementById('rgc-ax') || {}).value }));
await B.fill('#rgc-ax', 'To the iron mines!'); const t0 = Date.now(); await B.press('#rgc-ax', 'Enter');
const first = await state(), took = Date.now() - t0;
check('a line stands in the channel the moment it is sent, on its way, and the box is empty', first.pend.join() === 'To the iron mines!' && first.box === '' && took < 2500, JSON.stringify([first.pend, first.box, took]));
await B.screenshot({ path: OUT + '/chat-instant-sent.png' });
check('and once the server has it, it is there once', await until(async () => { const q = await state(); return !q.pend.length && q.all.filter(x => x === 'To the iron mines!').length === 1; }, 20000), JSON.stringify(await state()));
hold = 300;
await B.fill('#rgc-ax', 'Too soon after the last'); await B.press('#rgc-ax', 'Enter');
const back = await until(async () => { const q = await state(); return q.box === 'Too soon after the last' && !q.pend.length && !q.all.includes('Too soon after the last') ? q : null; }, 15000);
check('a refused line goes, and its words are back in the box', !!back, JSON.stringify(await state()));
await B.fill('#rgc-ax', '');

/* ── from this browser after a reload, before the server ──
   A line that only this browser still holds is the proof: the server has lost it meanwhile. */
await sleep(5500);
const mine = (await restListAdmin(`alliances/${aid}/chat`)).find(d => d.fields.x?.stringValue === 'To the iron mines!');
await fetch(docUrl(`alliances/${aid}/chat/${mine.id}`), { method: 'DELETE', headers: owner }); await until(async () => !(await state()).all.includes('To the iron mines!'), 10000);
await put('kept', 'Kept by this browser', now - 6e5); await until(async () => (await state()).all.includes('Kept by this browser'), 10000); await sleep(5500);
await B.goto('about:blank'); await fetch(docUrl(`alliances/${aid}/chat/kept`), { method: 'DELETE', headers: owner });
/* every trip to the database takes 900 ms more; the page itself opens the drawer on the alliance as soon as it can */
await B.ctx.route(/\/Listen\/channel/, async r => { await sleep(900); await r.continue().catch(() => {}); });
await B.ctx.addInitScript(() => { const seen = window.__seen = { tab: 0, line: 0, gone: 0 }, T = setInterval(() => {
  try { const d = document.getElementById('rgc-dock'), b = document.querySelector('.rgc-btn'); if ((!d || d.hidden) && b) b.click();
    const t = document.querySelector('#rgc-tab-ally'); if (t && !seen.tab) seen.tab = performance.now(); if (t && t.getAttribute('aria-selected') !== 'true') t.click();
    const l = document.getElementById('rgc-list'), has = !!l && t && t.getAttribute('aria-selected') === 'true' && l.textContent.includes('Kept by this browser');
    if (has && !seen.line) { seen.line = performance.now(); seen.count = l.querySelectorAll('.rgc-l').length; } if (!has && seen.line && !seen.gone && /Word 59/.test(l.textContent)) { seen.gone = performance.now(); clearInterval(T); } } catch (e) {} }, 15); });
await open(B); await ready(B);
const seen = await until(() => B.evaluate(() => window.__seen.gone ? window.__seen : null), 60000) || await B.evaluate(() => window.__seen);
check('after a reload the alliance’s tab and its lines are there before the server has answered', seen.line > 0 && seen.count >= 20 && seen.gone - seen.line > 500, JSON.stringify(seen));
check('and what the server says takes their place', seen.gone > 0, JSON.stringify(seen));
await ownSave(B); check('the nation is the saved one, untouched', await B.evaluate(() => G.S.nation.name === 'Chatterly' && G.S.nation.pop > 11));

/* ── the newest lines first ── */
await B.click('#rgc-dock [data-rgc="close"]'); await sleep(300);
const opened = await B.evaluate(async () => { document.querySelector('.rgc-btn').click(); const l = document.getElementById('rgc-list'), show = () => [...l.children].filter(x => getComputedStyle(x).display !== 'none').length, at = () => { const b = document.getElementById('rgc-body'); return Math.round(b.scrollHeight - b.scrollTop - b.clientHeight); };
  const a = [show(), at()]; await new Promise(r => setTimeout(r, 1500)); return { a, b: [show(), at()], all: l.children.length, full: l.scrollHeight }; });
check('the drawer opens on its newest lines, at the end', opened.a[0] <= 24 && opened.a[1] < 4, JSON.stringify(opened));
check('and the older ones are there a moment later, the place unmoved', opened.b[0] === opened.all && opened.all >= 60 && opened.b[1] < 4, JSON.stringify(opened));
await B.evaluate(() => { document.getElementById('rgc-body').scrollTop = 0; }); await sleep(300);
check('scrolling up reaches the oldest', await B.evaluate(() => { const b = document.getElementById('rgc-body').getBoundingClientRect(), x = [...document.querySelectorAll('#rgc-list .rgc-x')].find(e => e.textContent === 'Word 0 of a friend'); if (!x) return false; const r = x.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom; }));
await B.screenshot({ path: OUT + '/chat-instant-top.png' });
await finish();
