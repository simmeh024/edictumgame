// Wiki Administrators (functions/admin.js setWiki), on the emulators: an admin names one on the player's portal page
// (Inspect); every player sees the silver Wiki Administrator pill at once, with its book, in the chat, on the Community
// Board and on the nation card. A player may hold more than one role: every role's pill shows, highest first, and the
// name takes the colour of the highest (admin, moderator, wiki administrator, ambassador). Stood down, the pill goes
// and the other roles stay.
//   npm run test:wiki-admin
import { player, open, ready, found, register, until, check, finish, setClaims, text, restListAdmin, clearEmulators, sleep, clickPast, OUT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), W = await player('scribe'), B = await player('reader');
const uidA = await open(A); await found(A, 'Adminland');
const uidW = await open(W); await found(W, 'Scribeland');
const uidB = await open(B); await found(B, 'Readerland');
await register(A); await register(W); await register(B);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
const reg = await B.evaluate(() => G.S.nation.reg);
check('the test nations share one region', (await Promise.all([A, W].map(p => p.evaluate(() => G.S.nation.reg)))).every(r => r === reg), reg);
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const closeChat = async p => { if (await p.$('#rgc-dock:not([hidden])')) { await p.click('#rgc-dock [data-rgc="close"]'); await p.waitForSelector('#rgc-dock', { state: 'hidden' }); } };
const say = async (p, x) => { await openChat(p); await p.fill('#rgc-x', x); await p.press('#rgc-x', 'Enter'); };
const lineOf = (p, x) => p.$$eval('#rgc-list .rgc-l', (l, x) => (l.find(li => li.querySelector('.rgc-x')?.textContent === x) || {}).dataset?.id || '', x);
/* a line's role badges, in order, and its name's role class and colour */
const rolesOn = (p, x) => p.$$eval('#rgc-list .rgc-l', (l, x) => { const li = l.find(li => li.querySelector('.rgc-x')?.textContent === x); if (!li) return null;
  const nm = li.querySelector('.rgc-nm'), pills = [...li.querySelectorAll('.rgc-lh .staff-pill')];
  return { pills: pills.map(s => (s.className.match(/\b(mod|amb|wiki)\b/) || ['', 'st'])[1]), rl: [...nm.classList].find(c => c.startsWith('rl-')) || '', color: getComputedStyle(nm).color }; }, x);
const go = (p, v) => p.evaluate(v => document.querySelector(`.nav [data-v="${v}"]`).click(), v);
const inspect = async uid => {
  await A.evaluate(() => { location.hash = '#admin-players'; }); await until(async () => !!(await A.$('#admin-q')), 15000);
  await A.fill('#admin-q', uid); await A.click('#admin-search button:not([type])');
  await until(async () => !!(await A.$(`.tbl [data-act="admin-inspect"][data-id="${uid}"]`)), 15000);
  await A.click(`.tbl [data-act="admin-inspect"][data-id="${uid}"]`);
  await until(async () => (await text(A, '.adm-detail')).includes(uid), 15000);
  await A.click('.adp-tab[data-v="staff"]');/* the roles are on the Staff tools tab (5 Dec 2026) */
};

/* ── 1. lines before any appointment ── */
await say(W, 'Scribe here.');
await say(A, 'Admin here.');
await say(B, 'Reader here.');
await openChat(B);
check('everyone’s lines reach the region', await until(async () => !!(await lineOf(B, 'Scribe here.')) && !!(await lineOf(B, 'Admin here.')), 15000));
check('before the appointment, the scribe’s line has no role', JSON.stringify((await rolesOn(B, 'Scribe here.'))?.pills) === '[]');
await closeChat(A);

