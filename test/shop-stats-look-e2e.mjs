// The admin Shop statistics page's new look (game/lazy/shopstats.js, a lazy page since 18 Dec 2026), in a real portal:
// grey shapes while the first count runs, empty states in a shop with nothing in it, then a shop with sales: eight cards
// in two rows, each taking you to its section; the bar of sections that stays at the top and marks the section in view;
// where the money comes from in four parts; the Club's subscriptions by state and its members by the month they joined.
// Screenshots: light, dark, a phone, and the first count.
//   python3 build.py && firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/shop-stats-look-e2e.mjs"
import { OUT, FS_HOST, PROJECT, player, open, ready, found, register, until, check, finish, setClaims, text, clearEmulators, sleep } from './lib.mjs';
await clearEmulators();
const A = await player('admin', { vp: { width: 1440, height: 1000 } });
const uidA = await open(A); await found(A, 'Adminland');
await register(A);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);

/* the first count held back a moment, to see the page while it counts */
let hold = true;
await A.route(/\/adminConsole/, async route => { if (hold) await sleep(2500); route.continue(); });
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
await A.waitForSelector('.adm-nav');
await A.click('.adm-nav [data-v="admin-shop"]');
check('while the shop is first counted, grey shapes stand where the figures will be, and a line says so', await until(async () => !!(await A.$('.shl-skel'))
  && /Counting the shop’s records/.test(await text(A, '.adm-main')), 5000));
check('the shapes are hidden from screen readers', await A.$eval('.shl-skel', e => e.getAttribute('aria-hidden')) === 'true');
await A.screenshot({ path: OUT + '/shop-stats-counting.png' });
hold = false;

/* a shop with nothing in it */
const done = () => until(async () => !(await A.$('.shl-skel')) && !(await A.$('.adm-main [role="status"]:not(.err)')) && !!(await A.$('.shl-cards')), 30000);
check('then the cards come', await done());
const empty = await text(A, '.adm-main');
check('an empty shop says what will appear, section by section', ['No sales yet', 'Nothing to split yet', 'No purchases in the last 60 days', 'No members yet', 'No member has paid for a month yet', 'No purchases yet']
  .every(t => empty.includes(t)), empty.slice(0, 1200));
check('with no refund, Given back says None', /Given back.*?0\s*refunded or charged back\s*✓ None/.test(await text(A, '.shl-back')), await text(A, '.shl-back'));

/* a shop with sales: two Founder's Packages (one in pesos), a pack kept and one refunded, a gift, five Club subscriptions */
const seed = (p, f) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${p}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: f }) });
const I = v => ({ integerValue: String(Math.round(v)) }), T = v => ({ stringValue: v }), B = v => ({ booleanValue: v }), D = 864e5, now = Date.now();
const tx = (id, product, ago, o = {}) => seed('shopTx/' + id, { uid: T(o.uid || uidA), payer: T(o.payer || o.uid || uidA), product: T(product), status: T('completed'), ck: B(o.ck !== false),
  paid: I(now - ago * D), cur: T(o.cur || 'EUR'), total: I(o.total || 499), ...(o.sub ? { sub: T(o.sub) } : {}), ...(o.gift ? { gift: B(true) } : {}) });
await Promise.all([
  tx('txn_f1', 'founder', 2, { total: 999 }), tx('txn_f2', 'founder', 20, { total: 20939, cur: 'MXN', uid: 'u-borvia' }),
  tx('txn_p1', 'winterpack', 1, { total: 199 }), tx('txn_p2', 'cbpack', 3, { total: 199 }),
  tx('txn_g1', 'bfpack', 5, { total: 199, gift: true, uid: 'u-friend' }),
  tx('txn_s1a', 'vip', 95, { sub: 'sub_1' }), tx('txn_s1b', 'vip', 65, { sub: 'sub_1', ck: false }), tx('txn_s1c', 'vip', 35, { sub: 'sub_1', ck: false }), tx('txn_s1d', 'vip', 5, { sub: 'sub_1', ck: false }),
  tx('txn_s2a', 'vip', 95, { sub: 'sub_2', uid: 'u-two' }), tx('txn_s2b', 'vip', 65, { sub: 'sub_2', uid: 'u-two', ck: false }),
  tx('txn_s3a', 'vip', 40, { sub: 'sub_3', uid: 'u-three' }), tx('txn_s3b', 'vip', 10, { sub: 'sub_3', uid: 'u-three', ck: false }),
  tx('txn_s4a', 'vipyear', 50, { sub: 'sub_4', uid: 'u-four', total: 4999 }),
  tx('txn_s5a', 'vip', 33, { sub: 'sub_5', uid: 'u-five' }),
  seed('shopSubs/sub_1', { uid: T(uidA), status: T('active'), firstTxn: T('txn_s1a') }),
  seed('shopSubs/sub_2', { uid: T('u-two'), status: T('canceled'), firstTxn: T('txn_s2a') }),
  seed('shopSubs/sub_3', { uid: T('u-three'), status: T('active'), firstTxn: T('txn_s3a'), cancelAt: I(now + 20 * D) }),
  seed('shopSubs/sub_4', { uid: T('u-four'), status: T('active'), firstTxn: T('txn_s4a') }),
  seed('shopSubs/sub_5', { uid: T('u-five'), status: T('past_due'), firstTxn: T('txn_s5a') }),
  seed('shopAdj/adj_p2', { txn: T('txn_p2'), action: T('refund'), type: T('full'), status: T('approved') }),
  /* the euro's rates as the ECB gave them, just now, so nothing asks the bank: €1 = MX$20 */
  seed('shopMeta/ecb', { date: T('2026-12-11'), at: I(now), rates: { mapValue: { fields: { MXN: { doubleValue: 20 } } } } })
]);
await A.click('[data-act="sh-refresh"]');
check('Count again counts the sales', await until(async () => /14\s*purchases kept, of 15 paid/.test(await text(A, '.shl-cards')), 30000), await text(A, '.shl-cards'));

