// Staff (#staff, 6 December 2026), on the emulators: the link beside Refunds at the foot of the menu opens the Edictum
// team as an organisation chart. The Developer & Founder (the admins) at the top, the moderators beside the wiki
// administrators below them, then the ambassadors, then the mentors. A player with two roles is in both tiers; a nation
// of another region is named by its summary; a card opens that nation's page; the page follows the lists as they change.
// On a phone the two tiers side by side stack.
//   npm run test:staff-page
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, sleep, OUT, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const A = await player('founder'), M = await player('moderator'), W = await player('scribe');
const uidA = await open(A); await found(A, 'Founderland');
const uidM = await open(M); await found(M, 'Modland');
const uidW = await open(W); await found(W, 'Scribeland');
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
await setClaims(uidM, { mod: true }); await M.reload(); await ready(M);
const reg = await W.evaluate(() => G.S.nation.reg);
check('the test nations share one region', (await Promise.all([A, M].map(p => p.evaluate(() => G.S.nation.reg)))).every(r => r === reg), reg);

/* the lists only the server writes (functions/admin.js setWiki, setAmb; functions/mentors.js), written past the rules;
   an ambassador and a mentor of another region, known to this one only by their summaries */
const doc = (p, fields, method = 'PATCH') => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${p}`,
  { method, headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, ...(method === 'PATCH' ? { body: JSON.stringify({ fields }) } : {}) }).then(r => r.status);
const I = n => ({ integerValue: String(n) }), T = s => ({ stringValue: s }), now = Date.now();
const far = reg === 'frostmarch' ? 'meridian' : 'frostmarch', FAR = { meridian: 'Meridian', frostmarch: 'Frostmarch' }[far];
const uidE = 'farEnvoy00000000000000000001', uidT = 'farTutor00000000000000000001';
const wrote = await Promise.all([
  doc('wikiAdmins/' + uidW, { t: I(now) }), doc('ambassadors/' + uidW, { t: I(now) }), doc('ambassadors/' + uidE, { t: I(now) }),
  doc('summaries/' + uidE, { reg: T(far), name: T('Envoyland'), pop: I(5), t: I(now) }),
  doc('summaries/' + uidT, { reg: T(far), name: T('Tutorland'), pop: I(5), t: I(now) }),
  doc('mentors/' + uidT, { nm: T('Tutorland'), reg: T(far), lang: { arrayValue: { values: [T('en')] } }, t: I(now) })]);
check('the server’s lists are written', wrote.every(s => s === 200), wrote.join());

/* ── 1. the link beside Refunds ── */
check('the foot of the menu reads Privacy · Terms · Refunds · Staff', await until(async () => (await text(W, '.side-legal')) === 'Privacy · Terms · Refunds · Staff', 10000), await text(W, '.side-legal'));
check('the menu itself has no Staff button: the link at its foot is the way in', !(await W.$('.nav [data-v="staff"]')));
await W.click('.side-legal a[data-v="staff"]');
check('the link opens the Staff page in the game, at #staff', await until(async () => (await W.evaluate(() => G.S.view)) === 'staff' && (await W.evaluate(() => location.hash)) === '#staff' && (await text(W, '.vh h1')) === 'Staff', 10000),
  JSON.stringify(await W.evaluate(() => [G.S.view, location.hash])));

/* ── 2. the chart, top down ── */
const tiers = p => p.$$eval('#stf [data-stf]', l => Object.fromEntries(l.map(s => [s.dataset.stf, [...s.querySelectorAll('.stf-n b')].map(b => b.textContent)])));
const want = { dev: ['Founderland'], mod: ['Modland'], wiki: ['Scribeland'], amb: ['Envoyland', 'Scribeland'], mentor: ['Tutorland'] };
const seen = await until(async () => { const t = await tiers(W); return JSON.stringify(t) === JSON.stringify(want) ? t : null; }, 20000);
check('Developer & Founder, Moderators, Wiki Administrators, Ambassadors, Mentors, each with its people', !!seen, JSON.stringify(await tiers(W)));
check('in that order on the page', (await W.$$eval('#stf [data-stf]', l => l.map(s => s.dataset.stf).join())) === 'dev,mod,wiki,amb,mentor');
check('the headings name the roles', (await W.$$eval('#stf .stf-hd h2', l => l.map(h => h.textContent).join('|'))) === 'Developer & Founder|Moderators|Wiki Administrators|Ambassadors|Mentors');
const card = (p, k, nm) => p.$$eval(`#stf [data-stf="${k}"] .stf-card`, (l, nm) => { const c = l.find(c => c.querySelector('.stf-n b')?.textContent === nm); return c ? c.querySelector('.stf-n .hint')?.textContent || '' : null; }, nm);
check('the wiki administrator who is an ambassador too: in both tiers, each card saying the other, and “you” on their own page',
  (await card(W, 'wiki', 'Scribeland')) === `${await W.evaluate(r => window.EDICTUM_PROBE.stf.regName(r), reg)} · you · also Ambassador` && (await card(W, 'amb', 'Scribeland'))?.endsWith('you · also Wiki Administrator'),
  JSON.stringify([await card(W, 'wiki', 'Scribeland'), await card(W, 'amb', 'Scribeland')]));
