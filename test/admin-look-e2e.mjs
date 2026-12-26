// The admin portal's look (25 Dec 2026, game/parts/js/2026-12-25-admin-look.js) in a real portal: the trend lines on the
// Overview from two weeks of nightly records, one Refresh on every page of the menu, the portal's own tab icon and title,
// a game notice held back until the portal is left, reports drawn as what was reported, and the drawn empty pages. The
// pictures (admin-look-*.png) are taken in the light and in the dark theme.
//   python3 build.py && firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/admin-look-e2e.mjs"
import { OUT, FS_HOST, PROJECT, player, open, ready, found, register, until, check, finish, setClaims, text, clearEmulators, sleep } from './lib.mjs';
await clearEmulators();
const A = await player('admin'); const uidA = await open(A); await found(A, 'Adminland'); await register(A);
await setClaims(uidA, { admin: true });
const put = (p, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${p}`, { method: 'PATCH',
  headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) }).then(r => r.status);
const int = n => ({ integerValue: String(n) }), str = s => ({ stringValue: s }), map = o => ({ mapValue: { fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, int(v)])) } });

/* fifteen nights, the last of them yesterday's; the figures of 25 Dec 2026 on (std) in the last nine */
const DAY = 864e5, now = Date.now(), statuses = [];
for (let i = 0; i < 15; i++) { const d = new Date(now - (15 - i) * DAY).toISOString().slice(0, 10), w = Math.round(6 * Math.sin(i));
  statuses.push(await put('statsDays/' + d, { d: str(d), all: { mapValue: { fields: { nations: int(400 + i * 9), a1: int(120 + w * 3), a7: int(260 + i * 2 + w) } } },
    ...(i > 5 ? { std: map({ act: 300 - i * 2, space: 40 + i, rep: i % 4, help: 14 - i, bugs: 5 + (i % 3) }) } : {}) })); }
check('fifteen nightly records are written', statuses.every(s => s === 200), statuses.join());
await A.reload(); await ready(A);
await A.waitForSelector('.side-who .adm-pill');
const icon = () => A.$eval('link[rel="icon"]', l => decodeURIComponent(l.getAttribute('href'))), title = () => A.title();
const was = { icon: await icon(), title: await title() };
await A.setViewportSize({ width: 1440, height: 1000 });
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin"]'); await A.waitForSelector('.adm-kpis .akc');

// 11: the tab
check('the portal has its own tab icon, and its page in the title', await until(async () => /#6a3db3/.test(await icon()) && /Overview · Edictum portal$/.test(await title())), `${(await icon()).slice(0, 80)} / ${await title()}`);
check('and it is not the game’s', !/#6a3db3/.test(was.icon) && !/portal/.test(was.title), was.title);

// 14: the trend
const card = k => text(A, `.akc-${k}`);
/* the first question to the server starts it, which takes some seconds on a slow machine */
check('Nations, Today and This week have a line and the change since a week ago', await until(async () => (await A.$$('.akc-nations svg.akc-spark, .akc-today svg.akc-spark, .akc-week svg.akc-spark')).length === 3 && /up 63 in a week/.test(await card('nations')), 45000), `${await card('nations')} | ${await card('today')}`);
check('so do the figures counted since 25 December', (await A.$$('.akc-players svg.akc-spark, .akc-space svg.akc-spark, .akc-reports svg.akc-spark, .akc-help svg.akc-spark, .akc-bugs svg.akc-spark')).length === 5 && /down 14 in a week/.test(await card('players')) && /up 7 in a week/.test(await card('space')), `${await card('players')} | ${await card('space')}`);
check('fewer help queries is good news, and more of them is not', await A.$eval('.akc-help .akc-dl', e => !!e.querySelector('.akc-up') && /▼/.test(e.textContent)), await card('help'));
check('no figure or change runs out of its card', await A.$$eval('.adm-kpis .akc', els => els.every(e => e.scrollWidth <= e.clientWidth + 1 && [...e.querySelectorAll('.akc-n,.akc-spark')].every(c => c.getBoundingClientRect().right <= e.getBoundingClientRect().right + 1))));

// 20: reports, one of each kind
const T = { timestampValue: new Date(now - 36e5).toISOString() }, rep = (id, o) => put('reports/' + id, { t: T, by: str('zz'), reason: str('abuse'), reg: str('meridian'), target: str(uidA), name: str('Adminland'), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, str(v)])) });
const LONG = 'You are all fools and this region is a <b>swamp</b>. '.repeat(6).trim();
const KINDS = { chat: { kind: 'post', post: 'rc:meridian:a1', x: LONG }, post: { kind: 'post', post: 'cb:meridian:t1', x: 'Free gold for everyone: send me 10,000 first and you get it back tenfold.' }, ad: { kind: 'post', post: 'ad:meridian:u:0', x: 'WANTED: one capital, slightly used. No questions asked.' },
  peep: { kind: 'post', post: 'flk:u:1', x: 'My neighbour cannot count to ten.' }, letter: { kind: 'letter', post: 'a~b~1', x: 'Dear neighbour,\nyour flag is ugly and so is your anthem.' }, nation: { kind: 'nation', x: 'Ever downward · We like rude words here. · Anthem: The March of Mud · Mud, mud, glorious mud' } };
for (const [k, o] of Object.entries(KINDS)) statuses.push(await rep('look-' + k, o));
statuses.push(await rep('look-gone', { kind: 'nation', target: 'nobody-here', name: 'the Vanished', x: '' }), await rep('look-pic', { kind: 'post', post: 'rc:world:p1', x: '(a picture) look at this', target: 'nobody-here', name: 'the Vanished' }));
check('a report of each kind is written', statuses.every(s => s === 200), statuses.join());
const shows = async v => { await A.click(`.adm-nav [data-v="${v}"]`); await A.waitForSelector(`.adm-nav [data-v="${v}"][aria-current="page"]`); };
await shows('admin-reports'); await A.click('.adm-fresh .adm-rf');
check('each report is drawn as what was reported', await until(async () => (await A.$$('.adm-rep .adr')).length === 8, 15000), String((await A.$$('.adm-rep .adr')).length));
check('a chat line in its bubble, whole, its markup as words', (await A.$$eval('.adr-chat .adr-bub', els => els.map(e => e.textContent))).includes(LONG) && !(await A.$('.adr-bub b')));
check('a nation with its flag as it flies, and a nation that is gone with its letter', !!(await A.$('.adr-nation .adr-fl svg')) && (await A.$$eval('.adr-no', els => els.map(e => e.textContent).join())) === 'V,V', await A.$$eval('.adr-no', els => els.map(e => e.textContent).join()));
check('a topic with its title over its words', await text(A, '.adr-post .adr-ti') === 'Free gold for everyone', await text(A, '.adr-post'));
const fits = async () => A.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const shot = async (n, full = true) => { for (const t of ['light', 'dark']) { await A.evaluate(t => { document.documentElement.dataset.theme = t; }, t); await sleep(250); await A.screenshot({ path: `${OUT}/admin-look-${n}-${t}.png`, fullPage: full }); } };
await shot('reports');
await A.setViewportSize({ width: 390, height: 844 }); await sleep(300);
check('the reports fit a phone', await fits() <= 1, await fits() + ' px'); await A.screenshot({ path: OUT + '/admin-look-reports-phone.png' });
await A.setViewportSize({ width: 1440, height: 1000 });
await shows('admin'); await sleep(400); await shot('overview', false);

// 2, 8 and 23: every page of the menu
const views = await A.$$eval('.adm-nav [data-v^="admin"]', els => [...new Set(els.map(e => e.dataset.v))]), bad = [], drawn = [];
for (const v of views) {
  await shows(v); await until(async () => !(await A.$('.adm-fresh .adm-rf[disabled]')), 15000); await sleep(150);
  const r = await A.evaluate(() => { const m = document.querySelector('.adm-main'), again = [...m.querySelectorAll('button')].filter(b => /^(Refresh|Count again|Fetch again|Load again|Read again)$/.test(b.textContent.trim()));
    const f = m.querySelector('.adm-fresh'), h = m.querySelector('h1'), a = f && f.getBoundingClientRect(), b = h && h.getBoundingClientRect(), range = document.createRange(); if (h) range.selectNodeContents(h); const c = h && range.getBoundingClientRect();
    const p = f?.querySelector('button')?.getBoundingClientRect(), at = p && document.elementFromPoint(p.left + p.width / 2, p.top + p.height / 2);
    return { n: again.length, shut: !!p && !(at && at.closest('.adm-rf')), over: !!(a && c && a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top), wide: document.documentElement.scrollWidth - innerWidth, none: m.querySelectorAll('.adl-none svg').length, raw: m.querySelectorAll('[data-none]').length, t: document.title, b }; });
  if (r.n > 1 || r.shut || r.over || r.wide > 1 || r.raw || !/ · Edictum portal$/.test(r.t)) bad.push(v + ' ' + JSON.stringify(r)); if (r.none) drawn.push(v);
}
check(`all ${views.length} pages: one Refresh at most, which can be pressed, clear of the title, nothing too wide, the page named in the tab`, views.length > 25 && !bad.length, bad.join('\n'));
check('the pages with nothing on them are drawn', ['admin-hidden', 'admin-bans', 'admin-watch', 'admin-help'].every(v => drawn.includes(v) || !views.includes(v)) && drawn.length >= 6, drawn.join());
for (const v of ['admin-hidden', 'admin-regions', 'admin-health', 'admin-triage']) if (views.includes(v)) { await shows(v); await sleep(500); await shot(v.slice(6), false); }

// 12: the game stays out, and is told on the way out
const said = () => text(A, '#toast');
await shows('admin-reports');
/* an achievement earned while the portal is open, as one is from a save that comes back or a timer that ends */
const won = await A.evaluate(() => { const X = G.UX, held = X.unlocksOf(G.S.nation), a = G.RK.ACH.find(a => a.u && X.UNLOCKS[a.u] && !held.has(a.u) && X.UNLOCKS[a.u].k === 'frame'), n = G.clone(G.S.nation);
  n.ach = Object.assign({}, n.ach, { [a.id]: Date.now() }); G.commit(n); return X.UNLOCKS[a.u].n; });
await sleep(1200);
check('a game notice is not shown in the portal', !!won && !(await said()).includes(won), `${won}: ${await said()}`);
await A.click('[data-act="admin-close"]');
check('and is told once the portal is left', await until(async () => (await said()).includes(won), 8000), await said());
check('out of the portal the tab is the game’s again', await until(async () => !/#6a3db3/.test(await icon()) && !/portal/.test(await title())), `${(await icon()).slice(0, 80)} / ${await title()}`);
await finish();
