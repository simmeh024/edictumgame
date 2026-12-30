// The admin Overview's cards (game/parts/js/2026-12-11-overview-cards.js, 11 Dec 2026), in a real portal: ten cards in
// three rows, each a link or a button; the train card beside the bug reports counts what waits for the release train,
// and opens a dialog with those pull requests and the next departure; the space card opens the nations in space; the
// other cards open their portal page, Player search with the matching filter. GitHub's API is answered by the test
// (page.route), so the run needs no network: one pull request merged after the live commit, the live one, an older one.
// Since 15 Dec 2026 the Players card carries every nation and stands in the middle row, and the first row has the
// Online card, which opens the charts (game/lazy/onlinehist.js) over the server's counts, which the test writes.
//   python3 build.py && firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/overview-cards-e2e.mjs"
import { OUT, BASE, FS_HOST, PROJECT, player, open, ready, found, register, until, check, finish, setClaims, text, clearEmulators, sleep } from './lib.mjs';
await clearEmulators();
const A = await player('admin');
const uidA = await open(A); await found(A, 'Adminland');
await register(A);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);

/* the server's counts (functions/online-log.js; the tick is functions/home-live.js, which the emulator never runs): nine
   days of day records, 1 to 4 online by turns, and the rolling record's last 20 hours, 1 to 6 */