/* ── 2. an admin names the wiki administrator on the player's portal page ── */
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
await A.click('.adm-nav [data-v="admin-players"]');
await inspect(uidW);
check('the player page has a Wiki administrator section with Appoint', await until(async () => /Wiki administrator\s*Not a wiki administrator\s*Appoint as wiki administrator/.test(await text(A, '.adm-detail')), 15000), (await text(A, '.adm-detail')).slice(-600));
await A.click(`[data-act="admin-wikirole"][data-v="on"][data-id="${uidW}"]`);
check('appointing says so, and shows the silver pill', await until(async () => /Appointed\. Everyone sees the silver Wiki Administrator pill now\./.test(await text(A, '.adm-detail')) && !!(await A.$('.adm-detail .staff-pill.wiki'))
  && !!(await A.$(`[data-act="admin-wikirole"][data-v="off"][data-id="${uidW}"]`)), 15000), (await text(A, '.adm-detail')).slice(-400));
check('the hint says it is a title, with the colour order', /a title and nothing more/.test(await text(A, '.adm-detail')) && /admin, then moderator, then wiki administrator, then ambassador/.test(await text(A, '.adm-detail')));
check('the server keeps the list every player reads', await until(async () => (await restListAdmin('wikiAdmins')).some(d => d.id === uidW)));
check('and the audit log keeps the appointment', await until(async () => (await restListAdmin('adminAudit')).some(d => d.fields.action?.stringValue === 'wiki_appointed' && d.fields.target?.stringValue === uidW)));
await A.$eval('.adm-detail .staff-pill.wiki', e => e.closest('p').scrollIntoView({ block: 'center' }));
await A.screenshot({ path: OUT + '/wiki-admin-inspect.png' });

/* ── 3. every player sees it at once: silver name, the silver pill with its book ── */
await openChat(B);
const one = await until(async () => { const r = await rolesOn(B, 'Scribe here.'); return r && r.pills.join() === 'wiki' ? r : null; }, 15000);
check('in the chat, the line carries the silver Wiki Administrator badge', !!one && one.rl === 'rl-wiki', JSON.stringify(one));
check('its badge is the book, with the role’s name for screen readers', await B.$$eval('#rgc-list .rgc-l', l => { const li = l.find(li => li.querySelector('.rgc-x')?.textContent === 'Scribe here.'); const s = li.querySelector('.rgc-lh .staff-pill.wiki');
  return !!s && !s.querySelector('circle') && /Wiki Administrator/.test(s.textContent) && getComputedStyle(s).backgroundImage.includes('gradient'); }));

/* ── 4. an ambassador as well: both badges, wiki first, and the name stays silver ── */
await A.click(`[data-act="admin-ambrole"][data-v="on"][data-id="${uidW}"]`);
check('the admin can make the wiki administrator an ambassador too', await until(async () => !!(await A.$(`[data-act="admin-ambrole"][data-v="off"][data-id="${uidW}"]`)) && !!(await A.$(`[data-act="admin-wikirole"][data-v="off"][data-id="${uidW}"]`)), 15000), (await text(A, '.adm-detail')).slice(-600));
const two = await until(async () => { const r = await rolesOn(B, 'Scribe here.'); return r && r.pills.join() === 'wiki,amb' ? r : null; }, 15000);
check('both badges show, the wiki administrator’s first', !!two, JSON.stringify(await rolesOn(B, 'Scribe here.')));
check('and the name takes the wiki administrator’s silver over the ambassador’s blue', !!two && two.rl === 'rl-wiki', JSON.stringify(two));
await B.screenshot({ path: OUT + '/wiki-admin-chat.png' });
const sid = await lineOf(B, 'Scribe here.');
await B.click(`#rgc-list .rgc-l[data-id="${sid}"] button.rgc-flb`);
check('the nation card in the chat spells out both roles, the wiki administrator first', await until(async () => /Edictum Wiki.*ambassador of Edictum/s.test(await text(B, '#rgc-list .rgc-nc')), 15000), await text(B, '#rgc-list .rgc-nc'));
await B.click('#rgc-list .rgc-nc [data-rgc="nc"]');