check('a nation of another region is named by its summary, with its region', (await card(W, 'amb', 'Envoyland')) === FAR && (await card(W, 'mentor', 'Tutorland')) === FAR,
  JSON.stringify([await card(W, 'amb', 'Envoyland'), await card(W, 'mentor', 'Tutorland')]));

/* ── 3. the shape: the founder above, the two tiers side by side, then the ambassadors and the mentors ── */
const box = (p, k) => p.$eval(`#stf [data-stf="${k}"]`, e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, b: r.bottom }; });
const [bd, bm, bw, ba, bt] = await Promise.all(['dev', 'mod', 'wiki', 'amb', 'mentor'].map(k => box(W, k)));
check('moderators beside wiki administrators, level with each other', Math.abs(bm.y - bw.y) < 1 && bw.x > bm.x + bm.w && Math.abs(bm.b - bw.b) < 1, JSON.stringify([bm, bw]));
check('the founder above them, centred', bd.b < bm.y && Math.abs((bd.x + bd.w / 2) - ((bm.x + bw.x + bw.w) / 2)) < 2, JSON.stringify([bd, bm, bw]));
check('the ambassadors below both, the mentors below them', ba.y > bm.b && ba.y > bw.b && bt.y > ba.b, JSON.stringify([bm, bw, ba, bt]));
check('the founder’s tier names no count, the others do', (await W.$$eval('#stf .stf-k', l => l.map(e => e.textContent).join())) === '1,1,2,1');
await W.$eval('#stf', e => e.scrollIntoView({ block: 'start' })); await sleep(200);
await W.screenshot({ path: OUT + '/staff-page.png', fullPage: true });

/* ── 4. the lists change: the page follows without a reload ── */
check('an ambassador stood down leaves the page at once', await doc('ambassadors/' + uidE, null, 'DELETE') === 200
  && !!(await until(async () => JSON.stringify((await tiers(W)).amb) === '["Scribeland"]', 15000)), JSON.stringify((await tiers(W)).amb));
check('and the count says so', await until(async () => (await W.$$eval('#stf .stf-k', l => l.map(e => e.textContent).join())) === '1,1,1,1', 5000));

/* ── 5. a card opens the nation's page ── */
await W.click('#stf [data-stf="dev"] .stf-card');
check('the founder’s card opens Founderland’s page', await until(async () => (await W.evaluate(() => G.S.view)) === 'visit' && /Founderland/.test(await text(W, '.hero-name')), 15000), await text(W, '.hero-name'));
await W.evaluate(() => { location.hash = '#staff'; });
check('#staff opens the page again', await until(async () => (await W.evaluate(() => G.S.view)) === 'staff', 10000));
await W.click('#stf [data-stf="wiki"] button.stf-card');
check('one’s own card opens one’s own nation', await until(async () => (await W.evaluate(() => G.S.view)) === 'nation', 10000), await W.evaluate(() => G.S.view));

/* ── 6. the founder sees themself at the top, and a page loaded at #staff starts there ── */
await A.goto((await A.evaluate(() => location.origin)) + '/#staff'); await ready(A);
check('a page opened at #staff starts on it', await until(async () => (await A.evaluate(() => G.S.view)) === 'staff' && (await card(A, 'dev', 'Founderland')) === `${await A.evaluate(r => window.EDICTUM_PROBE.stf.regName(r), reg)} · you`, 20000),
  JSON.stringify([await A.evaluate(() => G.S.view), await card(A, 'dev', 'Founderland')]));

/* ── 7. a phone: the tiers stack, top down, and the link is in the page's foot ── */
await W.setViewportSize({ width: 390, height: 844 }); await sleep(300);
await W.evaluate(() => { location.hash = '#staff'; });
await until(async () => (await W.evaluate(() => G.S.view)) === 'staff', 10000); await sleep(300);
const [pm, pw, pa] = await Promise.all(['mod', 'wiki', 'amb'].map(k => box(W, k)));
check('on a phone the wiki administrators stack under the moderators', pw.y > pm.b && Math.abs(pw.x - pm.x) < 1 && pa.y > pw.b, JSON.stringify([pm, pw, pa]));
check('nothing is wider than the screen', (await W.evaluate(() => document.documentElement.scrollWidth)) <= 390, String(await W.evaluate(() => document.documentElement.scrollWidth)));
check('nor does the phone’s page index', !(await W.$('.side-index .nav [data-v="staff"]')) && !!(await W.$('.side-index .nav [data-v="nation"]')));
check('the page foot has the link too', (await W.$$eval('.side-index .side-legal a', l => l.map(a => a.textContent).join('|'))) === 'Privacy|Terms|Refunds|Staff', await text(W, '.side-index .side-legal'));
await W.screenshot({ path: OUT + '/staff-page-phone.png', fullPage: true });
await finish();