const NOW = Date.now(), HR = 3600e3, D0 = NOW - 9 * 864e5, FIVE = 300e3;
const adminPatch = (p, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${p}`, { method: 'PATCH',
  headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) }).then(r => r.status);
const ints = a => ({ arrayValue: { values: a.map(v => ({ integerValue: String(v) })) } });
const ROLL = Array.from({ length: 20 * 12 }, (_, i) => [NOW - 20 * HR + i * FIVE, 1 + i % 6]);
let seeded = 0;
for (let d = D0 - (D0 % 864e5); d < NOW; d += 864e5) {
  const pts = [];
  for (let a = Math.max(d, D0 - (D0 % FIVE)); a < Math.min(d + 864e5, NOW - 20 * HR); a += FIVE) pts.push([a, 1 + (a / FIVE) % 4]);
  if (pts.length) seeded += await adminPatch('onlineLog/d' + new Date(d).toISOString().slice(0, 10), { t: ints(pts.map(x => x[0])), n: ints(pts.map(x => x[1])) }) === 200 ? 1 : 0;
}
check('the server\'s counts are written', seeded >= 9 && await adminPatch('onlineLog/day', { t: ints(ROLL.map(x => x[0])), n: ints(ROLL.map(x => x[1])), at: { integerValue: String(NOW) }, since: { integerValue: String(D0) } }) === 200, String(seeded));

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
/* the cards are there at once and each figure as it comes in (26 Dec 2026): the checks below read them all */
await A.waitForFunction(() => { const t = k => (document.querySelector('.adm-kpis .akc-' + k) || {}).textContent || '';
  return ['nations', 'players', 'live', 'space'].every(k => /\d/.test(((document.querySelector('.akc-' + k + ' .akc-v')) || {}).textContent || '')) && !/counting…/.test(t('hist')); }, null, { timeout: 30000 });
const cards = () => A.$$eval('.adm-kpis .akc', els => els.map(e => ({ k: e.dataset.k, tag: e.tagName, href: e.getAttribute('href') || '', pop: e.getAttribute('aria-haspopup') || '' })));
const list = await cards();
check('eleven cards, in three rows: the players, the world, what waits on the team',
  list.map(c => c.k).join() === 'nations,hist,today,week,players,live,space,reports,help,bugs,train' && /Players.*The world.*Waiting on the team/.test(await text(A, '.adm-kpis')), JSON.stringify(list));
check('every card is a way in: a link to a portal page, or a button that opens a dialog',
  list.every(c => (c.tag === 'A' && /^#admin-/.test(c.href)) || (c.tag === 'BUTTON' && c.pop === 'dialog')) && list.filter(c => c.tag === 'BUTTON').map(c => c.k).join() === 'hist,space,train', JSON.stringify(list));
const rowsOf = sel => A.$$eval(sel, els => { const r = new Map(); for (const e of els) { const t = Math.round(e.getBoundingClientRect().top); r.set(t, (r.get(t) || 0) + 1); } return [...r.values()].join(); });
check('the total nation count leads the first row, top left; Players, Playing now and In space share the middle row',
  !!(await A.$('#akc-players + .akc-nations')) && /Nations ?\d+ ?nations in all, dormant ones included ?\d+ active · \d+ dormant/.test(await text(A, '.akc-nations'))
  && !!(await A.$('#akc-world + .akc-players + .akc-live + .akc-space')) && /Players ?\d+ ?active in the last \d+ days/.test(await text(A, '.akc-players'))
  && await rowsOf('.akc-g:first-of-type .akc') === '4' && await rowsOf('.akc-g3 .akc') === '3', `${await rowsOf('.akc-g:first-of-type .akc')} / ${await rowsOf('.akc-g3 .akc')}`);
check('no card\'s name is cut short', await A.$$eval('.adm-kpis .akc-k', els => els.every(e => e.scrollWidth <= e.clientWidth + 1)), await A.$$eval('.adm-kpis .akc-k', els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent).join()));
check('the Online card: the most online at once in the last 24 hours, its line, and the mean against the day before',
  await until(async () => (await text(A, '.akc-hist .akc-v')) === '6', 15000) && !!(await A.$('.akc-hist svg.akc-spark path.akc-sl'))
  && /most online at once in the last 24 hours ?at \d\d:\d\d · mean 3\.\d · [▲▼] \d+% (more|fewer) on the day before/.test(await text(A, '.akc-hist')), await text(A, '.akc-hist'));
check('the train card stands beside the bug reports', !!(await A.$('.akc-bugs + .akc-train')));
check('the numbers read as before for the other suites', /help queries to answer/.test(await text(A, '.adm-kpis')) && /0 ?new bug reports/.test(await text(A, '.adm-kpis')));
check('the train card counts the one pull request merged after the live commit', await until(async () => (await text(A, '.akc-train .akc-v')) === '1', 15000), await text(A, '.akc-train'));
check('and says when the next train leaves', /PRs on the train next train \d\d:\d\d( tomorrow)? · in /.test(await text(A, '.akc-train')), await text(A, '.akc-train'));
check('a row with nothing waiting says so, and one with something is marked', /All clear/.test(await text(A, '.akc-bugs')) && await A.$eval('.akc-train', e => e.classList.contains('hot')) && await A.$eval('.akc-bugs', e => e.classList.contains('calm')));
check('the hidden words say where each card leads', /Opens Online players/.test(await text(A, '.akc-live')) && /Opens a dialog/.test(await text(A, '.akc-train')));
await A.setViewportSize({ width: 1440, height: 1000 });
await sleep(300);
await A.screenshot({ path: OUT + '/overview-cards.png', fullPage: false });
/* by its name, not by a handle: a figure coming in draws the cards again, and the card in hand is then no longer on the page
   (CI, 30 Dec 2026: "Element is not attached to the DOM", twice) */
await A.hover('.akc-today');
check('a card answers the pointer', await until(async () => A.$eval('.akc-today', e => getComputedStyle(e).transform !== 'none')));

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
/* the check over first: when it ends it draws the Overview again (aoTrainLoad), and after the dialog has closed that
   would replace the card the focus has just gone back to */
check('and the check is over', await until(async () => (await text(A, '#ao-train [data-aot-again]')) === 'Check again'), await text(A, '#ao-train [data-aot-again]'));
/* the page behind drawn again while the dialog is open, as its clocks and counts do by themselves: the menu beside it was
   a <dialog open>, and Chrome gave Escape to that one, the last opened (CI, 23 Dec 2026: Escape did nothing) */
await A.evaluate(() => { const m = document.getElementById('adm-menu').parentElement; m.parentElement.innerHTML = m.parentElement.innerHTML; });
await A.keyboard.press('Escape');
check('Escape closes it, and the focus is back on the card', await until(async () => !(await A.$('#ao-train')) && await A.evaluate(() => document.activeElement && document.activeElement.dataset.k) === 'train'));

// the Online charts: a lazy page, fetched the first time the card is pressed
await A.click('.akc-hist');
await A.waitForSelector('#ao-hist[open] .aoh-tiles', { timeout: 20000 });
const hist = () => text(A, '#ao-hist');
check('the Online card opens the charts, the last 24 hours first', /Online over time/.test(await text(A, '#ao-hist-h')) && await A.evaluate(() => document.activeElement && document.activeElement.id) === 'ao-hist-h'
  && await A.$eval('#ao-hist [data-aoh-r="24"]', b => b.getAttribute('aria-pressed')) === 'true' && /The last 24 hours/.test(await hist()) && /Most at once ?6/.test(await hist()), await hist());
check('the line is drawn on a scale, with the hours along the bottom', !!(await A.$('#ao-hist .aoh-svg path.aoh-l')) && (await A.$$('#ao-hist .aoh-y span')).length >= 3 && /\d\d:00/.test(await text(A, '#ao-hist .aoh-x')));
const plot = await A.$('#ao-hist [data-aoh-plot]'), box = await plot.boundingBox();
await A.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2); await sleep(150);
check('a pointer over it reads out the nearest count', await A.$eval('#ao-hist .aoh-tip', e => !e.hidden && /\d online/.test(e.textContent)), await text(A, '#ao-hist .aoh-tip'));
await A.screenshot({ path: OUT + '/overview-online-24h.png' });
await A.click('#ao-hist [data-aoh-r="72"]');
check('72 hours: every count from three days back, the day records and the rolling one together', await until(async () => /The last 72 hours/.test(await hist()) && /Most at once ?6/.test(await hist()) && !/Reading the counts/.test(await hist())), await hist());
await A.click('#ao-hist [data-aoh-r="wk"]');
check('this week: by the hour, the mean and the band from fewest to most', await until(async () => /This week, Mon \d+ \w+ to Sun \d+ \w+/.test(await hist()) && /Fewest to most in the hour/.test(await hist()) && /Busiest hour ?\d\d:00/.test(await hist())), await hist());
await A.click('#ao-hist [data-aoh-r="mo"]');
check('this month: by the day, the most at once and the mean', await until(async () => /, so far/.test(await hist()) && /Most at once ?Mean/.test(await text(A, '#ao-hist .aoh-legend')) && (await A.$$('#ao-hist .aoh-dot.pk')).length >= 1), await hist());
await A.screenshot({ path: OUT + '/overview-online-month.png' });
await A.click('#ao-hist [data-aoh-r="lm"]');
check('last month', await until(async () => await A.$eval('#ao-hist [data-aoh-r="lm"]', b => b.getAttribute('aria-pressed')) === 'true' && /\w+ 20\d\d/.test(await text(A, '#ao-hist .aoh-name'))), await hist());
const dayOf = new Date(NOW - 3 * 864e5).toISOString().slice(0, 10);
await A.fill('#ao-hist [data-aoh-day]', dayOf); await A.$eval('#ao-hist [data-aoh-day]', i => i.dispatchEvent(new Event('change', { bubbles: true })));
check('any date: that day, midnight to midnight on the portal\'s clock', await until(async () => await A.$eval('#ao-hist .aoh-date', e => e.classList.contains('on')) && /\w{3} \d+ \w{3} 20\d\d/.test(await text(A, '#ao-hist .aoh-name')) && /Most at once ?4/.test(await hist()) && /Counts ?288 ?of 288/.test(await hist())), await hist());
const shown = await text(A, '#ao-hist .aoh-name');
await A.click('#ao-hist [data-aoh-step="-1"]');
check('and the day before with ‹', await until(async () => (await text(A, '#ao-hist .aoh-name')) !== shown && /Most at once ?4/.test(await hist())), await text(A, '#ao-hist .aoh-name'));
check('the numbers are there as a table too', /The numbers, by the hour/.test(await hist()) && (await A.$$('#ao-hist .aoh-tbl tbody tr')).length >= 23);
check('and the note says when the counting began and whose clock it is', /Counting began \d+ \w{3} 20\d\d, \d\d:\d\d\. Times are /.test(await hist()), await hist());
await A.keyboard.press('Escape');
check('Escape closes the charts, and the focus is back on the card', await until(async () => !(await A.$('#ao-hist')) && await A.evaluate(() => document.activeElement && document.activeElement.dataset.k) === 'hist'));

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
check('two cards a row on a phone, Players across the middle row', await rowsOf('.akc-g:first-of-type .akc') === '2,2' && await rowsOf('.akc-g3 .akc') === '1,2', `${await rowsOf('.akc-g:first-of-type .akc')} / ${await rowsOf('.akc-g3 .akc')}`);
await A.screenshot({ path: OUT + '/overview-cards-phone.png', fullPage: false });
await A.click('.akc-hist'); await A.waitForSelector('#ao-hist[open] .aoh-tiles'); await sleep(300);
check('the charts fit a phone too', await A.$eval('#ao-hist .aod-body', b => b.scrollWidth - b.clientWidth <= 1) && await A.$eval('#ao-hist', d => d.getBoundingClientRect().right <= innerWidth + 1));
await A.screenshot({ path: OUT + '/overview-online-phone.png', fullPage: false });
await A.keyboard.press('Escape'); await until(async () => !(await A.$('#ao-hist')));
await A.setViewportSize({ width: 1440, height: 1000 });
await A.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
await sleep(300);
await A.screenshot({ path: OUT + '/overview-cards-dark.png', fullPage: false });
await A.click('.akc-train'); await A.waitForSelector('#ao-train[open]'); await sleep(300);
await A.screenshot({ path: OUT + '/overview-train-dialog-dark.png' });
await A.keyboard.press('Escape'); await until(async () => !(await A.$('#ao-train')));
await A.click('.akc-hist'); await A.click('#ao-hist [data-aoh-r="mo"]'); await A.waitForSelector('#ao-hist .aoh-legend'); await sleep(300);
await A.screenshot({ path: OUT + '/overview-online-month-dark.png' });
await finish();