/* ── 5. an admin who is a wiki administrator too: the staff colour comes first, both badges show ── */
await inspect(uidA);
await A.click(`[data-act="admin-wikirole"][data-v="on"][data-id="${uidA}"]`);
await until(async () => !!(await A.$(`[data-act="admin-wikirole"][data-v="off"][data-id="${uidA}"]`)), 15000);
const adm = await until(async () => { const r = await rolesOn(B, 'Admin here.'); return r && r.pills.join() === 'st,wiki' ? r : null; }, 15000);
check('an admin who is a wiki administrator: the staff badge, then the wiki one, and the staff colour', !!adm && adm.rl === 'rl-st', JSON.stringify(await rolesOn(B, 'Admin here.')));
await closeChat(B);

/* ── 6. the Community Board: every pill, highest first, and the name in the highest one's colour ── */
await closeChat(W);
await go(W, 'community'); await W.waitForSelector('.cbx-idx');
await W.click('.cb-start [data-act="cb-new"]');
await W.selectOption('#cb-f-reg', reg); await W.selectOption('#cb-f-tg', 'trade');
await W.fill('#cb-f-ti', 'The wiki needs editors'); await W.fill('#cb-f-x', 'Who can help with the trade pages?');
await clickPast(W, '#cb-nf button[type="submit"]');
check('the wiki administrator opens a topic', await until(async () => /The wiki needs editors/.test(await text(W, '.cb-post .cb-ti')), 15000));
const topic = await W.evaluate(() => location.hash);
await B.evaluate(h => { location.hash = h; }, topic);
const au = await until(async () => B.$eval('.cb-post .cb-au', a => { const n = a.querySelector('.cb-au-n'); return n && /Scribeland/.test(n.textContent) ? { pills: [...a.querySelectorAll('.staff-pill')].map(s => s.textContent), rl: n.className } : null; }).catch(() => null), 15000);
check('on the Board, the post shows the Wiki Administrator and the Ambassador pills, in that order', !!au && au.pills.join('|') === 'Wiki Administrator|Edictum Ambassador', JSON.stringify(au));
check('and the name in silver', !!au && /\brl-wiki\b/.test(au.rl), JSON.stringify(au));
await B.$eval('.cb-post .cb-au', e => e.scrollIntoView({ block: 'center' }));
await B.screenshot({ path: OUT + '/wiki-admin-board.png' });

/* ── 7. the nation card ── */
await B.evaluate(id => { location.hash = '#visit/' + id; }, uidW);
check('the nation card shows both pills, the wiki administrator’s first', await until(async () => /Scribeland/.test(await text(B, '.hero-name'))
  && (await B.$$eval('.hero-cat .staff-pill', l => l.map(s => s.textContent).join('|'))) === 'Wiki Administrator|Edictum Ambassador', 15000), await text(B, '.hero-cat'));
await B.screenshot({ path: OUT + '/wiki-admin-nation-card.png' });

/* ── 8. stood down: the silver pill goes, the ambassador stays ── */
await inspect(uidW);
await A.click(`[data-act="admin-wikirole"][data-v="off"][data-id="${uidW}"]`);
check('standing down says so', await until(async () => /No longer a wiki administrator\./.test(await text(A, '.adm-detail')), 15000));
check('the nation card keeps only the ambassador’s pill', await until(async () => (await B.$$eval('.hero-cat .staff-pill', l => l.map(s => s.textContent).join('|'))) === 'Edictum Ambassador', 15000), await text(B, '.hero-cat'));
check('the list no longer has them', !(await restListAdmin('wikiAdmins')).some(d => d.id === uidW));
await B.evaluate(() => { location.hash = '#nation'; }); await sleep(300);
await openChat(B);
const after = await until(async () => { const r = await rolesOn(B, 'Scribe here.'); return r && r.pills.join() === 'amb' ? r : null; }, 15000);
check('in the chat, the ambassador’s badge stays and the name turns blue', !!after && after.rl === 'rl-amb', JSON.stringify(await rolesOn(B, 'Scribe here.')));
await finish();
