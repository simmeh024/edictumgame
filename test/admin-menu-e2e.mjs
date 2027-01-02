// The admin portal's menu, sorted by job (12 December 2026; game/parts/js/2026-12-12-admin-menu.js): ten groups that
// every role reads in the same order, Bug reports a second time under Support, groups that fold and remember it, a
// search box (/ and Ctrl+K) with words for each page, pins kept with the account beside the portal's clock, red counts
// for work that has waited more than a day and grey ones for figures that are not work, the top and foot of the menu
// in sight while its links scroll, and the portal opening again on the last page used. The flag competition and the
// banknote design guide have left it.
import path from 'node:path';
import { FS_HOST, PROJECT, check, finish, until, player, open, ready, found, text, nationDoc, setClaims, clearEmulators } from './lib.mjs';

await clearEmulators();
/* ADM_SHOTS=<folder> keeps a picture of the menu at each step */
const SHOTS = process.env.ADM_SHOTS || '';
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const doc = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/`;
/* past the rules: the Firestore emulator takes "Bearer owner" as an admin credential */
const adminGet = async p => { const r = await fetch(doc + p, { headers: { authorization: 'Bearer owner' } }); return r.status === 200 ? (await r.json()).fields || {} : null; };
const adminPatch = (p, fields) => fetch(doc + p, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) }).then(r => r.status);
const pinsOf = f => ((f && f.pin && f.pin.arrayValue && f.pin.arrayValue.values) || []).map(v => v.stringValue).join();
const hash = p => p.evaluate(() => location.hash);
const groups = p => p.$$eval('.adm-nav .adm-nav-group:not([hidden])', s => s.map(x => x.getAttribute('aria-label'))).catch(() => []);
const inGroup = (p, g) => p.$$eval(`.adm-nav-group[data-g="${g}"] .adm-nav-row > a`, a => a.map(x => x.dataset.v)).catch(() => []);
const shown = p => p.$$eval('.adm-nav .adm-nav-group:not([hidden]) .adm-nav-row:not([hidden]) > a', a => a.map(x => x.dataset.v)).catch(() => []);
const label = (p, v) => text(p, `.adm-nav-row > a[data-v="${v}"] .adm-nav-l`);
const expanded = (p, g) => p.evaluate(g => { const b = document.getElementById('adm-gh-' + g); return b ? b.getAttribute('aria-expanded') : null; }, g);

/* a nation to report, and a report about it that has waited two days */
const B = await player('B');
const uidB = await open(B);
await found(B, 'Rowdyland');
await until(() => nationDoc(uidB));
const regB = (await nationDoc(uidB)).reg;
check('the old report is written', await adminPatch('reports/old1', { target: { stringValue: uidB }, reason: { stringValue: 'name' }, reg: { stringValue: regB },
  name: { stringValue: 'Rowdyland' }, by: { stringValue: 'someone' }, t: { timestampValue: new Date(Date.now() - 2 * 864e5).toISOString() } }) === 200);

/* ── the admin ── */
const A = await player('A');
const uidA = await open(A);
await found(A, 'Menuland');
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
check('the first time, the portal opens on the Overview', await until(async () => await hash(A) === '#admin' && !!(await A.$('.adm-nav'))));
check('eleven groups, by job', (await groups(A)).join('|') === 'Today|Ambassador’s desk|Players|Moderation|Support|Numbers|Events|World|Publishing|Health|System', (await groups(A)).join('|'));
check('Today holds what to look at first, Bug reports among it', (await inGroup(A, 'today')).join() === 'admin-triage,admin,admin-bugs,admin-feed,admin-online', (await inGroup(A, 'today')).join());
check('players, their nations and alliances are together', (await inGroup(A, 'players')).join() === 'admin-players,admin-watch,admin-alliances,admin-diplomacy,admin-fading,admin-gone');
check('Support has Bug reports too, as a second way in', (await inGroup(A, 'support')).join() === 'admin-inbox,admin-help,admin-bugs,admin-mentors,admin-ambnotes');
check('the numbers are together, the Citadel Ares numbers and Par Pari among them (#785)', (await inGroup(A, 'numbers')).join() === 'admin-stats,admin-shop,admin-letters,admin-survey,admin-balance,admin-cacfg,admin-parpari', (await inGroup(A, 'numbers')).join());
check('Publishing has Development news on top', (await inGroup(A, 'publish')).join() === 'admin-news,admin-edicts,admin-srvpages');
check('the flag competition and the banknote design guide are gone', !(await A.$('.adm-nav [data-v="admin-flagc"]')) && !(await A.$('.adm-nav [data-v="admin-notes"]')) && !/Banknote|Flag competition/.test(await text(A, '.adm-nav')));
check('the names are short', await label(A, 'admin-shop') === 'Shop' && await label(A, 'admin-letters') === 'Letters' && await label(A, 'admin-watch') === 'Watchlist'
  && await label(A, 'admin-diplomacy') === 'Diplomacy' && await label(A, 'admin-colloquium') === 'Colloquium (AMA)' && await label(A, 'admin-audit') === 'Audit log');
check('every page of the portal is in the menu, each with an icon of its own', await A.evaluate(() => {
  const by = new Map();
  for (const a of document.querySelectorAll('.adm-nav-row > a')) { const ic = a.querySelector('.adm-nav-ic svg') && a.querySelector('.adm-nav-ic').innerHTML; if (!ic || by.has(a.dataset.v) && by.get(a.dataset.v) !== ic) return false; by.set(a.dataset.v, ic); }
  const P = window.EDICTUM_PROBE && window.EDICTUM_PROBE.ADMNAV;
  return by.size >= 37 && new Set(by.values()).size === by.size && !!P && P.views().every(v => by.has(v));
}));
await shot(A, '1-menu');
check('no group holds more than eight pages', await A.evaluate(() => [...document.querySelectorAll('.adm-nav-group')].every(g => g.querySelectorAll('.adm-nav-row').length <= 8)));

/* ── counts ── */
check('a report that has waited two days is counted in red', await until(() => A.evaluate(() => {
  const c = document.querySelector('.adm-nav-group[data-g="mod"] a[data-v="admin-reports"] .chip');
  return !!c && c.textContent === '1' && c.classList.contains('adm-c-late');
}), 20000));
check('and so is Needs attention', await A.evaluate(() => { const c = document.querySelector('a[data-v="admin-triage"] .chip'); return !!c && c.classList.contains('adm-c-late'); }));
await A.click('.adm-nav [data-v="admin-online"]');
check('who is online is counted in grey: a figure, not work', await until(() => A.evaluate(() => {
  const c = document.querySelector('.adm-nav-group[data-g="today"] a[data-v="admin-online"] .chip');
  return !!c && +c.textContent >= 1 && c.classList.contains('adm-c-info') && !c.classList.contains('adm-c-late');
}), 20000));

/* ── folding ── */
check('Today never folds', !(await A.$('#adm-gh-today')) && await expanded(A, 'players') === 'true');
await A.click('#adm-gh-players');
check('a heading folds its group', await until(async () => await expanded(A, 'players') === 'false' && (await A.$$eval('.adm-nav-group[data-g="players"] .adm-nav-row', r => r.every(x => x.hidden)))));
await A.click('#adm-gh-mod');
check('a folded group shows what its pages count, in red when something has waited over a day', await until(() => A.evaluate(() => {
  const c = document.querySelector('#adm-gh-mod .chip'); return !!c && c.textContent === '1' && c.classList.contains('adm-c-late');
})));
await shot(A, '2-folded');
await A.reload(); await ready(A); await A.waitForSelector('.adm-nav');
check('folding is remembered on this device', await until(async () => await expanded(A, 'players') === 'false' && await expanded(A, 'mod') === 'false'));
await A.click('#adm-gh-mod');
check('and a heading opens it again', await until(async () => await expanded(A, 'mod') === 'true' && (await shown(A)).includes('admin-reports')));

/* ── finding a page ── */
await A.focus('#adm-main'); await A.keyboard.press('/');
check('/ goes to the search box', await until(() => A.evaluate(() => document.activeElement && document.activeElement.id === 'adm-find')));
await A.keyboard.type('ban');
check('typing narrows the menu to the pages that match', await until(async () => (await shown(A)).join() === 'admin-bans,admin-roleplay'), (await shown(A)).join());
await A.keyboard.press('Enter');
check('Enter opens the first, and the next search starts afresh', await until(async () => await hash(A) === '#admin-bans' && (await A.inputValue('#adm-find')) === '' && (await shown(A)).length > 20));
await A.focus('#adm-main'); await A.keyboard.press('Control+k');
check('so does Ctrl+K', await until(() => A.evaluate(() => document.activeElement && document.activeElement.id === 'adm-find')));
await A.keyboard.type('money');
check('a page answers to words for what it holds (money: Shop)', await until(async () => (await shown(A)).join() === 'admin-shop'), (await shown(A)).join());
await shot(A, '3-search');
check('a short list stays at the top, with no gap under its heading', await A.evaluate(() => {
  const h = document.querySelector('.adm-nav-group:not([hidden]) .adm-nav-label').getBoundingClientRect(), a = document.querySelector('.adm-nav-row:not([hidden]) > a').getBoundingClientRect();
  return a.top - h.bottom < 16;
}));
await A.fill('#adm-find', 'alliances');
check('a search reaches into a folded group', await until(async () => (await shown(A)).join() === 'admin-alliances'), (await shown(A)).join());
await A.fill('#adm-find', 'zzqx');
check('and says so when nothing matches', await until(async () => /No page matches/.test(await text(A, '.adm-nav-none')) && !(await shown(A)).length));
await A.keyboard.press('Escape');
check('Escape clears the search', await until(async () => (await A.inputValue('#adm-find')) === '' && (await shown(A)).length > 20));
await A.click('#adm-gh-players');

/* ── pins ── */
const statsRow = '.adm-nav-group[data-g="numbers"] .adm-nav-row[data-k="admin-stats"]';
await A.hover(statsRow); await A.click(statsRow + ' .adm-pin');
check('the star pins a page to the top', await until(async () => (await groups(A))[0] === 'Pinned' && (await inGroup(A, 'pinned')).join() === 'admin-stats'));
await A.hover('.adm-main'); await shot(A, '4-pinned');
check('the pin is kept with the account', await until(async () => pinsOf(await adminGet('staffPrefs/' + uidA)) === 'admin-stats'));
await A.selectOption('#adm-tz', 'UTC');
check('changing the portal’s clock keeps the pins', await until(async () => { const f = await adminGet('staffPrefs/' + uidA); return !!f && f.tz && f.tz.stringValue === 'UTC' && pinsOf(f) === 'admin-stats'; }));
await A.evaluate(() => localStorage.removeItem('edictum.admpin')); await A.reload(); await ready(A); await A.waitForSelector('.adm-nav');
check('on another device the pins come back from the account', await until(async () => (await inGroup(A, 'pinned')).join() === 'admin-stats', 15000));
await A.click('.adm-nav-pinned .adm-pin');
check('pressing the star again unpins it, and the clock stays', await until(async () => { const f = await adminGet('staffPrefs/' + uidA); return !(await A.$('.adm-nav-pinned')) && !!f && !f.pin && !!f.tz && f.tz.stringValue === 'UTC'; }));

/* ── the menu's ends stay in sight ── */
await A.setViewportSize({ width: 1280, height: 720 });
check('on a desktop the links scroll between the search box and the way back', await until(() => A.evaluate(() => {
  const nav = document.querySelector('.adm-sidebar .adm-nav'), back = document.querySelector('.adm-return').getBoundingClientRect(), find = document.getElementById('adm-find').getBoundingClientRect();
  return nav.scrollHeight > nav.clientHeight + 40 && back.bottom <= innerHeight && back.top > 0 && find.top >= 0 && find.bottom < innerHeight;
})));
await A.setViewportSize({ width: 390, height: 760 });
await A.click('#adm-menu-toggle');
check('on a phone the drawer has them too', await until(() => A.evaluate(() => {
  const m = document.getElementById('adm-menu'), back = document.querySelector('.adm-return').getBoundingClientRect();
  return m.open && back.bottom <= innerHeight && back.top > 0 && !!document.getElementById('adm-find');
})));
await shot(A, '5-phone');
await A.click('.adm-nav [data-v="admin-health"]');
await A.setViewportSize({ width: 1280, height: 900 });

/* ── coming back ── */
check('the page is open', await until(async () => await hash(A) === '#admin-health'));
await A.click('[data-act="admin-close"]');
/* while the admin is away, another report comes in */
check('a new report is written', await adminPatch('reports/new1', { target: { stringValue: uidA }, reason: { stringValue: 'name' }, reg: { stringValue: regB },
  name: { stringValue: 'Menuland' }, by: { stringValue: 'someone' }, t: { timestampValue: new Date().toISOString() } }) === 200);
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
check('the portal opens again on the last page used', await until(async () => await hash(A) === '#admin-health' && !!(await A.$('.adm-nav [data-v="admin-health"][aria-current="page"]'))));
check('and counts afresh on the way in, whichever page that is', await until(() => A.evaluate(() => {
  const c = document.querySelector('.adm-nav-group[data-g="mod"] a[data-v="admin-reports"] .chip'); return !!c && c.textContent === '2';
}), 15000));
/* straight on to Reports, seconds after a full load: the page is drawn before the way in's own answer is there, and must not
   stay with the list of the last visit (it did, by chance, on 26 December 2026) */
await A.click('.adm-nav [data-v="admin-reports"]'); await A.click('[data-act="admin-refresh"]');
check('Reports is loaded in full', await until(() => A.evaluate(() => /Menuland/.test(document.querySelector('.adm-reps')?.textContent || '') && !document.querySelector('[data-act="admin-refresh"]').disabled), 30000));
await A.click('.adm-nav [data-v="admin-health"]'); await A.click('[data-act="admin-close"]');
check('one more report is written', await adminPatch('reports/new2', { target: { stringValue: 'someone-else' }, reason: { stringValue: 'name' }, reg: { stringValue: regB },
  name: { stringValue: 'Lateland' }, by: { stringValue: 'someone' }, t: { timestampValue: new Date().toISOString() } }) === 200);
await A.waitForSelector('.side-who .adm-pill');
check('Reports opens on the list it had', await A.evaluate(async () => {
  document.querySelector('.side-who .adm-pill').click(); await new Promise(r => setTimeout(r, 0));
  document.querySelector('.adm-nav [data-v="admin-reports"]').click(); const t = document.querySelector('.adm-reps')?.textContent || ''; return /Menuland/.test(t) && !/Lateland/.test(t);
}));
check('and shows the new report when it is in', await until(async () => /Lateland/.test(await text(A, '.adm-reps')), 15000));
await A.click('.adm-nav [data-v="admin-health"]');

/* ── a moderator: the same groups in the same order, only fewer ── */
const M = await player('M');
const uidM = await open(M);
await found(M, 'Modland');
await setClaims(uidM, { mod: true }); await M.reload(); await ready(M);
await M.waitForSelector('.side-who .adm-pill'); await M.click('.side-who .adm-pill');
check('a moderator’s portal opens on the Reports', await until(async () => await hash(M) === '#admin-reports' && !!(await M.$('.adm-nav'))));
check('in the admins’ groups and order, only fewer', (await groups(M)).join('|') === 'Today|Ambassador’s desk|Players|Moderation|Support|Numbers|Events|World|Health', (await groups(M)).join('|'));
/* since 18 Dec 2026 every page an ambassador has, and Statistics, Deployment Operations and Bug reports to read; since 2 Jan
   2027 the nations in the roleplay region */
const modPages = 'admin-triage,admin-bugs,admin-online,amb,amb-welcome,amb-rooms,amb-silences,amb-praise,amb-asks,admin-players,admin-fading,admin-gone,'
  + 'admin-reports,admin-chat,admin-flagup,admin-inbox,admin-help,admin-bugs,admin-ambnotes,admin-stats,admin-colloquium,admin-council,admin-roleplay,admin-deploy';
check('with the pages a moderator may open', (await M.$$eval('.adm-nav-row > a', a => a.map(x => x.dataset.v))).join() === modPages, (await M.$$eval('.adm-nav-row > a', a => a.map(x => x.dataset.v))).join());
await shot(M, '6-moderator');
check('the short menu sits at the top, each page right under its heading', await M.evaluate(() => [...document.querySelectorAll('.adm-nav-group:not([hidden])')].every(g => {
  const h = g.querySelector('.adm-nav-label').getBoundingClientRect(), a = g.querySelector('.adm-nav-row:not([hidden]) > a').getBoundingClientRect();
  return a.top - h.bottom < 16;
})));
const chatRow = '.adm-nav-group[data-g="mod"] .adm-nav-row[data-k="admin-chat"]';
await M.hover(chatRow); await M.click(chatRow + ' .adm-pin');
check('a moderator pins their own', await until(async () => pinsOf(await adminGet('staffPrefs/' + uidM)) === 'admin-chat' && (await inGroup(M, 'pinned')).join() === 'admin-chat'));

/* ── an ambassador (18 Dec 2026): the same groups again, fewer still, their own desk first ── */
const E = await player('E');
const uidE = await open(E);
await found(E, 'Envoyland');
await setClaims(uidE, { amb: true }); await E.reload(); await ready(E);
await E.waitForSelector('.side-who .adm-pill.amb'); await E.click('.side-who .adm-pill.amb');
check('an ambassador’s portal opens on Your round', await until(async () => await hash(E) === '#amb' && !!(await E.$('.adm-nav')), 15000), await hash(E));
check('in the same groups and order, fewer than a moderator’s', (await groups(E)).join('|') === 'Today|Ambassador’s desk|Players|Moderation|Support|Events', (await groups(E)).join('|'));
check('with the pages an ambassador may open', (await E.$$eval('.adm-nav-row > a', a => a.map(x => x.dataset.v))).join()
  === 'admin-online,amb,amb-welcome,amb-rooms,amb-silences,amb-passed,amb-praise,amb-asks,admin-players,admin-fading,admin-gone,admin-reports,admin-chat,admin-flagup,admin-help,admin-colloquium,admin-council',
  (await E.$$eval('.adm-nav-row > a', a => a.map(x => x.dataset.v))).join());
await shot(E, '7-ambassador');

/* ── players see none of it ── */
check('a player has no portal', !(await B.$('.adm-pill')) && !(await B.$('.adm-nav')));
await finish();
