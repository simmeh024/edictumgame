// The admin portal's Online players page, round two (game/parts/js/2026-12-12-admin-online.js, 12 Dec 2026), in a real
// portal with three players online: zebra rows, a click on a row opens Inspect, the header row sticks, a compact view
// that is remembered, a dot for how recently each was seen, columns that sort, a search box, the pills (the admin's
// own, a mentor's, and the Founder and Club marks the server reads from shop/<uid>), and the chart of the last 24 hours
// from the server's counts (functions/online-log.js writes them on the front page's tick, which the emulator does not
// run: here they are written for it). The sorting, the search and the chart's line are in test/admin-online.test.mjs.
//   python3 build.py && firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/admin-online-e2e.mjs"
import path from 'node:path';
import { FS_HOST, PROJECT, BASE, OUT, check, finish, until, player, open, ready, found, text, nationDoc, setClaims, clearEmulators, sleep } from './lib.mjs';

await clearEmulators();
/* AON_SHOTS=<folder> keeps a picture of the page at each step */
const SHOTS = process.env.AON_SHOTS || '';
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
const doc = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/`;
/* past the rules: the Firestore emulator takes "Bearer owner" as an admin credential */
const adminPatch = (p, fields) => fetch(doc + p, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) }).then(r => r.status);

/* two players: a Founder in the Club, and a mentor */
const B = await player('B');
const uidB = await open(B); await found(B, 'Bramblemark');
const C = await player('C');
const uidC = await open(C); await found(C, 'Caldera Ríos');
await until(async () => !!(await nationDoc(uidB)) && !!(await nationDoc(uidC)), 20000);
const now = Date.now();
check('the Founder and Club marks are written', await adminPatch('shop/' + uidB, { owns: { mapValue: { fields: { founder: { integerValue: String(now - 864e5) } } } },
  vip: { mapValue: { fields: { until: { integerValue: String(now + 30 * 864e5) } } } } }) === 200);
check('and the mentor', await adminPatch('mentors/' + uidC, { nm: { stringValue: 'Caldera Ríos' }, reg: { stringValue: (await nationDoc(uidC)).reg }, t: { integerValue: String(now) } }) === 200);
/* the server's counts: every five minutes from 20 hours ago, 1 to 6 online by turns (the tick that writes them is
   functions/home-live.js, which the emulator never runs) */
const OL = Array.from({ length: 20 * 12 }, (_, i) => [now - 20 * 3600000 + i * 300000, 1 + i % 6]);
const ints = a => ({ arrayValue: { values: a.map(v => ({ integerValue: String(v) })) } });
check('a day\'s counts are written', await adminPatch('onlineLog/day', { t: ints(OL.map(x => x[0])), n: ints(OL.map(x => x[1])), at: { integerValue: String(now) } }) === 200);

/* ── the admin ── */
const A = await player('A');
const uidA = await open(A); await found(A, 'Adminland');
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
await A.setViewportSize({ width: 1440, height: 1000 });
await A.evaluate(() => { try { localStorage.removeItem('ed.admOnline.compact'); } catch (e) {} });
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
await A.waitForSelector('.adm-nav [data-v="admin-online"]'); await A.click('.adm-nav [data-v="admin-online"]');
const rows = () => A.$$eval('.adm-otbl tbody tr.aon-r', r => r.map(x => x.querySelector('.aon-nm').textContent)).catch(() => []);
const refresh = async () => { await A.click('[data-act="admin-extra-refresh"]'); await sleep(400); await A.waitForSelector('[data-act="admin-extra-refresh"]:not([disabled])'); };
check('all three are online', await until(async () => { if ((await rows()).length < 3) await refresh(); return (await rows()).length === 3; }, 100000, 3000), (await rows()).join());
check('by name to begin with', (await rows()).join() === 'Adminland,Bramblemark,Caldera Ríos', (await rows()).join());
await shot(A, '1-list');

/* 1 zebra stripes */
const bg = i => A.$eval(`.adm-otbl tbody tr:nth-child(${i}) td:nth-child(3)`, td => getComputedStyle(td).backgroundColor);
await A.mouse.move(5, 5);
const [b1, b2, b3] = [await bg(1), await bg(2), await bg(3)];
check('every other row is shaded', b1 !== b2 && b1 === b3, [b1, b2, b3].join(' | '));
await A.hover('.adm-otbl tbody tr:nth-child(1) td:nth-child(4)');
check('and a row under the pointer more strongly', await until(async () => (await bg(1)) !== b1 && (await bg(1)) !== b2), await bg(1));
check('the row says it can be clicked', await A.$eval('.adm-otbl tbody tr.aon-r', r => getComputedStyle(r).cursor) === 'pointer');

/* 3 the header in view */
check('the header row sticks to the top of its box, which scrolls', await A.$eval('.adm-otbl thead th', th => getComputedStyle(th).position === 'sticky' && getComputedStyle(th.closest('.aon-wrap')).overflowY === 'auto'));
const stuck = await A.evaluate(async () => {
  const tb = document.querySelector('.adm-otbl tbody'), wrap = document.querySelector('.aon-wrap');
  for (let i = 0; i < 60; i++) tb.appendChild(tb.rows[0].cloneNode(true));
  wrap.scrollTop = 900; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const th = wrap.querySelector('thead th').getBoundingClientRect(), w = wrap.getBoundingClientRect();
  return { scrolled: wrap.scrollTop, top: Math.round(th.top - w.top) };
});
check('scrolled down a long list, the header stays at the top of the box', stuck.scrolled > 500 && Math.abs(stuck.top) <= 2, JSON.stringify(stuck));
await refresh();

/* 5 the dot */
check('each is seen under a minute ago: a green dot', await until(async () => (await A.$$eval('.adm-otbl tbody tr.aon-r .aon-dot', d => d.map(x => x.className))).every(c => c === 'aon-dot now')));
check('the dot is explained beside the count', /seen under a minute ago 1–3 minutes/.test(await text(A, '.aon-sum')), await text(A, '.aon-sum'));

/* 14 the pills */
const pills = name => A.evaluate(n => { const r = [...document.querySelectorAll('.adm-otbl tbody tr.aon-r')].find(x => x.querySelector('.aon-nm').textContent === n);
  return r ? [...r.querySelectorAll('.aon-mk > span')].map(s => s.textContent.trim()).join() : null; }, name);
check('the admin wears the team\'s pill', /Edictum/.test(await pills('Adminland') || ''), await pills('Adminland'));
check('the Founder in the Club wears both, from the server', await pills('Bramblemark') === 'Founder,Club', await pills('Bramblemark'));
check('and the mentor the mentor\'s', await until(async () => /Mentor/.test(await pills('Caldera Ríos') || ''), 15000), await pills('Caldera Ríos'));
await shot(A, '2-pills');

/* where they are and what they are doing: B on the Board of Trade's Deals, typing in a dialog; C visiting B */
await B.evaluate(() => { location.hash = '#trade/deals'; });
await C.evaluate(u => { location.hash = '#visit/' + u; }, uidB);
await sleep(1500);
await B.evaluate(() => {
  const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Test dialog');
  d.style.cssText = 'position:fixed;left:10px;bottom:10px;width:200px;height:80px;background:#fff;z-index:99999';
  const t = document.createElement('textarea'); t.id = 'aon-e2e-box'; d.appendChild(t); document.body.appendChild(d);
});
/* a guest's recovery-code dialog can open now and take the focus (its button): put it away, then type in the box */
const bTyping = () => B.evaluate(() => window.__edictum.doing().ty === true);
let bNow = '';
for (let i = 0; i < 4 && !(await bTyping()); i++) {
  await B.evaluate(() => { const r = document.querySelector('[data-ed="recovery-saved"]'); if (r) r.click(); });
  await sleep(300); await B.focus('#aon-e2e-box'); await B.keyboard.type('hello', { delay: 40 });
  bNow = await B.evaluate(() => { const a = document.activeElement; return JSON.stringify({ focus: a && (a.id || a.tagName + ':' + (a.textContent || '').trim().slice(0, 30)), doing: window.__edictum.doing() }); });
}
check('the tab knows its player is typing', await bTyping(), bNow);
await B.evaluate(() => window.dispatchEvent(new Event('edictum:sync')));
const cell = (name, k) => A.evaluate(([n, k]) => { const r = [...document.querySelectorAll('.adm-otbl tbody tr.aon-r')].find(x => x.querySelector('.aon-nm').textContent === n);
  const c = r && r.querySelector('.aon-' + k); return c ? c.textContent.replace(/\s+/g, ' ').trim() : null; }, [name, k]);
check('the page a player is on, and the tab within it', await until(async () => { await refresh(); return /Trade.*› Deals/.test(await cell('Bramblemark', 'where') || ''); }, 45000, 2500), await cell('Bramblemark', 'where'));
check('with the page\'s icon', await A.evaluate(() => [...document.querySelectorAll('.adm-otbl tbody tr.aon-r')].some(r => /Deals/.test(r.textContent) && r.querySelector('.aon-pg-i svg'))));
const reported = async () => JSON.stringify((await fetch(doc + 'saveHealth?pageSize=50', { headers: { authorization: 'Bearer owner' } }).then(r => r.json()).catch(() => ({}))).documents?.filter(d => d.fields?.uid?.stringValue === uidB)
  .map(d => Object.fromEntries(['pg', 'ps', 'ty', 'dl', 'ix'].map(k => [k, d.fields[k] ? Object.values(d.fields[k])[0] : null]))) || []);
check('what they are doing: typing, in a dialog', await until(async () => { const c = await cell('Bramblemark', 'doing') || ''; if (!/Typing/.test(c)) await refresh(); return /Typing/.test(await cell('Bramblemark', 'doing') || '') && /In “Test dialog”/.test(await cell('Bramblemark', 'doing') || ''); }, 30000, 2500),
  `${await cell('Bramblemark', 'doing')}; the tab said ${bNow}; its reports ${await reported()}`);
check('the nation another is visiting, by name', await until(async () => { const w = await cell('Caldera Ríos', 'where') || ''; if (!/Visiting/.test(w)) await refresh(); return /^Visiting Bramblemark$/.test(await cell('Caldera Ríos', 'where') || ''); }, 30000, 2500), await cell('Caldera Ríos', 'where'));
check('and the admin is active', /^Active$/.test(await cell('Adminland', 'doing') || ''), await cell('Adminland', 'doing'));
await A.click('.aon-sort[data-k="doing"]');
check('Doing sorts the busiest first', await until(async () => (await rows())[0] === 'Bramblemark'), (await rows()).join());
await A.click('.aon-sort[data-k="name"]');
await shot(A, '2b-doing');

/* 8 sorting */
await A.click('.aon-sort[data-k="name"]');
check('a second click on Nation sorts the other way', await until(async () => (await rows()).join() === 'Caldera Ríos,Bramblemark,Adminland'), (await rows()).join());
check('the header says so', await A.$eval('th.aon-th-name', th => th.getAttribute('aria-sort')) === 'descending');
check('and keeps the focus on its button', await A.evaluate(() => document.activeElement && document.activeElement.dataset.k === 'name'));
await A.click('.aon-sort[data-k="seen"]');
check('Seen sorts the most recent first', await A.$eval('th.aon-th-seen', th => th.getAttribute('aria-sort')) === 'ascending' && await A.$eval('th.aon-th-name', th => th.getAttribute('aria-sort')) === 'none');
const ages = await A.$$eval('.adm-otbl tbody tr.aon-r .aon-seen', s => s.map(x => x.textContent));
check('and every row has its age', ages.length === 3 && ages.every(a => /just now|\d+ s ago/.test(a)), ages.join());
await A.click('.aon-sort[data-k="name"]');

/* 10 the search */
await A.click('#aon-q'); await A.keyboard.type('caldera rios', { delay: 30 });
check('the search finds a nation without its accent', await until(async () => (await rows()).join() === 'Caldera Ríos'), (await rows()).join());
check('the box keeps the focus and every letter', await A.evaluate(() => document.activeElement && document.activeElement.id === 'aon-q' && document.activeElement.value === 'caldera rios'));
check('the count says how many match', /3 online · 1 match for “caldera rios”/.test(await text(A, '.aon-sum')), await text(A, '.aon-sum'));
await refresh();
check('a refresh keeps the search', (await rows()).join() === 'Caldera Ríos' && await A.$eval('#aon-q', i => i.value) === 'caldera rios');
await A.fill('#aon-q', 'zzz');
check('nothing found says so, with a way back', await until(async () => /No nation online matches “zzz”/.test(await text(A, 'body'))));
await A.click('[data-act="aon-clear"]');
check('clearing the search shows everyone again', await until(async () => (await rows()).length === 3));
await A.fill('#aon-q', 'bram'); await until(async () => (await rows()).length === 1);
await A.focus('#aon-q'); await A.keyboard.press('Escape');
check('Escape clears it too', await until(async () => (await rows()).length === 3 && await A.$eval('#aon-q', i => i.value) === ''));

/* 4 compact */
const rowH = () => A.$eval('.adm-otbl tbody tr.aon-r', r => r.getBoundingClientRect().height);
const tall = await rowH();
await A.click('[data-act="aon-compact"]');
check('the compact view is one short line a player', await until(async () => await A.$eval('.adm-otbl', t => t.classList.contains('aon-compact'))) && (await rowH()) < tall, `${tall} → ${await rowH()}`);
check('its button is pressed', await A.$eval('[data-act="aon-compact"]', b => b.getAttribute('aria-pressed')) === 'true');
await shot(A, '3-compact');

/* 20 the chart: the last 24 hours from the server's counts, drawn at once, not from this page's checks */
check('the day\'s chart draws a line from the server\'s counts', await until(async () => !!(await A.$('.aon-chart svg .aon-l'))), await text(A, '.aon-chart'));
const label = () => A.$eval('.aon-chart svg', s => s.getAttribute('aria-label'));
check('and reads it out', /^Online over the last 24 hours: 3 now, peak 6 at \d{1,2}:\d\d[^,]{0,16}, low 1\.$/.test(await label()), await label());
check('it says when the counting began', /Counting began \d{1,2}:\d\d/.test(await text(A, '.aon-chart')), await text(A, '.aon-chart'));
check('a rule at each six-hour mark, with its time under the line', await A.$$eval('.aon-chart .aon-g', l => l.length) === 4 && await A.$$eval('.aon-ch-x span', s => s.length) >= 4);
/* a pointer over the line reads out the nearest count; off it, nothing */
const plot = await A.$('.aon-plot'), pb = await plot.boundingBox();
const tip = () => A.$eval('.aon-tip', t => t.hidden ? '' : t.textContent).catch(() => '');
/* moved again on each try: the page draws itself afresh every 30 seconds */
let wig = 0;
check('a pointer over the line reads out its time and count', await until(async () => { await A.mouse.move(pb.x + pb.width * 0.5 + (wig++ % 2), pb.y + pb.height / 2); return /^\d{1,2}:\d\d.* · [1-6] online$/.test(await tip()); }), await tip());
check('with a rule where it is', await A.$eval('.aon-cur', c => !c.hidden && getComputedStyle(c).display !== 'none'));
await shot(A, '4-chart');
await A.mouse.move(pb.x + pb.width * 0.1, pb.y + pb.height / 2);
check('before the counting began there is nothing to read out', await until(async () => (await tip()) === ''), await tip());
await A.mouse.move(5, 5);
check('and the read-out goes when the pointer leaves', await until(async () => (await tip()) === ''));

/* compact and the chart survive a reload; the hour's log an older page kept is cleared as the page loads */
await A.evaluate(() => { try { localStorage.setItem('ed.admOnline.log', '[[1,2]]'); } catch (e) {} });
await A.reload(); await ready(A);
check('the hour\'s log an older page kept is cleared', await A.evaluate(() => localStorage.getItem('ed.admOnline.log')) === null);
/* the address still says #admin-online, so the portal may open on it by itself; if not, open it */
const openOnline = async () => { if (await A.$('.adm-otbl')) return true;
  await A.evaluate(() => { const v = document.querySelector('.adm-nav [data-v="admin-online"]'); if (v) v.click(); else { const b = document.querySelector('.side-who .adm-pill'); if (b) b.click(); } });
  return !!(await A.$('.adm-otbl')); };
check('after a reload the view is still compact', await until(async () => await openOnline() && !!(await A.$('.adm-otbl.aon-compact')), 30000, 1000));
check('and the chart still has the day', await until(async () => !!(await A.$('.aon-chart svg .aon-l')), 10000));
await A.click('[data-act="aon-compact"]');
check('compact goes off again', await until(async () => !(await A.$('.adm-otbl.aon-compact'))));

/* 2 a click on a row opens Inspect */
await A.evaluate(() => { const r = [...document.querySelectorAll('.adm-otbl tbody tr.aon-r')].find(x => x.querySelector('.aon-nm').textContent === 'Bramblemark'); r.cells[3].click(); });
const view = () => A.evaluate(() => G.S.view);
check('a click on a row opens that player in Inspect', await until(async () => await view() === 'admin-players' && await A.evaluate(() => !!(G.ADMX ? G.ADMX.player : 1)) && /Bramblemark/.test(await text(A, 'body')), 15000), await view());
await A.click('.adm-nav [data-v="admin-online"]'); await A.waitForSelector('.adm-otbl tbody tr.aon-r');
await A.evaluate(() => { const r = [...document.querySelectorAll('.adm-otbl tbody tr.aon-r')].find(x => x.querySelector('.aon-nm').textContent === 'Bramblemark'); r.querySelector('[data-act="admin-online-msg"]').click(); });
check('the Message button still writes a letter, not Inspect', await until(async () => await view() === 'messages'), await view());

/* the dark theme: the stripes and the dots still show */
await A.evaluate(() => { location.hash = '#admin-online'; });
await A.waitForSelector('.adm-otbl tbody tr.aon-r', { timeout: 15000 }).catch(() => {});
await A.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await A.mouse.move(5, 5); await sleep(300);
const [d1, d2] = [await bg(1), await bg(2)];
check('in the dark theme every other row is shaded too', d1 !== d2, d1 + ' | ' + d2);
await shot(A, '5-dark');
await A.evaluate(() => document.documentElement.removeAttribute('data-theme'));

/* a phone: the table scrolls in its box, the page does not */
await A.goBack().catch(() => {});
await A.setViewportSize({ width: 390, height: 844 });
await A.evaluate(() => { location.hash = '#admin-online'; });
await A.waitForSelector('.adm-otbl tbody tr.aon-r', { timeout: 15000 }).catch(() => {});
check('on a phone the page itself does not scroll sideways', await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await A.evaluate(() => document.documentElement.scrollWidth));
await shot(A, '6-phone');

await finish();
