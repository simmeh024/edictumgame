// The Community Board redesign (14 Dec 2026, docs/community-board.md › The 2026-12-14 redesign): an index of boards in
// categories (General, the Chancery, Regions with the player's own on top, Staff for the roles it names), a page for
// every board with one-line rows (Tweakers), 30 to a page, sub-boards, sort and period, quick links, the last post on
// each board's row, and the new boards' gates (Suggestions and Off-topic open; the World Assembly Council, Admins &
// Moderators and Ambassadors & Mentors closed).
import { player, open, found, register, until, check, finish, setClaims, text, clearEmulators, sleep, nav, FS_HOST, PROJECT, OUT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('player'), C = await player('reader'), P = await player('phone', { vp: { width: 375, height: 812 } });
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Playerland');
const uidC = await open(C); await found(C, 'Readerland');
const uidP = await open(P); await found(P, 'Phoneland');
await register(A); await register(B); await register(C); await register(P);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
async function ready(p) { await until(() => p.evaluate(() => !!(window.G && G.S && G.S.nation)), 20000); }
const doc = (path, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) })
  .then(r => { if (!r.ok) return r.text().then(t => { throw new Error(t); }); });
const unpace = uid => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/cbPace/${uid}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
const S = v => ({ stringValue: String(v) }), I = v => ({ integerValue: String(Math.round(v)) });
const home = await B.evaluate(() => G.S.nation.reg);
const call = (p, data) => p.evaluate(d => window.claude.use('civic').then(api => api.request(d)).then(r => ({ ok: true, r }), e => ({ ok: false, code: e && (e.details && e.details.code || e.code), msg: e && e.message })), data);

// ── the index ──
await nav(B, 'community');
await B.waitForSelector('.cbx-idx');
const cats = await B.$$eval('.cbx-cat', l => l.map(s => s.getAttribute('aria-label')));
check('the index has General, the Chancery and Regions, in that order', JSON.stringify(cats) === JSON.stringify(['General', 'The Chancery', 'Regions']), JSON.stringify(cats));
check('a player sees no Staff category', !cats.includes('Staff'));
const gen = await B.$$eval('.cbx-cat[aria-label="General"] .cbx-r .cbx-bn', l => l.map(a => a.textContent.trim()));
check('General holds General discussion, Help, Suggestions, Off-topic, the World Assembly Council and the Colloquium',
  JSON.stringify(gen) === JSON.stringify(['General discussion', 'Help', 'Suggestions', 'Off-topic', 'World Assembly Council', 'Colloquium Conditorum']), JSON.stringify(gen));