/* 22: the cards */
const cards = await A.$$eval('.shl-cards .akc', els => els.map(e => ({ tag: e.tagName, to: e.dataset.to, href: e.getAttribute('href'), tone: [...e.classList].find(c => /^shl-(money|club|back|buy|conv)$/.test(c)) })));
check('eight cards in two rows, Money and Sales, each a link to its section', cards.length === 8 && cards.every(c => c.tag === 'A' && c.href === '#adsh-' + c.to)
  && /Money.*Sales/.test(await text(A, '.shl-cards')), JSON.stringify(cards));
check('they lead to Takings, Day by day, the Club, Takings; Products, Buyers (or Latest), the Club, Shop to payment',
  /^takings,days,club,takings,products,(timing|latest),club,funnel$/.test(cards.map(c => c.to).join()), cards.map(c => c.to).join());
check('each card’s section is on the page', await A.$$eval('.shl-cards .akc', els => els.every(e => !!document.getElementById('adsh-' + e.dataset.to))));
check('money shows in euro over peso (at list price: €118.86, MX$2,377.20)', /€118\.86\s*MX\$2,377\.20/.test(await text(A, '.shl-cards .akc:first-of-type')), await text(A, '.shl-cards .akc:first-of-type'));
check('Given back is marked while a refund stands', await A.$eval('.shl-back', e => e.classList.contains('hot')) && /1\s*refunded or charged back/.test(await text(A, '.shl-back')));
check('Club members counts the live ones and names the cancelling one', /Club members.*?4\s*Chancery Club members now\s*1 cancelling/.test(await text(A, '.shl-cards a.shl-club:not(.shl-cash)')),
  await text(A, '.shl-cards a.shl-club:not(.shl-cash)'));
await A.screenshot({ path: OUT + '/shop-stats-top.png' });

/* 23: the bar of sections */
const navTo = () => A.$eval('.shl-nav', n => (n.querySelector('[aria-current="true"]') || {}).dataset?.to || '');
const links = await A.$$eval('.shl-nav a', a => a.map(x => x.dataset.to));
check('the bar lists the page’s sections in order', /^takings,mix,days,products,club,(perks,)?(timing,)?funnel,fgift,fdays,given,latest$/.test(links.join()), links.join());
check('every link has its section on the page', await A.$$eval('.shl-nav a', a => a.every(x => !!document.getElementById('adsh-' + x.dataset.to))));
await A.click('.shl-cards a.shl-club:not(.shl-cash)');
check('a card takes you to its section, under the bar, and the bar marks it', await until(async () => await navTo() === 'club' && await A.evaluate(() => {
  const s = document.getElementById('adsh-club').getBoundingClientRect(), n = document.querySelector('.shl-nav').getBoundingClientRect();
  return s.top >= n.bottom - 2 && s.top < n.bottom + 60 && n.top <= 1; }), 6000), JSON.stringify(await A.evaluate(() => [document.getElementById('adsh-club').getBoundingClientRect().top, document.querySelector('.shl-nav').getBoundingClientRect().bottom])));
check('and puts the keyboard on its heading, leaving the address alone', await A.evaluate(() => document.activeElement && document.activeElement.closest('#adsh-club') && document.activeElement.tagName === 'H2' && location.hash !== '#adsh-club'));
await A.click('.shl-nav a[data-to="latest"]');
check('the bar stays at the top and follows the page down', await until(async () => await navTo() === 'latest' && await A.evaluate(() => Math.abs(document.querySelector('.shl-nav').getBoundingClientRect().top) <= 1), 6000), await navTo());
await A.evaluate(() => window.scrollTo(0, 0)); await sleep(300);
check('scrolled back to the top, it marks Takings again', await until(async () => await navTo() === 'takings', 4000), await navTo());
await A.focus('.shl-cards a[data-to="days"]'); await A.keyboard.press('Enter');
check('a card opens with the keyboard too', await until(async () => await navTo() === 'days', 4000), await navTo());

