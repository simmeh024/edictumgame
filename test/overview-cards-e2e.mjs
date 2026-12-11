// The admin Overview's cards (game/parts/js/2026-12-11-overview-cards.js, 11 Dec 2026), in a real portal: ten cards in
// three rows, each a link or a button; the train card beside the bug reports counts what waits for the release train,
// and opens a dialog with those pull requests and the next departure; the space card opens the nations in space; the
// other cards open their portal page, Player search with the matching filter. GitHub's API is answered by the test
// (page.route), so the run needs no network: one pull request merged after the live commit, the live one, an older one.
//   python3 build.py && firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/overview-cards-e2e.mjs"
import { OUT, BASE, player, open, ready, found, register, until, check, finish, setClaims, text, clearEmulators, sleep } from './lib.mjs';
await clearEmulators();
const A = await player('admin');
const uidA = await open(A); await found(A, 'Adminland');
await register(A);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);

/* the live commit, as the build wrote it (build.py, live_commit) */
const ver = await (await fetch(BASE + '/version.json', { cache: 'no-store' })).json();
check('/version.json names the commit and its time beside the build', /^[0-9a-f]{40}$/.test(ver.c) && ver.ct > 1.7e12 && typeof ver.b === 'string', JSON.stringify(ver));
const iso = ms => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
const pr = (n, merged, title, more = {}) => ({ number: n, title, merged_at: merged, merge_commit_sha: String(n).padStart(40, '0'), base: { ref: 'main' },
  html_url: 'https://github.com/simmeh024/edictumgame/pull/' + n, user: { login: 'simmeh024' }, head: { ref: 'branch-' + n }, labels: [], ...more });
const PRS = [
  pr(2001, iso(ver.ct + 40 * 60e3), 'Overview cards that open what they count', { labels: [{ name: 'size-ok' }] }),
  pr(2000, iso(ver.ct), 'The commit that is live', { merge_commit_sha: ver.c }),
  pr(1999, iso(ver.ct - 3600e3), 'Something older, already live'),
  pr(1998, null, 'Closed without merging'),
];
let asked = 0;
await A.route('https://api.github.com/**', route => {
  const u = route.request().url(); asked++;
  const json = body => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  if (/\/repos\/simmeh024\/edictumgame\/pulls\?/.test(u)) return json(PRS);
  if (/\/actions\/workflows\/deploy\.yml\/runs\?/.test(u)) return json({ workflow_runs: [{ run_number: 812, status: 'in_progress', event: 'push', run_started_at: iso(Date.now() - 60e3), html_url: 'https://github.com/simmeh024/edictumgame/actions/runs/1' }] });
  return route.fulfill({ status: 404, body: '{}' });
});

// the Overview
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
await A.waitForSelector('.adm-kpis .akc');
const cards = () => A.$$eval('.adm-kpis .akc', els => els.map(e => ({ k: e.dataset.k, tag: e.tagName, href: e.getAttribute('href') || '', pop: e.getAttribute('aria-haspopup') || '' })));
const list = await cards();
check('ten cards, in three rows: the players, the world, what waits on the team',
  list.map(c => c.k).join() === 'players,live,today,week,nations,space,reports,help,bugs,train' && /Players.*The world.*Waiting on the team/.test(await text(A, '.adm-kpis')), JSON.stringify(list));
