// The Community Board's topic pages (14 Dec 2026, docs/community-board.md › Topic pages): pages of twenty replies with
// numbered posts and links to them, the page a topic opens on, the author column (a title by posts, a Club member's own
// title, since when, TS), the author's card (visit, letter, ignore), the ignore list and bookmarks (cbMe, kept across a
// reload), topic tools, several quotes with the words chosen, a reply shown at once while it is sent, edits that say
// why and how often, a moderator's note, the first post kept as a summary, New here and the Ambassadors & Mentors list,
// templates, and the editor's extras (strike, spoiler, headings, link words, emoji).
import { player, open, found, register, until, check, finish, setClaims, text, clearEmulators, sleep, clickPast, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('player'), C = await player('reader'), D = await player('newcomer');
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Playerland');
const uidC = await open(C); await found(C, 'Readerland');
const uidD = await open(D); await found(D, 'Newland');
await register(A); await register(B); await register(C); await register(D);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
async function ready(p) { await until(() => p.evaluate(() => !!(window.G && G.S && G.S.nation)), 20000); }
const URL0 = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/`, OWN = { authorization: 'Bearer owner' };
const doc = (path, fields) => fetch(URL0 + path, { method: 'PATCH', headers: { 'content-type': 'application/json', ...OWN }, body: JSON.stringify({ fields }) })
  .then(r => { if (!r.ok) return r.text().then(t => { throw new Error(t); }); });
const read = path => fetch(URL0 + path, { headers: OWN }).then(r => r.ok ? r.json() : null);
const unpace = uid => fetch(URL0 + 'cbPace/' + uid, { method: 'DELETE', headers: OWN });
const S = v => ({ stringValue: String(v) }), I = v => ({ integerValue: String(Math.round(v)) }), Bo = v => ({ booleanValue: v });
const call = (p, data) => p.evaluate(d => window.claude.use('civic').then(api => api.request(d)).then(r => ({ ok: true, r }), e => ({ ok: false, code: e && (e.details && e.details.code || e.code), msg: e && e.message })), data);
const home = await B.evaluate(() => G.S.nation.reg);
const go = (p, hash) => p.evaluate(h => { location.hash = h; }, hash);

/* a long topic, written straight into the emulator: C's, 45 replies (C writes every third), C a seasoned poster; B a
   Chancery Club member */
const now = Date.now(), M = 60e3, tid = 'TOPICPAGES' + 'x'.repeat(10);
await doc(`cb/${home}/posts/${tid}`, { a: S(uidC), nm: S('Readerland'), rg: S(home), ti: S('Iron for timber, a long deal'), x: S('Who sells timber for iron?'), tg: S('trade'), t: I(now - 300 * M), la: I(now - 5 * M), rc: I(45) });
const rid = k => 'R' + String(k).padStart(3, '0') + 'y'.repeat(16);
for (let k = 0; k < 45; k++) {
  const [a, nm] = k % 3 === 2 ? [uidC, 'Readerland'] : k % 3 === 1 ? [uidA, 'Adminland'] : [uidB, 'Playerland'];
  await doc(`cb/${home}/posts/${tid}/posts/${rid(k)}`, { a: S(a), nm: S(nm), rg: S(home), x: S(`Reply ${k + 2}: the price of iron is ${40 + k} today.`), t: I(now - (290 - k * 6) * M) });
}
await doc(`cb/${home}`, { n: I(1), r: I(45), dd: S(new Date().toISOString().slice(0, 10)), dn: I(1) });
await doc(`cbUser/${uidC}`, { n: I(60), t: I(now - 5 * M), f: I(Date.UTC(2026, 9, 15)), nm: S('Readerland'), rg: S(home) });
await doc(`shop/${uidB}`, { vip: { mapValue: { fields: { until: I(now + 30 * 864e5) } } } });

// ── a board's row links to the topic's pages, and a page link opens that page ──
await go(B, '#community/' + home); await B.waitForSelector('.cbx-rows');
check('the row links to the topic’s three pages', await until(async () => /1 2 3/.test(await text(B, '.cbx-row .cbt-rpg'))), await text(B, '.cbx-rows'));
await B.click('.cbx-row .cbt-rpg a[data-pg="3"]');
check('a page link opens that page: replies #42 to #46', await until(async () => /Page 3 of 3/.test(await text(B, '.cbt-pg')) && /^#42 /.test(await text(B, '.cb-reps .cb-when')) && (await B.$$('.cb-reps .cb-post')).length === 5));
check('a later page does not repeat the topic’s first post', !(await B.$('.cb-post .cb-ti')));
check('the topic starter’s replies carry TS', await B.$$eval('.cb-reps .cb-post', l => l.filter(p => p.querySelector('.cbt-ts')).every(p => /Readerland/.test(p.querySelector('.cb-au-n').textContent)) && l.some(p => p.querySelector('.cbt-ts'))));
check('the author column: a title earned by posts, with its marks, and since when', await until(async () => B.$$eval('.cb-reps .cb-au', l => l.some(a => /Readerland/.test(a.textContent) && /Orator ◆◆/.test(a.textContent) && /Since Oct 2026/.test(a.textContent)))));
await B.click('.cbt-pg [data-act="cbt-pg"][data-v="1"]');
check('page 1 has the topic as #1 and replies from #2', await until(async () => /^#1 /.test(await text(B, '.cb-post .cb-when')) && /Iron for timber/.test(await text(B, '.cb-post .cb-ti')) && /^#2 /.test(await text(B, '.cb-reps .cb-when'))));
check('a post’s number is the link to it', await B.$eval('.cb-reps .cbt-no', a => a.getAttribute('href')) === `#community/${home}/${tid}/2`);

// ── a post's own address opens its page, and the post ──
await go(B, `#community/${home}/${tid}/25`);
check('#…/25 opens page 2 at post #25', await until(async () => /Page 2 of 3/.test(await text(B, '.cbt-pg')) && B.evaluate(id => !!document.getElementById('cb-' + id), rid(23))));

// ── the card, and the ignore list ──
await B.click(`#cb-${rid(23)} [data-act="cbt-card"]`);
check('the name opens a card: visit, a letter, ignore', await until(async () => /Visit the nation[\s\S]*Send a letter[\s\S]*Ignore their posts/.test(await text(B, '.cbt-card'))));
await B.click('.cbt-card [data-act="cbt-ign"]');
check('their posts fold away, saying why', await until(async () => /A post by Readerland is hidden because you ignore them/.test(await text(B, '.cb-reps .cbt-ign'))));
const ig = await until(async () => { const d = await read('cbMe/' + uidB); return !!(d && d.fields && d.fields.ig && JSON.stringify(d.fields.ig).includes(uidC)); });
check('the ignore list is kept for the account (cbMe)', ig);
await B.click('.cb-reps .cbt-ign [data-act="cbt-show"]');
check('Show it shows one of them', await until(async () => (await B.$$('.cb-reps .cbt-ign')).length >= 1 && B.$$eval('.cb-reps .cb-post:not(.cbt-ign)', l => l.some(p => /Readerland/.test(p.textContent)))));
await B.click('.cb-reps .cb-post:not(.cbt-ign) .cb-au-n[data-act="cbt-card"]:is(:has-text("Readerland"))').catch(async () => {
  await B.evaluate(() => [...document.querySelectorAll('.cb-reps .cb-post:not(.cbt-ign) [data-act="cbt-card"]')].find(b => /Readerland/.test(b.textContent)).click()); });
await B.click('.cbt-card [data-act="cbt-ign"]');
check('Stop ignoring brings them all back', await until(async () => !(await B.$('.cb-reps .cbt-ign'))));

// ── topic tools: bookmark, kept across a reload ──
await B.click('.cbt-tl summary'); await B.click('.cbt-tl [data-act="cbt-bm"]');
check('Bookmark is pressed', await until(async () => /✓ Bookmarked/.test(await text(B, '.cbt-tl'))));
/* the button turns at once; the list is written a moment later, so the reload waits until the server has it
   (a reload within those milliseconds failed this on CI once, 14 Dec) */
check('the bookmark is kept for the account (cbMe)', await until(async () => { const d = await read('cbMe/' + uidB); return !!(d && d.fields && d.fields.bm && JSON.stringify(d.fields.bm).includes(tid)); }));
/* the reload opens the topic again (its address); from there, the trail's Community Board link to the index */
await B.reload(); await ready(B);
await B.waitForSelector('.cb-post .cb-x', { timeout: 30000 });
await B.click('.cbx-trail [data-act="cbx-idx"]'); await B.waitForSelector('.cbx-idx');
await B.click('.cbx-ql [data-act="cbx-ql"][data-v="bm"]');
check('the Bookmarks quick link lists it after a reload', await until(async () => /Iron for timber, a long deal/.test(await text(B, '.cbx-qls'))));

// ── several quotes, one with the words chosen; the reply shows at once ──
await go(B, `#community/${home}/${tid}/46`);
await until(async () => /Page 3 of 3/.test(await text(B, '.cbt-pg')));
await B.evaluate(id => { const x = document.querySelector('#cb-' + id + ' .cb-x'), r = document.createRange(), t = x.firstChild.firstChild || x.firstChild; r.setStart(t, 0); r.setEnd(t, 9); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }, rid(43));
await B.click(`#cb-${rid(43)} [data-act="cb-quote"]`);
await B.click(`#cb-${rid(44)} [data-act="cb-quote"]`);
check('two quotes wait above the reply box, the first with the words chosen', await until(async () => (await B.$$('.cb-rq')).length === 2 && /Reply 45/.test(await text(B, '.cb-rq')) && !/today/.test(await text(B, '.cb-rq'))), await text(B, '.cb-rf'));
await unpace(uidB);
await B.fill('#cb-r-x', 'Done: ~~forty~~ fifty.\n## The terms\n||a secret price|| and [the help pages](https://edictumgame.com/#help)');
await B.click('#cb-rf button[type="submit"]');
check('the reply shows at once, greyed, while it is sent', await B.waitForSelector('.cbt-pends .cbt-pend', { timeout: 4000 }).then(() => true, () => false));
check('then the server’s copy takes its place', await until(async () => !(await B.$('.cbt-pend')) && /#47 /.test(await text(B, '.cb-reps')) && (await B.$$('.cb-reps .cb-post:last-child .cb-qt')).length === 2), await text(B, '.cb-reps'));
const last = '.cb-reps .cb-post:last-child';
check('the first quote has the words chosen, and says where from', /Reply 45/.test(await text(B, last + ' .cb-qt')) && /wrote in #45/.test(await text(B, last + ' .cb-qt')));
check('strike, heading, spoiler and link words', await B.$eval(last + ' .cb-x', x => !!x.querySelector('s') && /The terms/.test((x.querySelector('.cbt-h2') || {}).textContent || '') && !!x.querySelector('.cbt-sp') && [...x.querySelectorAll('a.cb-link')].some(a => a.textContent === 'the help pages' && a.getAttribute('href') === '#help')));

// ── an edit that says why, and how often ──
await unpace(uidB);
await B.click(last + ' [data-act="cb-edit"]'); await B.fill('#cb-e-x', 'Done: fifty, delivered weekly.'); await B.fill('#cb-e-why', 'the terms changed');
await clickPast(B, '#cb-ef button[type="submit"]');
check('the edit line says who and why', await until(async () => /Last edited by Playerland, .*: the terms changed/.test(await text(B, last + ' .cbt-ed'))), await text(B, last));
await B.click(last + ' [data-act="cb-edit"]'); await B.fill('#cb-e-x', 'Done: fifty, delivered every week.');
await clickPast(B, '#cb-ef button[type="submit"]');
check('and how many times', await until(async () => /2 times in total/.test(await text(B, last + ' .cbt-ed')) && !/the terms changed/.test(await text(B, last + ' .cbt-ed'))));

// ── a Club member's own title; others may not ──
await go(B, '#customise/board'); await B.waitForSelector('#cz-sec-w', { state: 'visible', timeout: 15000 });
check('Customise offers a Club member a board title of their own', await until(async () => !!(await B.$('#cbs-ct'))), await text(B, '#cz-sec-w'));
await B.fill('#cbs-ct', 'Merchant Prince'); await B.click('[data-act="cbt-ct"]');
check('it is saved on their board profile', await until(async () => { const d = await read('cbUser/' + uidB); return !!(d && d.fields && d.fields.ct && d.fields.ct.stringValue === 'Merchant Prince'); }));
const noct = await call(C, { op: 'cbSig', sg: '', ct: 'Grand Vizier' });
check('a nation outside the Club may not', !noct.ok && noct.code === 'cb_club', JSON.stringify(noct));
await go(B, `#community/${home}/${tid}/47`); await B.waitForSelector(last);

// ── a moderator's note ──
await go(A, `#community/${home}/${tid}/47`);
await A.waitForSelector(last + ' [data-act="cbt-note"]');
await A.click(last + ' [data-act="cbt-note"]'); await A.fill('#cbt-mo-x', 'Keep prices in the trade desk too.'); await A.click('[data-act="cbt-note-yes"]');
check('the note shows under the post, for everyone', await until(async () => /Moderator note\s*Keep prices in the trade desk too/.test(await text(B, last + ' .cbt-mo'))));
check('a player has no note button', !(await B.$('[data-act="cbt-note"]')));

// ── the topic starter keeps the first post as the summary ──
await go(C, `#community/${home}/${tid}/1`);
await C.waitForSelector('.cb-post .cb-ti');
await C.evaluate(() => document.querySelector('.cb-post [data-act="cb-edit"]').click());
await C.waitForSelector('#cb-e-sm'); await C.check('#cb-e-sm'); await C.fill('#cb-e-x', 'Summary: Kessel sells timber at fifty iron a week.');
await clickPast(C, '#cb-ef button[type="submit"]');
check('the first post is marked as the summary', await until(async () => /Summary, updated/.test(await text(C, '.cb-post .cb-th'))));
await C.click('.cbt-pg [data-act="cbt-pg"][data-v="3"]');
check('later pages point to it', await until(async () => /The first post is the topic’s summary/.test(await text(C, '.cbt-sum'))));
check('readers see a Club member’s own title in place of the earned one', await until(async () => C.$$eval('.cb-reps .cb-au', l => l.some(a => /Playerland/.test(a.textContent) && /Merchant Prince/.test(a.textContent)))), await text(C, '.cb-reps .cb-post:last-child .cb-au'));

// ── templates, and the editor's buttons ──
await go(B, '#community/' + home); await B.waitForSelector('.cbx-bar [data-act="cb-new"], .cbx-tools [data-act="cb-new"]');
await B.evaluate(() => document.querySelector('[data-act="cb-new"]').click()); await B.waitForSelector('#cb-nf');
await B.selectOption('#cb-f-tg', 'trade');
check('a trade topic starts from its outline', /^Offering: \nWanting: \nUntil: /.test(await B.inputValue('#cb-f-x')));
await B.selectOption('#cb-f-tg', 'help');
check('another kind swaps an untouched outline', /^What I want to do: /.test(await B.inputValue('#cb-f-x')));
await B.fill('#cb-f-x', 'My own words.'); await B.selectOption('#cb-f-tg', 'diplomacy');
check('but never words of the player’s own', (await B.inputValue('#cb-f-x')) === 'My own words.');
await B.fill('#cb-f-x', ''); await B.click('#cb-nf .cb-tl[data-v="s"]');
check('Strike writes ~~ around the words', (await B.inputValue('#cb-f-x')) === '~~struck words~~');
await B.click('#cb-nf .cbt-em summary'); await B.click('#cb-nf .cbt-em [data-v="e👍"]');
check('an emoji goes in where the cursor is', (await B.inputValue('#cb-f-x')).includes('👍'));
await B.click('[data-act="cb-new-no"]');

// ── New here: a new nation's first topic, and the Ambassadors & Mentors list after 12 hours ──
const nt = await call(D, { op: 'cbTopic', reg: home, ti: 'Hello, how do I trade?', x: 'Just founded Newland. Where do I start?', tg: 'general' });
check('a new nation posts its first topic', nt.ok && !!nt.r.id, JSON.stringify(nt));
const ntid = nt.r && nt.r.id;
await go(D, `#community/${home}/${ntid}`);
check('it says New here', await until(async () => /New here/.test(await text(D, '.cb-post .cb-th'))));
const nd = await read('cbNew/' + ntid);
check('and waits on the New here list', !!(nd && nd.fields && nd.fields.reg.stringValue === home));
await doc('cbNew/' + ntid, { reg: S(home), ti: S('Hello, how do I trade?'), nm: S('Newland'), t: I(now - 13 * 36e5) });
await go(A, '#community/ambmentors');
check('unanswered after 12 hours, the Ambassadors & Mentors board lists it', await until(async () => /New here, and no answer for 12 hours[\s\S]*Hello, how do I trade\?[\s\S]*Newland/.test(await text(A, '.cbt-nhs')), 15000), await text(A, '.main'));
await unpace(uidB);
const ans = await call(B, { op: 'cbReply', reg: home, topic: ntid, x: 'Welcome! Open the Trade desk.' });
check('a first answer from someone else takes it off the list', ans.ok && await until(async () => !(await read('cbNew/' + ntid))));
await go(B, '#community/' + home);
/* the game tags a topic that asks for help as Help (its kind follows the New here label) */
check('the board’s row says New here too', await until(async () => /New here [^A-Za-z]*(Help )?Hello, how do I trade\?/.test(await text(B, '.cbx-rows'))), await text(B, '.cbx-rows'));

await finish();