check('the Council is shown locked to a nation without a seat', /Only Delegates, Envoys and the Council Chair/.test(await text(B, '.cbx-cat[aria-label="General"]')) && !(await B.$('.cbx-cat[aria-label="General"] a.cbx-bn[data-reg="council"]')));
const regRows = await B.$$eval('.cbx-cat[aria-label="Regions"] .cbx-r', l => l.map(r => ({ mine: r.classList.contains('mine'), name: r.querySelector('.cbx-bn').textContent.trim(), col: r.querySelector('.cbx-bi').style.getPropertyValue('--bc') })));
check('the player’s own region is the first of the regions', regRows[0] && regRows[0].mine && /Your region/.test(await text(B, '.cbx-r.mine')), JSON.stringify(regRows.slice(0, 2)));
check('a region’s icon wears the region’s own colour', /^#[0-9a-f]{6}$/i.test(regRows[0] && regRows[0].col || ''), regRows[0] && regRows[0].col);
check('the own region lists its sub-boards', /Sub-boards: Trade · Diplomacy · War · Help/.test(await text(B, '.cbx-r.mine')));
check('the quick links are there', /New since your last visit.*Unanswered.*Active today.*Your topics.*Following/.test(await text(B, '.cbx-ql')));
check('Who is about and the board in numbers close the index', /topics · .* posts · .* posted today/.test(await text(B, '.cbx-who')));

// another nation has the boards open before it is posted (a first visit counts nothing as new)
await nav(C, 'community'); await C.waitForSelector('.cbx-idx');
// ── a topic on Suggestions, from the form ──
await B.click('.cbx-bar [data-act="cb-new"]');
await B.waitForSelector('#cb-nf');
const opts = await B.$$eval('#cb-f-reg option', l => l.map(o => o.value));
check('the form offers General discussion, Help, Suggestions and Off-topic before the regions', opts[0] === 'general' && opts[1] === 'help' && opts[2] === 'suggestions' && opts[3] === 'offtopic', opts.slice(0, 5).join());
check('and not the closed boards', !opts.includes('council') && !opts.includes('staff') && !opts.includes('ambmentors'));
await B.selectOption('#cb-f-reg', 'suggestions');
await B.fill('#cb-f-ti', 'Let Delegates pin topics');
await B.fill('#cb-f-x', 'A Delegate could pin the region’s most useful topics.');
await B.click('#cb-nf button[type="submit"]');
check('the topic is posted on Suggestions and opens', await until(async () => /Let Delegates pin topics/.test(await text(B, '.cb-post .cb-ti')) && /Community Board › Suggestions/.test(await text(B, '.cbx-trail'))), await text(B, '.main'));
await B.click('.cbx-trail [data-act="cb-back"]');
check('back goes to the Suggestions board’s own page', await until(async () => B.evaluate(() => location.hash === '#community/suggestions')) && /Suggestions/.test(await text(B, '.cbx-bh-t')));
check('which lists the topic as a one-line row', await until(async () => /Let Delegates pin topics/.test(await text(B, '.cbx-rows'))));
const row = await B.$eval('.cbx-row', r => ({ st: r.querySelector('.cbx-c-st').textContent, lr: r.querySelector('.cbx-c-lr time').textContent, rc: r.querySelector('.cbx-c-rc b').textContent }));
check('the row: started by, the time of the last reply, the replies', /Playerland/.test(row.st) && /^\d\d:\d\d$/.test(row.lr) && row.rc === '0', JSON.stringify(row));
await B.click('.cbx-trail [data-act="cbx-idx"]');
await B.waitForSelector('.cbx-idx');
check('the index’s Suggestions row shows its last post', await until(async () => /Let Delegates pin topics[\s\S]*by Playerland/.test(await text(B, '.cbx-r:has(a[data-reg="suggestions"])'))), await text(B, '.cbx-r:has(a[data-reg="suggestions"])'));
const lp = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/cb/suggestions`, { headers: { authorization: 'Bearer owner' } }).then(r => r.json());
check('the board’s summary carries the last post (lp)', !!(lp.fields && lp.fields.lp && /Let Delegates/.test(JSON.stringify(lp.fields.lp))));
check('this device keeps the summaries for the next visit', await until(async () => B.evaluate(() => /suggestions/.test(localStorage.getItem('edictum.cbMeta') || ''))));

// the other nation sees new posts on Suggestions
check('another nation’s index marks Suggestions as having new posts', await until(async () => C.$eval('.cbx-r:has(a[data-reg="suggestions"]) .cbx-bi', i => i.classList.contains('un'))));
await C.click('a.cbx-bn[data-reg="suggestions"]');
check('its row is bold: not read yet', await until(async () => C.$eval('.cbx-row', r => r.classList.contains('unread')).catch(() => false)));

// ── a lived-in board: 35 topics at home, some of them trade ──
const now = Date.now(), H = 36e5;
for (let i = 0; i < 35; i++) {
  const tid = ('R' + String(i).padStart(3, '0') + 'z'.repeat(16)).slice(0, 20), t = now - (i + 1) * H, rc = i === 4 ? 40 : i % 3;
  await doc(`cb/${home}/posts/${tid}`, { a: S(uidC), nm: S('Readerland'), rg: S(home), ti: S('Topic number ' + (i + 1)), x: S('Words.'), tg: S(i % 5 === 0 ? 'trade' : 'general'), t: I(t), la: I(t + 60e3), rc: I(rc), ...(rc ? { lr: S('Phoneland') } : {}) });
}
await doc(`cb/${home}`, { n: I(35), r: I(80), la: I(now - H) });
await B.click('.cbx-r.mine a.cbx-bn');
await B.waitForSelector('.cbx-tb');
check('a board’s page shows 30 topics', await until(async () => (await B.$$('.cbx-rows .cbx-row')).length === 30), String((await B.$$('.cbx-rows .cbx-row')).length));
check('and says which page of how many', /Page 1 of 2/.test(await text(B, '.cbx-pg')));
check('a topic with 25 replies or more is hot', await until(async () => B.$eval('.cbx-row:has([data-t^="R004"]) .cbx-i', i => i.classList.contains('hot')).catch(() => false)));
await B.click('.cbx-pg [data-v="1"]');
/* the last five, and the region's Assembly debate if the vote opened one (on the first page, being newer) */
check('Next shows the rest', await until(async () => { const n = (await B.$$('.cbx-rows .cbx-row')).length; return n >= 5 && n <= 6 && /Topic number 35\b/.test(await text(B, '.cbx-rows')) && /Page 2 of 2/.test(await text(B, '.cbx-pg')); }),
  `${(await B.$$('.cbx-rows .cbx-row')).length} rows; ${await text(B, '.cbx-pg')}`);
await B.click('.cbx-pg [data-v="-1"]');
check('Previous goes back to the first 30', await until(async () => (await B.$$('.cbx-rows .cbx-row')).length === 30 && /Topic number 1\b/.test(await text(B, '.cbx-rows'))));
await B.click('.cbx-subs [data-tg="trade"]');
check('the Trade sub-board lists only trade topics', await until(async () => { const r = await B.$$eval('.cbx-rows .cbx-row .cb-tag', l => l.map(x => x.textContent)); return r.length === 7 && r.every(x => x === 'Trade'); }), await text(B, '.cbx-rows'));
check('the trail names the sub-board', /› Trade/.test(await text(B, '.cbx-trail')));
await B.click('.cbx-subs [data-tg=""]');
await B.selectOption('#cbx-so', 'rc');
check('Most replies sorts the busiest topic first', await until(async () => /Topic number 5\b/.test(await B.$eval('.cbx-rows .cbx-row .cb-row-t', e => e.textContent).catch(() => ''))));
check('and the period cannot be chosen with it', await B.$eval('#cbx-per', s => s.disabled));
await B.selectOption('#cbx-so', 'la');
await B.selectOption('#cbx-per', '1');
check('The last day keeps only the topics active in the last 24 hours', await until(async () => { const t = await text(B, '.cbx-rows'); return /Topic number 1\b/.test(t) && /Topic number 23\b/.test(t) && !/Topic number 26\b/.test(t) && !/Topic number 35\b/.test(t); }), String((await B.$$('.cbx-rows .cbx-row')).length));
await B.selectOption('#cbx-per', '0');
check('the first page is kept on this device', await until(async () => B.evaluate(h => (localStorage.getItem('edictum.cbPages') || '').includes(h + '||la|0|1'), home)));

// quick links
await B.click('.cbx-trail [data-act="cbx-idx"]');
await B.click('.cbx-ql [data-v="un"]');
check('Unanswered lists the topics nobody has replied to, from every board', await until(async () => /Let Delegates pin topics/.test(await text(B, '.cbx-qls')) && /in Suggestions/.test(await text(B, '.cbx-qls'))), await text(B, '.cbx-qls'));
check('and none with replies', !/Topic number 5\b/.test(await text(B, '.cbx-qls')));
await B.click('.cbx-qls [data-act="cbx-ql"][data-v=""]');
await B.waitForSelector('.cbx-idx');

// a topic's row is fetched before the click
await B.click('.cbx-r.mine a.cbx-bn'); await B.waitForSelector('.cbx-rows .cbx-row');
await B.mouse.move(2, 2); await sleep(150);
await B.hover('.cbx-rows .cbx-row a[data-act="cb-topic"]');
check('resting on a row fetches its topic', await until(async () => B.evaluate(() => { const C = window.EDICTUM_PROBE.cbx(); return !!(C.pre && C.pre.size); })));

// ── the closed boards ──
check('a player cannot read the Admins & Moderators board', !(await call(B, { op: 'cbTopic', reg: 'staff', ti: 'Let me in', x: 'Hello?' })).ok);
const rd = await B.evaluate(() => G.S.db.collection('cb/staff/posts').limit(1).get().then(() => 'read', e => String(e && e.code || e)));
check('firestore.rules refuse a player the staff board’s topics', rd !== 'read', rd);
await unpace(uidA);
const st = await call(A, { op: 'cbTopic', reg: 'staff', ti: 'Shift notes', x: 'Three reports from the north.' });
check('an admin posts on Admins & Moderators', st.ok, JSON.stringify(st));
await nav(A, 'community'); await A.waitForSelector('.cbx-idx');
check('an admin sees the Staff category with both boards', await until(async () => /Admins & Moderators[\s\S]*Ambassadors & Mentors/.test(await text(A, '.cbx-cat[aria-label="Staff"]'))));
check('the staff board’s row shows no last post on its public summary', !(await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/cb/staff`, { headers: { authorization: 'Bearer owner' } }).then(r => r.json())).fields?.lp);
check('but its members see it', await until(async () => /Shift notes/.test(await text(A, '.cbx-r:has(a[data-reg="staff"])'))));
await B.evaluate(() => { location.hash = '#community/staff'; });
await sleep(500);
check('a player sent to the staff board’s address sees the index', !/Shift notes/.test(await text(B, '.main')));