check('every card is a way in: a link to a portal page, or a button that opens a dialog',
  list.every(c => (c.tag === 'A' && /^#admin-/.test(c.href)) || (c.tag === 'BUTTON' && c.pop === 'dialog')) && list.filter(c => c.tag === 'BUTTON').map(c => c.k).join() === 'space,train', JSON.stringify(list));
check('the train card stands beside the bug reports', !!(await A.$('.akc-bugs + .akc-train')));
check('the numbers read as before for the other suites', /help queries to answer/.test(await text(A, '.adm-kpis')) && /0 ?new bug reports/.test(await text(A, '.adm-kpis')));
check('the train card counts the one pull request merged after the live commit', await until(async () => (await text(A, '.akc-train .akc-v')) === '1', 15000), await text(A, '.akc-train'));
check('and says when the next train leaves', /PRs on the train next train \d\d:\d\d( tomorrow)? · in /.test(await text(A, '.akc-train')), await text(A, '.akc-train'));
check('a row with nothing waiting says so, and one with something is marked', /All clear/.test(await text(A, '.akc-bugs')) && await A.$eval('.akc-train', e => e.classList.contains('hot')) && await A.$eval('.akc-bugs', e => e.classList.contains('calm')));
check('the hidden words say where each card leads', /Opens Online players/.test(await text(A, '.akc-live')) && /Opens a dialog/.test(await text(A, '.akc-train')));
await A.setViewportSize({ width: 1440, height: 1000 });
await sleep(300);
await A.screenshot({ path: OUT + '/overview-cards.png', fullPage: false });
const hover = await A.$('.akc-today'); await hover.hover(); await sleep(250);
check('a card answers the pointer', await A.$eval('.akc-today', e => getComputedStyle(e).transform !== 'none'));

// the train's dialog
await A.click('.akc-train');
await A.waitForSelector('#ao-train[open]');
const dlg = () => text(A, '#ao-train');
check('the train card opens a dialog headed with the count', /1 pull request on the train/.test(await text(A, '#ao-train-h')) && await A.evaluate(() => document.activeElement && document.activeElement.id) === 'ao-train-h', await text(A, '#ao-train-h'));
check('which lists the held pull request, with its number, title, branch and label', await until(async () => /#2001 ?Overview cards that open what they count size-ok/.test(await dlg()) && /branch-2001 · merged/.test(await dlg())), await dlg());
check('and not the live one, an older one or one never merged', !/#2000 ?The commit|#1999|#1998/.test((await dlg()).replace(/Live now:.*/, '')));
check('the next departure, in the portal\'s own time and in UTC, with the time left', /Next departure ?\d\d:\d\d.*· (00|06|12|18):00 UTC/.test(await dlg()) && /Leaves in ?(\d+ h( \d+ min)?|\d+ min|under a minute|a moment)/.test(await dlg()), await dlg());
check('what is live now', new RegExp('Live now: #2000 The commit that is live, commit ' + ver.c.slice(0, 7)).test(await dlg()), await dlg());
check('a Deploy run under way is named', /Deploy run #812 is under way/.test(await dlg()));
check('the pull request links to GitHub, in a new tab', await A.$eval('#ao-train .aot-n', a => a.href === 'https://github.com/simmeh024/edictumgame/pull/2001' && a.target === '_blank'));
check('as does the comparison of live with main', await A.$eval('#ao-train [data-aot-cmp]', (a, c) => a.href === `https://github.com/simmeh024/edictumgame/compare/${c.slice(0, 12)}...main`, ver.c));
await A.screenshot({ path: OUT + '/overview-train-dialog.png' });
const before = asked;
await A.click('#ao-train [data-aot-again]');
check('Check again asks GitHub afresh', await until(async () => asked > before));
await A.keyboard.press('Escape');
check('Escape closes it, and the focus is back on the card', await until(async () => !(await A.$('#ao-train')) && await A.evaluate(() => document.activeElement && document.activeElement.dataset.k) === 'train'));

// the space dialog
await A.click('.akc-space');
await A.waitForSelector('#ao-space[open]');
check('the space card opens the nations in space', /Nations in space/.test(await text(A, '#ao-space-h')) && await until(async () => /No nation has reached space yet/.test(await text(A, '#ao-space'))), await text(A, '#ao-space'));
await A.click('#ao-space [data-aod-close]');
check('Close closes it', await until(async () => !(await A.$('#ao-space'))));

// the cards that lead to a page
const page = () => A.evaluate(() => { const c = document.querySelector('.adm-nav [aria-current="page"]'); return c ? c.dataset.v : ''; });
const back = async () => { await A.click('.adm-nav [data-v="admin"]'); await A.waitForSelector('.adm-kpis .akc'); };
await A.click('.akc-today');
check('Today opens Player search, active in the last 24 hours', await until(async () => await page() === 'admin-players' && await A.$eval('#admin-act', s => s.value).catch(() => '') === 'd1'));
await back(); await A.click('.akc-week');
check('This week: the last 7 days', await until(async () => await page() === 'admin-players' && await A.$eval('#admin-act', s => s.value).catch(() => '') === 'd7'));
await back(); await A.click('.akc-nations');
check('Nations: every nation, no filter', await until(async () => await page() === 'admin-players' && await A.$eval('#admin-act', s => s.value).catch(() => 'x') === ''));
await back(); await A.click('.akc-live');
check('Playing now opens Online players', await until(async () => await page() === 'admin-online'));
await back(); await A.click('.akc-players');
check('Players opens Statistics', await until(async () => await page() === 'admin-stats'));
await back(); await A.click('.akc-help');
check('Help opens Help queries', await until(async () => await page() === 'admin-help'));
await back(); await A.click('.akc-bugs');
check('Bugs opens Bug reports', await until(async () => await page() === 'admin-bugs'));
await back(); await A.focus('.akc-reports'); await A.keyboard.press('Enter');
check('and from the keyboard: Reports opens Reports', await until(async () => await page() === 'admin-reports'));

// a phone, and the dark theme
await back();
await A.setViewportSize({ width: 390, height: 844 });
await sleep(400);
const wide = await A.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check('the cards fit a phone without sideways scrolling', wide <= 1, wide + ' px too wide');
check('two cards a row on a phone', await A.$$eval('.akc-g:first-of-type .akc', els => new Set(els.map(e => Math.round(e.getBoundingClientRect().top))).size === 2));
await A.screenshot({ path: OUT + '/overview-cards-phone.png', fullPage: false });
await A.setViewportSize({ width: 1440, height: 1000 });
await A.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
await sleep(300);
await A.screenshot({ path: OUT + '/overview-cards-dark.png', fullPage: false });
await A.click('.akc-train'); await A.waitForSelector('#ao-train[open]'); await sleep(300);
await A.screenshot({ path: OUT + '/overview-train-dialog-dark.png' });
await finish();