/* 25: where the money comes from */
const mix = await text(A, '#adsh-mix');
check('the money in four parts, with their shares and figures', /Founder’s Package.*€19\.98.*17%\s*2 purchases/.test(mix) && /The Chancery Club.*€94\.90.*80%\s*10 purchases/.test(mix)
  && /Packs.*€1\.99.*2%\s*1 purchase/.test(mix) && /Gifts.*€1\.99.*2%\s*1 purchase/.test(mix), mix);
const segs = await A.$$eval('#adsh-mix .shl-seg', s => s.map(x => ({ tip: x.dataset.tip, txt: x.textContent, tab: x.tabIndex, bg: getComputedStyle(x).backgroundColor })));
check('one block per part with a share, its name and figure in its tip, each reachable by keyboard', segs.length === 4 && segs.every(s => s.tab === 0 && /: €/.test(s.tip)) && segs[1].txt === '80%' && new Set(segs.map(s => s.bg)).size === 4, JSON.stringify(segs));
await A.locator('#adsh-mix').screenshot({ path: OUT + '/shop-stats-mix.png' });

/* 28: the Club's health, and members by the month they joined */
const club = await text(A, '#adsh-club');
check('every subscription in one split: active, cancelling, overdue, ended', /Active.*2\s*40%/.test(club) && /Cancelling.*1\s*20%/.test(club) && /Payment overdue.*1\s*20%/.test(club) && /Ended.*1\s*20%/.test(club), club.slice(0, 700));
const coh = await A.$$eval('#adsh-club .shl-coh tbody tr', rows => rows.map(r => [...r.cells].map(c => c.textContent.trim())));
check('members by the month they joined: each row starts at 100%, later months only once begun', coh.length >= 2 && coh.every(r => r[2] === '100%')
  && coh.some(r => r.slice(3).some(c => /%$/.test(c) && c !== '100%')), JSON.stringify(coh));
check('each month’s cell says what it counts', /Joined in .*: \d+ of \d+ still paid in month \d/.test(await A.$eval('#adsh-club .shl-cell:not(.na)', c => c.dataset.tip)));
await A.locator('#adsh-club').screenshot({ path: OUT + '/shop-stats-club.png' });
await A.screenshot({ path: OUT + '/shop-stats-full.png', fullPage: true });

/* a phone, and the dark theme */
await A.setViewportSize({ width: 390, height: 844 }); await sleep(400);
check('a phone: nothing scrolls sideways but the bar of sections', await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await A.evaluate(() => {
  const W = window.innerWidth;
  return document.documentElement.scrollWidth + '/' + document.body.scrollWidth + ' ' + [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > W + 1 && /fixed|absolute/.test(getComputedStyle(e).position)).slice(0, 12).map(e => e.tagName + '#' + e.id + '.' + [...e.classList].join('.') + ' ' + getComputedStyle(e).position + '/' + getComputedStyle(e).overflowX + ' ' + Math.round(e.getBoundingClientRect().left) + '-' + Math.round(e.getBoundingClientRect().right) + ' ' + (e.textContent || '').slice(0, 60)).join('; '); }));
await A.evaluate(() => window.scrollTo(0, 0)); await sleep(200);
await A.screenshot({ path: OUT + '/shop-stats-phone.png' });
await A.click('.shl-nav a[data-to="club"]');
check('on a phone too the section comes under the bar, and the bar keeps its mark in sight', await until(async () => await navTo() === 'club' && await A.evaluate(() => {
  const a = document.querySelector('.shl-nav a[aria-current="true"]').getBoundingClientRect(), n = document.querySelector('.shl-nav').getBoundingClientRect(), s = document.getElementById('adsh-club').getBoundingClientRect();
  return a.left >= n.left - 1 && a.right <= n.right + 1 && n.top <= 1 && s.top >= n.bottom - 2 && s.top < n.bottom + 60; }), 6000), JSON.stringify(await A.evaluate(() => [window.scrollY, document.getElementById('adsh-club').getBoundingClientRect().top, document.querySelector('.shl-nav').getBoundingClientRect().bottom, document.querySelector('.shl-nav').offsetHeight, document.getElementById('adm-main').style.getPropertyValue('--shl-nav-h'), getComputedStyle(document.getElementById('adsh-club')).scrollMarginTop, document.documentElement.scrollHeight, window.innerHeight, (document.querySelector('.shl-nav a[aria-current]') || {}).textContent])));
await sleep(1000);
await A.screenshot({ path: OUT + '/shop-stats-phone-club.png' });
await A.setViewportSize({ width: 1440, height: 1000 });
await A.evaluate(() => { document.documentElement.dataset.theme = 'dark'; window.scrollTo(0, 0); }); await sleep(300);
await A.screenshot({ path: OUT + '/shop-stats-dark.png' });
await A.click('.shl-nav a[data-to="mix"]'); await sleep(900);
await A.screenshot({ path: OUT + '/shop-stats-dark-mix.png' });
await finish();