// the Council: its seats and Envoys (councilSeats/{uid}) and staff
await unpace(uidB); await unpace(uidC);
const no = await call(C, { op: 'cbTopic', reg: 'council', ti: 'May I speak?', x: 'A word from a nation with no seat.' });
check('a nation with no seat cannot post on the Council’s board', !no.ok && no.code === 'cb_closed', JSON.stringify(no));
await doc(`councilSeats/${uidB}`, { reg: S(home), t: I(now), env: I(1) });
const yes = await call(B, { op: 'cbTopic', reg: 'council', ti: 'Matter 31: fishing grounds', x: 'The Envoy of the region speaks.' });
check('an Envoy posts on the Council’s board', yes.ok, JSON.stringify(yes));
const cr = await C.evaluate(() => G.S.db.collection('cb/council/posts').limit(1).get().then(() => 'read', e => String(e && e.code || e)));
check('firestore.rules refuse a nation with no seat the Council’s topics', cr !== 'read', cr);
const br = await B.evaluate(() => G.S.db.collection('cb/council/posts').limit(1).get().then(q => q.size, e => String(e && e.code || e)));
check('and let its Envoy read them', br === 1, String(br));

// ── a phone: the icon, the title and the replies ──
await nav(P, 'community'); await P.waitForSelector('.cbx-idx');
await P.click('.cbx-r.mine a.cbx-bn'); await P.waitForSelector('.cbx-rows .cbx-row');
const ph = await P.$eval('.cbx-rows .cbx-row', r => ({ st: getComputedStyle(r.querySelector('.cbx-c-st')).display, rc: getComputedStyle(r.querySelector('.cbx-c-rc')).display, w: document.documentElement.scrollWidth }));
check('on a phone a row keeps its icon, title and replies, and the page does not scroll sideways', ph.st === 'none' && ph.rc !== 'none' && ph.w <= 380, JSON.stringify(ph));
await P.screenshot({ path: OUT + '/board-redesign-phone.png' });
await B.click('.cbx-trail [data-act="cbx-idx"]').catch(() => {}); await B.waitForSelector('.cbx-idx');
await B.screenshot({ path: OUT + '/board-redesign-index.png', fullPage: true });
await A.click('.cbx-r:has(a[data-reg="staff"]) a.cbx-bn'); await A.waitForSelector('.cbx-tb');
await A.screenshot({ path: OUT + '/board-redesign-board.png' });
await finish();
