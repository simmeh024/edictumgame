// Development news: an admin writes a post with formatting and an image, players see a count in the menu, read
// it and comment; moderators and admins remove comments, admins close comments and handle a report. Round three: an
// important post (a notification and a pinned notice in the bell), game links and balance tables, the team's answers
// and comment upvotes, polls of several answers with results by region and told when they close, the reading and
// voting tallies, folded older posts with a contents for long ones, and the portal's reach, clicks and sent columns.
import { OUT, player, open, ready, found, register, until, check, finish, setClaims, text, restGet, restListAdmin, clearEmulators, sleep, errors, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('player'), C = await player('guest'), M = await player('moderator');
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Playerland');
const uidC = await open(C); await found(C, 'Guestland');
const uidM = await open(M); await found(M, 'Modland');
await register(A); await register(B); await register(M);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
await setClaims(uidM, { mod: true }); await M.reload(); await ready(M);
const badge = p => p.evaluate(() => document.querySelector('.nav [data-v="devnews"] .badge')?.textContent || '');
const go = (p, v) => p.evaluate(v => document.querySelector(`.nav [data-v="${v}"]`).click(), v);

// the menu: a group Other, above Options, holding the page
const groups = await B.$$eval('.side .nav-grp', g => g.map(x => x.dataset.g));
check('Development news sits in Other, the group just above Options', groups.indexOf('other') >= 0 && groups.indexOf('other') === groups.indexOf('opts') - 1
  && await text(B, '.side .nav-grp[data-g="other"] .nav-gl') === 'Other' && /Development news/.test(await text(B, '.side .nav-grp[data-g="other"] .nav-g')));
await go(B, 'devnews');
check('with nothing published the page says so', await until(async () => /No news yet/.test(await text(B, '.main'))));
await go(B, 'nation');

// the sanitiser keeps formatting and drops everything that could run or track
const seen = errors.length;
const clean = await A.evaluate(() => G.NEWS.nwClean('<div onclick="x()"><h1 style="color:red">Title</h1><p>ok <b>bold</b> <i>it</i> <span>plain</span></p></div><script>alert(1)</script><img src="https://evil.example/t.gif"><img data-img="abc"><img data-img="AbCdEfGhIjKlMnOpQrSt" src="x" onerror="alert(1)" alt="A map"><a href="javascript:alert(1)">bad</a> <a href="https://edictumgame.com" onmouseover="x">good</a><iframe src="https://x"></iframe><style>*{}</style><ul><li>one</li></ul>'));
/* Chrome checks each on…= attribute the sanitiser's DOMParser reads against the page's Content-Security-Policy and
   reports it, though that document never runs one: those reports, from this step only, are expected */
await sleep(300);
for (let i = errors.length; i-- > seen;) if (/^admin console: .*inline event handler/.test(errors[i])) errors.splice(i, 1);
check('the sanitiser keeps headings, emphasis, lists, uploaded images and web links only',
  clean === '<h2>Title</h2><p>ok <strong>bold</strong> <em>it</em> plain</p><img data-img="AbCdEfGhIjKlMnOpQrSt" alt="A map">bad <a href="https://edictumgame.com" target="_blank" rel="noopener noreferrer">good</a><ul><li>one</li></ul>', clean);
const clean2 = await A.evaluate(() => G.NEWS.nwClean('<table data-bt style="x"><thead><tr><th>Change</th><th>Before</th><th>After</th></tr></thead><tbody><tr><td>Farm <b>output</b></td><td>1,200</td><td>1,500</td></tr><tr><td>Cost</td><td>−5%</td><td>-8%</td></tr><tr><td>Same</td><td>3</td><td>3</td></tr><tr><td>…</td><td>…</td><td>…</td></tr></tbody></table><p>Go: <a data-go="trade" href="#trade" class="x">Open Trade</a> <a data-go="Bad Page">no</a></p>'));
check('a balance table keeps its cells, marks each row up, down or the same, and drops the empty rows',
  clean2.startsWith('<table data-bt=""><thead><tr><th>Change</th><th>Before</th><th>After</th></tr></thead><tbody><tr class="bt-up"><td>Farm <strong>output</strong></td><td>1,200</td><td>1,500</td></tr><tr class="bt-dn">') && /<tr class="bt-eq"><td>Same<\/td>/.test(clean2) && (clean2.match(/<tr/g) || []).length === 4, clean2);
check('a game link becomes a button to that page, and nothing else on it survives', /<p>Go: <a class="nw-go" data-go="trade" href="#trade">Open Trade<\/a> no<\/p>$/.test(clean2), clean2);

// the admin writes a post in the portal
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
await A.click('.adm-nav [data-v="admin-news"]');
check('the portal lists Development news first under Publishing', /^Development news/.test(await text(A, '.adm-nav-group[aria-label="Publishing"] .adm-nav-links')));
await A.waitForSelector('[data-act="nwe-new"]'); await A.click('[data-act="nwe-new"]');
await A.waitForSelector('#nwe-body');
check('a post is signed Pascal, Founder & Developer, by default', await A.$eval('.nwe-opt input[value="staff"]', i => i.checked) && /Pascal \(Founder & Developer\)/.test(await text(A, '.nwe-opt')));
check('or by the admin’s own nation', /Adminland/.test(await text(A, '.nwe-as')));
await A.fill('#nwe-ti', 'The first development news');
await A.click('#nwe-body'); await A.keyboard.type('Hello players. ');
await A.click('.nwe-b[data-nwc="bold"]'); await A.keyboard.type('Bold news'); await A.click('.nwe-b[data-nwc="bold"]');
await A.keyboard.press('Enter'); await A.click('.nwe-b[data-nwc="h2"]'); await A.keyboard.type('Next up');
await A.keyboard.press('Enter'); await A.click('.nwe-b[data-nwc="insertUnorderedList"]'); await A.keyboard.type('Trade routes'); await A.keyboard.press('Enter'); await A.keyboard.type('Elections');
await A.keyboard.press('Enter'); await A.keyboard.press('Enter');   // out of the list: the images go where the caret is
const png = (w, h, noise) => A.evaluate(([w, h, noise]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#0F6E67'; g.fillRect(0, 0, w, h);
  if (noise) { const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i++) d.data[i] = Math.random() * 255 | 0; g.putImageData(d, 0, 0); }
  g.fillStyle = '#fff'; g.font = '90px serif'; g.fillText('Edictum', 60, 160); return c.toDataURL('image/png').split(',')[1]; }, [w, h, noise]);
await A.setInputFiles('#nwe-file', [{ name: 'map.png', mimeType: 'image/png', buffer: Buffer.from(await png(900, 500, false), 'base64') },
  { name: 'huge.png', mimeType: 'image/png', buffer: Buffer.from(await png(3200, 2400, true), 'base64') }]);
check('two images upload into the text', await until(async () => (await A.$$('#nwe-body img[data-img][src^="blob:"]')).length === 2 && !await A.evaluate(() => G.NEWS.NWE.up), 30000));
await A.click('[data-act="nwe-prev"]');
check('the preview shows the post as players will see it', /The first development news/.test(await text(A, '.nwe-prev')) && /Bold news/.test(await text(A, '.nwe-prev')));
await A.screenshot({ path: OUT + '/devnews-editor.png', fullPage: true });
await A.click('[data-act="nwe-pub"]');
check('publishing says players will see it', await until(async () => /is published/.test(await text(A, '.nwe-msg'))));
const pid = await A.evaluate(() => G.NEWS.NWE.id);
const doc = await restGet('devnews/' + pid), f = doc.body.fields || {};
check('anyone reads the published post, with its formatting and nothing else', doc.status === 200 && /<strong>Bold news<\/strong>/.test(f.h?.stringValue) && /<h2>Next up<\/h2>/.test(f.h.stringValue)
  && /<ul><li>Trade routes<\/li><li>Elections<\/li><\/ul>(<p>)?<img data-img="\w{20}" alt="">/.test(f.h.stringValue) && !/src=|class=/.test(f.h.stringValue) && f.nm?.stringValue === 'Pascal' && f.rl?.stringValue === 'Founder & Developer', f.h?.stringValue);
const imgs = (f.im?.arrayValue?.values || []).map(v => v.stringValue), big = imgs.length === 2 ? await restGet('devnewsImg/' + imgs[1]) : null;
check('a large image is made smaller before it uploads', big?.status === 200 && Number(big.body.fields.w.integerValue) <= 1600 && big.body.fields.d.stringValue.length <= 960000, big && big.body.fields?.w?.integerValue);

// players see the count, then the post
check('a player’s menu counts the new post', await until(async () => await badge(B) === '1', 15000));
check('the guest’s too', await until(async () => await badge(C) === '1', 15000));
await go(B, 'devnews');
check('opening the page clears the count', await until(async () => await badge(B) === ''));
check('the post shows its title, byline and staff mark', await until(async () => /The first development news/.test(await text(B, '.nw-post .nw-ti')) && /Pascal/.test(await text(B, '.nw-by')) && /Founder & Developer/.test(await text(B, '.nw-by')) && /Edictum staff/.test(await text(B, '.nw-by'))));
check('its images load from the database', await until(async () => (await B.$$('.nw-post .nw-body img[src^="blob:"]')).length === 2, 15000));
check('a post newer than the last visit is marked New', /New/.test(await text(B, '.nw-date')));
check('players see no staff controls', !await B.$('.nw-ctl') && !await B.$('[data-act="nw-c-rm"]'));

// reads: a post on a player's screen for a few seconds counts once for them, in devnewsStat/<post>.n
const reads = async id => Number((await restGet('devnewsStat/' + id)).body?.fields?.n?.integerValue || 0);
const readers = async id => (await restListAdmin('devnews/' + id + '/rd')).map(d => d.id);
check('a post on a player’s screen for a few seconds counts as a read', await until(async () => (await readers(pid)).includes(uidB) && await reads(pid) >= 1, 15000), await reads(pid));
check('the reader’s mark is theirs alone to know of', (await restGet('devnews/' + pid + '/rd/' + uidB)).status !== 200);

// comments
await B.waitForSelector('#nw-ct-' + pid);
await B.fill('#nw-ct-' + pid, 'Looking forward to the elections!\nAnd the trade routes.');
await B.click(`#nw-cf-${pid} button[type="submit"]`);
check('a registered player comments as their nation', await until(async () => /Playerland/.test(await text(B, '.nw-cl')) && /Looking forward to the elections!/.test(await text(B, '.nw-cl')), 15000));
check('the comment keeps its line break', await B.$eval('.nw-c .post-x', el => el.textContent.includes('\n')));
await go(C, 'devnews');
check('a guest reads the comments and may write one', await until(async () => /Playerland/.test(await text(C, '.nw-cl')) && !!(await C.$('#nw-ct-' + pid)) && !/Registered Nation/.test(await text(C, '.nw-cm'))));
await B.reload(); await ready(B);
check('the count stays cleared after a reload (the nation remembers)', await until(async () => !!await B.$('.nav [data-v="devnews"]')) && (await sleep(2500), await badge(B) === ''));

// staff on the page
await A.click('.adm-return'); await go(A, 'devnews');
check('admins see the post’s staff controls', await until(async () => /Edit/.test(await text(A, '.nw-ctl')) && /Close comments/.test(await text(A, '.nw-ctl')) && /Delete post/.test(await text(A, '.nw-ctl'))));
check('and Remove, Hide nation and Ban on a player’s comment', await until(async () => !!await A.$('[data-act="nw-c-rm"]') && !!await A.$('[data-act="nw-c-hide"]') && !!await A.$('[data-act="nw-c-ban"]')));
await A.click('[data-act="nw-c-hide"]');
check('Hide nation asks first, and hides nobody yet', await until(async () => /Hide (Playerland|Guestland|Modland) from the other players\?/.test(await text(A, '.nw-c .adm-ask'))) && (await sleep(600), (await restGet('mod/' + uidB)).status === 404 && (await restGet('mod/' + uidC)).status === 404));
await A.click('.nw-c [data-act="nw-ask-no"]');
check('Cancel closes the question', await until(async () => !await A.$('.nw-c .adm-ask')));
await A.fill('#nw-ct-' + pid, 'Thank you all for playing.');
await A.click(`#nw-cf-${pid} button[type="submit"]`);
check('an admin’s comment on their own post carries the developer mark', await until(async () => /Developer/.test(await text(B, '.nw-c.staff')), 15000));
await go(M, 'devnews');
check('a moderator sees Remove on comments, and no post controls or bans', await until(async () => !!await M.$('[data-act="nw-c-rm"]')) && !await M.$('.nw-ctl') && !await M.$('[data-act="nw-c-ban"]'));
const bobsComment = await M.$eval('.nw-c:not(.staff) [data-act="nw-c-rm"]', b => b.dataset.id);
await M.click(`[data-act="nw-c-rm"][data-id="${bobsComment}"]`); await M.click(`[data-act="nw-c-rm-yes"][data-id="${bobsComment}"]`);
check('a moderator removes a comment, for everyone', await until(async () => !/Looking forward/.test(await text(B, '.nw-cl')), 15000));
const audit = await restListAdmin('adminAudit');
check('the audit log keeps what the removed comment said', audit.some(d => d.fields?.action?.stringValue === 'news_comment_remove' && /Looking forward/.test(d.fields?.x?.stringValue || '')));

// a report goes to the admin's queue, which removes the comment
await sleep(21000); // one post every 20 seconds
await B.fill('#nw-ct-' + pid, 'Buy cheap gold at spam.example');
await B.click(`#nw-cf-${pid} button[type="submit"]`);
await until(async () => /spam\.example/.test(await text(A, '.nw-cl')), 15000);
const spam = await A.$$eval('.nw-c', li => li.find(x => /spam\.example/.test(x.textContent))?.id.slice(4));
await C.waitForSelector(`[data-act="nw-c-rep"][data-id="${spam}"]`); await C.click(`[data-act="nw-c-rep"][data-id="${spam}"]`);
await C.waitForSelector('dialog.ed-dlg[open] input[value="spam"]'); await C.check('dialog.ed-dlg[open] input[value="spam"]');
await C.click('dialog.ed-dlg[open] [data-ed="report-yes"]');
await until(async () => /with the moderators/.test(await text(C, 'body')), 8000);
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-reports"]');
check('the report arrives in the queue as a news comment', await until(async () => /News comment/.test(await text(A, '.adm-reps')) && /Playerland/.test(await text(A, '.adm-reps')), 15000));
await A.click('[data-act="adm-delpost"]');
check('Remove the post asks first, and the comment stays until the answer', await until(async () => /Remove this news comment by/.test(await text(A, '.adm-rep .adm-ask'))) && (await sleep(600), /spam\.example/.test(await text(B, '.nw-cl'))));
await A.click('[data-act="adm-delpost-yes"]');
check('removing it from the queue deletes the comment', await until(async () => !/spam\.example/.test(await text(B, '.nw-cl')), 15000));

// closing comments, and a post signed by a nation
await A.click('.adm-return'); await go(A, 'devnews');
await A.waitForSelector(`[data-act="nw-lock"][data-id="${pid}"]`);
// a post outside the loaded page (as one older than the first ten is), opened on its own from the archive: the staff
// buttons find it there too
await A.click('[data-act="nw-arc"]');
await A.waitForSelector(`.nw-arc [data-id="${pid}"]`);
await A.evaluate(id => { const NW = G.NEWS.NW; NW.posts = NW.posts.filter(p => p.id !== id); if (NW.pinned && NW.pinned.id === id) NW.pinned = null; NW.one = null; }, pid);
await A.click(`.nw-arc [data-id="${pid}"]`);
check('the post opens on its own, outside the loaded list', await until(async () => (await A.$$('.nw-post')).length === 1 && !!await A.$(`[data-act="nw-lock"][data-id="${pid}"]`)) && await A.evaluate(id => !G.NEWS.NW.posts.some(p => p.id === id) && G.NEWS.NW.one?.id === id, pid));
await A.click(`[data-act="nw-lock"][data-id="${pid}"]`);
check('Close comments works on it', await until(async () => (await restGet('devnews/' + pid)).body?.fields?.lk?.booleanValue === true));
await A.click(`[data-act="nw-edit"][data-id="${pid}"]`);
check('and Edit opens it in the editor', await until(async () => /The first development news/.test(await A.$eval('#nwe-ti', i => i.value).catch(() => ''))));
await A.evaluate(() => { const NW = G.NEWS.NW; NW.posts = null; NW.one = null; NW.focus = ''; NW.arcOpen = false; });  // read the list again
await A.click('.adm-return'); await go(A, 'devnews');
await B.reload(); await ready(B); await go(B, 'devnews');
check('closed comments refuse new ones', await until(async () => /Comments are closed on this post/.test(await text(B, '.nw-cm'))) && !await B.$('#nw-ct-' + pid));
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-news"]'); await A.waitForSelector('[data-act="nwe-new"]'); await A.click('[data-act="nwe-new"]');
await A.fill('#nwe-ti', 'A word from Adminland'); await A.check('.nwe-opt input[value="nation"]');
await A.click('#nwe-body'); await A.keyboard.type('Greetings from a fellow nation.');
await A.click('[data-act="nwe-draft"]');
check('a draft is saved for admins only', await until(async () => /draft is saved/.test(await text(A, '.nwe-msg'))) && (await restGet('devnews/' + await A.evaluate(() => G.NEWS.NWE.id))).status !== 200);
await go(C, 'nation'); await sleep(2000);
check('a draft adds nothing to the count', await badge(C) === '');
/* a player away from the game who asked for notifications (the emulators write them to pushOutbox) */
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/pushSubs/offline-player`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { s: { arrayValue: { values: [{ mapValue: { fields: { e: { stringValue: 'https://push.example/x' }, k: { mapValue: { fields: { p256dh: { stringValue: 'k' }, auth: { stringValue: 'a' } } } }, at: { integerValue: '1' } } } }] } } } }) });
await A.check('#nwe-ip');
await A.click('[data-act="nwe-pub"]');
check('publishing it counts one new post for a player who read the first', await until(async () => await badge(C) === '1', 15000));
check('an important post pops up as important', await until(async () => /Important development news: “A word from Adminland”/.test(await text(C, '#toast')), 15000));
check('and waits pinned in the bell until it is read', await until(() => C.evaluate(() => G.NEWS.bell().pin.some(x => x.k === 'nwip' && /A word from Adminland/.test(x.txt)))));
check('publishing it sends its notification once, to the devices that asked and are not in the game', await until(async () => /A notification went to 1 player \(1 device\)/.test(await text(A, '.nwe-msg')), 15000)
  && (await restListAdmin('pushOutbox')).some(d => d.fields?.to?.stringValue === 'offline-player' && /A word from Adminland/.test(d.fields?.payload?.mapValue?.fields?.title?.stringValue || '')), await text(A, '.nwe-msg'));
await C.click('[data-act="notif"]'); await C.waitForSelector('.notif-pop [data-nw]'); await C.click('.notif-pop [data-nw]');
check('the bell’s notice opens that post on its own', await until(async () => /A word from Adminland/.test(await text(C, '.nw-ti')) && (await C.$$('.nw-post')).length === 1 && /All development news/.test(await text(C, '.main'))));
check('once read, the notice leaves the bell', await until(() => C.evaluate(() => !G.NEWS.bell().pin.some(x => x.k === 'nwip'))));
await go(B, 'nation'); await go(B, 'devnews');
check('the nation’s post shows its flag and name', await until(async () => /Adminland/.test(await text(B, '.nw-post:first-child .nw-by')) && !!await B.$('.nw-post:first-child .nw-by .nw-fl svg')));
check('and its Important mark', /Important/.test(await text(B, '.nw-post:first-child .nw-date')));

// a pinned feature post with patch notes and a poll; the guest, on another page, gets a pop-up
await go(C, 'nation');
await A.click('[data-act="nwe-back"]'); await A.waitForSelector('[data-act="nwe-new"]'); await A.click('[data-act="nwe-new"]');
await A.fill('#nwe-ti', 'Patch 1.1: the poll'); await A.selectOption('#nwe-tg', 'feature'); await A.check('#nwe-pn');
await A.click('#nwe-body'); await A.keyboard.type('What changed. ');
await A.click('.nwe-b[data-nwc="patch"]');
await A.click('.nwe-b[data-nwc="btable"]');
check('Table puts a balance table in the text', (await A.$$('#nwe-body table[data-bt] tbody tr')).length === 3);
await A.evaluate(() => { const r = document.querySelector('#nwe-body table[data-bt]').tBodies[0].rows; [['Farm output', '100', '120'], ['Fort cost', '50', '40']].forEach((v, i) => v.forEach((x, j) => { r[i].cells[j].textContent = x; }));
  const g = document.createRange(); g.selectNodeContents(r[0].cells[0]); const s = getSelection(); s.removeAllRanges(); s.addRange(g); });
await A.click('.nwe-b[data-nwc="btable"]');
check('with the caret in it, Table adds a row', (await A.$$('#nwe-body table[data-bt] tbody tr')).length === 4);
await A.evaluate(() => { const ed = document.getElementById('nwe-body'), p = document.createElement('p'); p.textContent = 'Try it: '; ed.appendChild(p); const g = document.createRange(); g.selectNodeContents(p); g.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(g); });
await A.click('.nwe-b[data-nwc="golink"]');
await A.waitForSelector('#nwe-gp:visible'); await A.selectOption('#nwe-gp', 'trade'); await A.fill('#nwe-gl', 'Open the Trade page'); await A.click('[data-act="nwe-go-ok"]');
check('Game link puts a button to a page in the text', await until(async () => /Open the Trade page/.test(await text(A, '#nwe-body a[data-go="trade"]'))));
await A.click('.nwe-poll summary'); await A.fill('#nwe-pq', 'Which region next?'); await A.fill('#nwe-po', 'Terra\nThe North\nThe Isles');
await A.click('[data-act="nwe-pub"]');
check('the pinned post with a poll publishes', await until(async () => /is published/.test(await text(A, '.nwe-msg'))));
const pid2 = await A.evaluate(() => G.NEWS.NWE.id), d2 = (await restGet('devnews/' + pid2)).body.fields || {};
// a bad address left in the link field: the post list still loads after it (the two once shared one error)
await A.click('#nwe-body'); await A.keyboard.press('End'); await A.click('.nwe-b[data-nwc="link"]');
await A.waitForSelector('#nwe-url:visible'); await A.fill('#nwe-url', 'not a link'); await A.click('[data-act="nwe-link-ok"]');
check('a bad link address is refused, and says why', await until(async () => /A link needs an address/.test(await text(A, '#nwe-lerr'))));
await A.click('[data-act="nwe-back"]'); if (await A.$('[data-act="nwe-leave-yes"]')) await A.click('[data-act="nwe-leave-yes"]');
check('the post list loads after it, without the link message', await until(async () => /Patch 1\.1: the poll/.test(await text(A, '.nwe-tbl'))) && !/A link needs an address/.test(await text(A, '.adm')));
check('the post keeps its kind, pin, poll and patch notes', d2.tg?.stringValue === 'feature' && d2.pn?.booleanValue === true && d2.pl?.mapValue?.fields?.o?.arrayValue?.values?.length === 3 && /<ul data-pn="add">/.test(d2.h?.stringValue || ''), d2.h?.stringValue);
check('and its balance table, rows marked and the empty ones dropped, and its game link', /<table data-bt=""><thead><tr><th>Change<\/th><th>Before<\/th><th>After<\/th><\/tr><\/thead><tbody><tr class="bt-up"><td>Farm output<\/td><td>100<\/td><td>120<\/td><\/tr><tr class="bt-dn"><td>Fort cost<\/td><td>50<\/td><td>40<\/td><\/tr><\/tbody><\/table>/.test(d2.h?.stringValue || '')
  && /<a class="nw-go" data-go="trade" href="#trade">Open the Trade page<\/a>/.test(d2.h.stringValue), d2.h?.stringValue);
check('a player elsewhere in the game gets a pop-up for it', await until(async () => /New development news: “Patch 1\.1: the poll”/.test(await text(C, '#toast')), 15000));
await go(C, 'settings'); await C.click('#sg-tab-notif'); await C.click('[data-act="ntf"][data-f="nwc"][data-v="0"]');
const G_unread = await C.evaluate(() => G.NEWS.nwUnread());
check('with the count turned off the menu shows none', await until(async () => await badge(C) === '') && G_unread > 0);
await C.click('[data-act="ntf"][data-f="nwc"][data-v="1"]');
check('turned back on, the count returns', await until(async () => Number(await badge(C)) === G_unread), G_unread);
const arc = (await restGet('devnewsMeta/archive')).body.fields?.p?.arrayValue?.values || [];
check('the archive lists every published post', arc.length === 3, arc.length);
await go(B, 'nation'); await go(B, 'devnews');
check('the pinned post leads the page with its kind', await until(async () => /Pinned/.test(await text(B, '.nw-post:first-child .nw-date')) && /New feature/.test(await text(B, '.nw-post:first-child .nw-date')) && /min read/.test(await text(B, '.nw-post:first-child .nw-date'))));
check('its patch notes show as Added, Changed and Fixed', (await B.$$('.nw-post:first-child .nw-body ul[data-pn]')).length === 3 && /Added/.test(await text(B, '.nw-post:first-child .nw-body')));
check('a long post opens with its contents', /In this post/.test(await text(B, '.nw-post:first-child .nw-toc')) && (await B.$$('.nw-post:first-child .nw-toc button')).length === 3 && /Added \(1\)/.test(await text(B, '.nw-post:first-child .nw-toc')));
await B.click('.nw-post:first-child .nw-toc button[data-t$="-2"]');
check('a contents entry takes the reader to its part of the post', await until(() => B.evaluate(() => !!document.activeElement?.matches?.('ul[data-pn="fix"]'))));
check('the balance table shows which way each number went', !!await B.$('.nw-post:first-child .nw-body tr.bt-up') && !!await B.$('.nw-post:first-child .nw-body tr.bt-dn'));
await B.click('.nw-post:first-child .nw-body a.nw-go[data-go="trade"]');
check('a game link opens its page', await until(() => B.evaluate(() => G.S.view === 'trade')));
check('and counts once, on the server', await until(async () => (await restGet('devnewsStat/' + pid2)).body?.fields?.g?.mapValue?.fields?.trade?.integerValue === '1', 15000));
await go(B, 'devnews');

// reactions (beside the read count, which they leave alone)
await until(async () => await reads(pid2) >= 1, 15000);
const readsBefore = await reads(pid2);
await B.click(`[data-act="nw-rx"][data-id="${pid2}"][data-v="up"]`);
check('a reaction counts at once and on the server', await until(async () => /1/.test(await text(B, `[data-act="nw-rx"][data-id="${pid2}"][data-v="up"]`)) && (await restGet('devnewsStat/' + pid2)).body.fields?.r?.mapValue?.fields?.up?.integerValue === '1', 15000));
await B.click(`[data-act="nw-rx"][data-id="${pid2}"][data-v="party"]`);
check('choosing another reaction moves it', await until(async () => { const r = (await restGet('devnewsStat/' + pid2)).body.fields?.r?.mapValue?.fields || {}; return r.up?.integerValue === '0' && r.party?.integerValue === '1'; }, 15000));
check('reacting keeps the post’s read count', await reads(pid2) >= readsBefore && readsBefore >= 1, [readsBefore, await reads(pid2)]);
const meDoc = await restGet('devnews/' + pid2 + '/me/' + uidB);
check('another player cannot read whom a nation reacted with', meDoc.status !== 200);

// the poll
check('the poll shows its answers to a player who has not voted', (await B.$$(`[data-act="nw-vote"][data-id="${pid2}"]`)).length === 3);
await B.click(`[data-act="nw-vote"][data-id="${pid2}"][data-v="1"]`);
check('a vote shows the results with the nation’s choice', await until(async () => /The North.*Your vote/.test(await text(B, '.nw-post:first-child .nw-pl')) && /100%/.test(await text(B, '.nw-post:first-child .nw-pl')), 15000));
const vt = (await restGet('devnewsStat/' + pid2)).body.fields?.v?.arrayValue?.values?.map(x => x.integerValue);
check('the server counts the vote once', JSON.stringify(vt) === '["0","1","0"]', vt);
const vf = (await restGet('devnewsStat/' + pid2)).body.fields || {}, vr = Object.values(vf.vr?.mapValue?.fields || {}).map(r => JSON.stringify(r.arrayValue?.values?.map(x => x.integerValue)));
check('and once in its region, with one voter', vf.vn?.integerValue === '1' && vr.length === 1 && vr[0] === '["0","1","0"]', vr);
check('the nation counts the vote for its achievements', await B.evaluate(() => G.S.nation.nwvn === 1 && G.S.nation.nwv === 1));
await B.click(`[data-act="nw-pl-reg"][data-id="${pid2}"]`);
check('the results open region by region', await until(async () => /100%/.test(await text(B, `#nw-${pid2} .nw-pl-rt tbody`)) && (await B.$$(`#nw-${pid2} .nw-pl-rt tbody tr`)).length === 1));
await go(C, 'devnews');
check('a guest may vote, and is told of no sign-in', await until(async () => /One vote per nation/.test(await text(C, '.nw-post:first-child .nw-pl'))) && await C.$eval(`[data-act="nw-vote"][data-id="${pid2}"]`, b => !b.disabled));
await C.click(`[data-act="nw-vote"][data-id="${pid2}"][data-v="1"]`);
check('the guest’s vote is counted', await until(async () => /The North.*Your vote/.test(await text(C, '.nw-post:first-child .nw-pl')) && (await restGet('devnewsStat/' + pid2)).body.fields?.vn?.integerValue === '2', 15000));

// replies, and the developer mark
await sleep(21000); // one post every 20 seconds
await B.waitForSelector('#nw-ct-' + pid2); await B.fill('#nw-ct-' + pid2, 'Terra please!');
await B.click(`#nw-cf-${pid2} button[type="submit"]`);
check('a player comments on the pinned post', await until(async () => /Terra please/.test(await text(B, `#nw-cm-${pid2}`)), 15000));
await C.waitForSelector('#nw-ct-' + pid2); await C.fill('#nw-ct-' + pid2, 'A guest agrees.'); await C.click(`#nw-cf-${pid2} button[type="submit"]`);
check('and so does a guest', await until(async () => /A guest agrees/.test(await text(B, `#nw-cm-${pid2}`)), 15000));
await A.click('.adm-return'); await go(A, 'devnews');
await A.waitForSelector(`#nw-cm-${pid2} [data-act="nw-c-re"]`); await A.click(`#nw-cm-${pid2} [data-act="nw-c-re"]`);
check('replying says to whom', /Replying to Playerland/.test(await text(A, `#nw-cf-${pid2}`)));
await A.fill('#nw-ct-' + pid2, 'Terra is next.'); await A.click(`#nw-cf-${pid2} button[type="submit"]`);
check('a reply sits under its comment, marked as from the developer', await until(async () => /Terra is next/.test(await text(B, `#nw-cm-${pid2} .nw-re`)) && /Developer/.test(await text(B, `#nw-cm-${pid2} .nw-re`)), 15000));
check('a reply has no Reply button of its own', !await B.$(`#nw-cm-${pid2} .nw-re [data-act="nw-c-re"]`));
check('the developer’s reply is the team’s answer, and the comment it answers says so', /Team answer/.test(await text(B, `#nw-cm-${pid2} .nw-re`)) && /Answered by the team/.test(await text(B, `#nw-cm-${pid2} .nw-cl > .nw-c > .nw-c-h`)));
const terra = await B.$$eval(`#nw-cm-${pid2} .nw-c`, li => li.find(x => /Terra please/.test(x.querySelector('.post-x')?.textContent || ''))?.id.slice(4));
const upvotes = async () => (await restListAdmin('devnews/' + pid2 + '/posts')).find(d => d.id === terra)?.fields?.u?.integerValue || '0';
check('a player cannot upvote their own comment', await B.$eval(`[data-act="nw-up"][data-id="${terra}"]`, b => b.disabled));
await C.waitForSelector(`[data-act="nw-up"][data-id="${terra}"]:not([disabled])`); await C.click(`[data-act="nw-up"][data-id="${terra}"]`);
check('another nation’s upvote counts on the comment, for everyone', await until(async () => await upvotes() === '1' && /1/.test(await text(B, `[data-act="nw-up"][data-id="${terra}"]`)), 15000));
await C.waitForSelector(`[data-act="nw-up"][data-id="${terra}"][aria-pressed="true"]:not([disabled])`); await C.click(`[data-act="nw-up"][data-id="${terra}"]`);
check('a second click takes it back', await until(async () => await upvotes() === '0', 15000));
check('the comments can be ordered by upvotes', !!await B.$(`#nw-cm-${pid2} [data-act="nw-sort"][data-v="top"]`) || (await B.$$(`#nw-cm-${pid2} .nw-cl:not(.nw-re) > .nw-c`)).length < 2);

// an unsent comment survives a reload
await B.fill('#nw-ct-' + pid2, 'Half a thought');
await sleep(700); await B.reload(); await ready(B); await go(B, 'devnews');
check('an unsent comment is still there after a reload', await until(async () => (await B.$eval('#nw-ct-' + pid2, t => t.value).catch(() => '')) === 'Half a thought'), await B.evaluate(id => (document.getElementById('nw-cm-' + id)?.innerText || 'no section') + ' | ' + location.hash + ' | ' + JSON.stringify(G.NEWS.NW.draft) + ' | ' + localStorage.getItem('edictum.newsDrafts'), pid2));
await B.fill('#nw-ct-' + pid2, '');

// search, kinds and the archive
await B.fill('#nw-q', 'fellow');
check('the search finds the post by its words', await until(async () => /1 post/.test(await text(B, '.nw-arc-n')) && /A word from Adminland/.test(await text(B, '.nw-arc'))));
await B.fill('#nw-q', '');
await B.click('.nw-bar [data-act="nw-tag"][data-v="feature"]');
check('a kind of post filters the list', await until(async () => /1 post/.test(await text(B, '.nw-arc-n')) && /Patch 1\.1/.test(await text(B, '.nw-arc'))));
await B.click('.nw-bar [data-act="nw-tag"][data-v="feature"]'); await B.click('[data-act="nw-arc"]');
check('the archive groups the posts by month', await until(async () => (await B.$$('.nw-month')).length >= 1 && (await B.$$('.nw-arc li')).length === 3));
await B.click(`.nw-arc [data-id="${pid}"]`);
check('a result opens the post on its own, at its own address', await until(async () => (await B.$$('.nw-post')).length === 1 && /The first development news/.test(await text(B, '.nw-ti'))) && await B.evaluate(() => location.hash) === '#devnews/' + pid);
await B.goto(await B.evaluate(() => location.href.split('#')[0]) + '#devnews/' + pid2); await B.reload(); await ready(B);
check('a shared link opens that post', await until(async () => /Patch 1\.1/.test(await text(B, '.nw-ti')) && /All development news/.test(await text(B, '.main'))));
await B.click('[data-act="nw-all"]');
check('and goes back to all the news', await until(async () => (await B.$$('.nw-post')).length === 3));
check('an older post folds to a card with its opening words', await until(async () => !!await B.$(`#nw-${pid}.nw-fold`) && /Hello players/.test(await text(B, `#nw-${pid} .nw-ex`)) && !await B.$(`#nw-${pid} .nw-body`)));
await B.click(`#nw-${pid} .nw-fold-a [data-act="nw-unfold"]`);
check('Read the post opens it in full', await until(async () => !await B.$(`#nw-${pid}.nw-fold`) && !!await B.$(`#nw-${pid} .nw-body`)));
await B.evaluate(() => window.scrollTo(0, 0));   // the pinned post back on screen, for the reads below

// a read counts once per player, even from a browser that forgot it counted (another device)
check('the pinned post was read by the player and the guest', await until(async () => { const r = await readers(pid2); return r.includes(uidB) && r.includes(uidC); }, 15000), await readers(pid2));
const once = await reads(pid2);
await B.evaluate(() => { localStorage.removeItem('edictum.newsRead'); G.NEWS.NWR.done = null; });
check('reading it again from a fresh browser is refused, and the count stays', await until(async () => B.evaluate(id => !!G.NEWS.NWR.done?.p?.has(id), pid2), 15000) && await reads(pid2) === once, [once, await reads(pid2)]);
check('an admin’s own reading is not counted', !(await readers(pid)).includes(uidA) && !(await readers(pid2)).includes(uidA));
check('but it counts for the admin’s own tally (the Bonus task, the achievements)', await until(async () => A.evaluate(() => (G.S.nation.nwr || 0) >= 1), 15000), await A.evaluate(() => G.S.nation.nwr));
check('the reader’s tally counts the posts read, and one read on the day it came out', await B.evaluate(() => G.S.nation.nwr >= 2 && G.S.nation.nwd === 1), await B.evaluate(() => [G.S.nation.nwr, G.S.nation.nwd]));

// a poll of several answers that closes tomorrow: a ballot, then the results, and the bell tells its voter when it closes
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-news"]'); await A.waitForSelector('[data-act="nwe-new"]'); await A.click('[data-act="nwe-new"]');
await A.fill('#nwe-ti', 'Patch 1.2: pick two'); await A.click('#nwe-body'); await A.keyboard.type('Which should come first?');
await A.click('.nwe-poll summary'); await A.fill('#nwe-pq', 'What should we build?'); await A.fill('#nwe-po', 'Roads\nRails\nCanals');
await A.selectOption('#nwe-pm', '2');
const tomorrow = await A.evaluate(() => { const d = new Date(Date.now() + 86400000), z = v => String(v).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); });
await A.fill('#nwe-pend', tomorrow);
await A.click('[data-act="nwe-pub"]');
check('a poll of several answers publishes', await until(async () => /is published/.test(await text(A, '.nwe-msg'))));
const pid4 = await A.evaluate(() => G.NEWS.NWE.id);
check('it keeps how many answers a nation may pick', (await restGet('devnews/' + pid4)).body?.fields?.pl?.mapValue?.fields?.m?.integerValue === '2');
await A.click('[data-act="nwe-back"]'); await A.waitForSelector('[data-act="nwe-new"]'); await A.click('.adm-return');
await go(B, 'nation'); await go(B, 'devnews');
await B.waitForSelector(`[data-act="nw-pick"][data-id="${pid4}"]`);
await B.click(`[data-act="nw-pick"][data-id="${pid4}"][data-v="0"]`); await B.click(`[data-act="nw-pick"][data-id="${pid4}"][data-v="2"]`);
check('with two answers ticked, the third cannot be', await B.$eval(`[data-act="nw-pick"][data-id="${pid4}"][data-v="1"]`, b => b.disabled));
await B.click(`[data-act="nw-vote-m"][data-id="${pid4}"]`);
check('the ballot counts both answers and one voter', await until(async () => { const f = (await restGet('devnewsStat/' + pid4)).body?.fields || {}; return JSON.stringify(f.v?.arrayValue?.values?.map(x => x.integerValue)) === '["1","0","1"]' && f.vn?.integerValue === '1'; }, 15000));
check('the results show both choices, as shares of the voters', await until(async () => { const t = await text(B, `#nw-${pid4} .nw-pl`); return /Roads Your vote\s*100%/.test(t) && /Canals Your vote\s*100%/.test(t) && /1 voter/.test(t); }), await text(B, `#nw-${pid4} .nw-pl`));
check('the nation counts its second vote, and waits for the results', await B.evaluate(id => G.S.nation.nwvn === 2 && !!G.S.nation.nwp?.some(x => x.i === id), pid4));
await B.evaluate(id => { const n = G.clone(G.S.nation); n.nwp = n.nwp.map(x => x.i === id ? { ...x, e: Date.now() - 1000 } : x); G.commit(n); for (const p of G.NEWS.NW.posts) if (p.id === id) p.pl.end = Date.now() - 1000; G.render(); }, pid4);
check('a closed poll says the results are in', await until(async () => /The results are in: a tie between “Roads” and “Canals”/.test(await text(B, `#nw-${pid4} .nw-pl-res`)) && /Final results/.test(await text(B, `#nw-${pid4} .nw-pl`))));
check('and the bell tells the nation that voted', await B.evaluate(id => G.NEWS.bell().ev.some(x => x.k === 'nwpoll' && x.nw === id && /The results are in: “What should we build\?”/.test(x.txt)), pid4));

// Settings › Notifications: notifications for important news can be turned off
await go(C, 'settings'); await C.click('#sg-tab-notif');
await C.waitForSelector('[data-act="sl-np"]'); await C.uncheck('[data-act="sl-np"]');
check('Settings › Notifications turns off notifications for important news', await until(() => C.evaluate(() => G.S.nation.dmx?.np === 0)));

// the portal's totals: reactions, votes and reads
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-news"]'); await A.waitForSelector('[data-act="nwe-new"]');
check('the portal shows the reactions and votes', await until(async () => /Poll: 1 vote/.test(await text(A, '.nwe-tbl'))));
check('and how many players read each post', await until(async () => { const n = await reads(pid2);
  return n > 0 && await A.$$eval('.nwe-tbl tbody tr', (tr, n) => tr.some(r => /Patch 1\.1/.test(r.textContent) && r.querySelector('.nwe-rd')?.textContent.trim() === String(n)), n); }), await A.$$eval('.nwe-rd', c => c.map(x => x.textContent)));
check('the portal shows reach, comments, link clicks and what was sent', await until(async () => { const h = await text(A, '.nwe-tbl thead'); return /Reach/.test(h) && /Comments/.test(h) && /Link clicks/.test(h) && /Sent/.test(h); }));
const row = t => A.$$eval('.nwe-tbl tbody tr', (tr, t) => { const r = tr.find(x => x.cells[0].textContent.includes(t)); return r ? [...r.cells].map(x => x.textContent.trim()) : null; }, t);
check('reach is a share of the week’s players, and the patch post counts its link click', await until(async () => { const c = await row('Patch 1.1'); return !!c && /^\d+%$/.test(c[4]) && c[6] === '1'; }, 30000), await row('Patch 1.1'));
check('the important post shows the notification it sent', await until(async () => { const c = await row('A word from Adminland'); return !!c && /Important/.test(c[0]) && /1 notification/.test(c[7]); }), await row('A word from Adminland'));
await A.screenshot({ path: OUT + '/devnews-admin.png', fullPage: true });

// a long post keeps its place in the box, and the page its place, when the page is drawn again, patched in place or
// drawn afresh (12 December 2026: the box jumped back to its top every few seconds while the admin wrote)
await A.click('[data-act="nwe-new"]'); await A.waitForSelector('#nwe-body');
await A.fill('#nwe-ti', 'A long post'); await A.click('#nwe-body');
await A.evaluate(() => { const ed = document.getElementById('nwe-body'); ed.innerHTML = Array.from({ length: 80 }, (_, i) => `<p>Line ${i + 1} of a long post.</p>`).join('');
  const g = document.createRange(); g.selectNodeContents(ed.lastChild); g.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(g); });
await A.keyboard.type(' The end.');
const drawnAgain = whole => A.evaluate(async whole => {
  const ed = document.getElementById('nwe-body'), app = document.getElementById('app'), wait = ms => new Promise(r => setTimeout(r, ms));
  ed.scrollTop = Math.round((ed.scrollHeight - ed.clientHeight) / 2); window.scrollTo(0, document.documentElement.scrollHeight); await wait(100);
  const top = ed.scrollTop, y = window.scrollY;
  /* render leaves alone a page whose first node is the one it drew: a comment in front makes it draw again */
  let moved = 0; const mo = new MutationObserver(l => { for (const m of l) if ([...m.removedNodes].includes(ed)) moved++; }); mo.observe(app, { childList: true, subtree: true });
  G.RPATCH.off = whole; app.prepend(document.createComment('again')); G.render(); G.RPATCH.off = false; await wait(100); mo.disconnect();
  const now = document.getElementById('nwe-body');
  return { moved, same: now === ed, scrolls: ed.scrollHeight > ed.clientHeight + 100, top, nowTop: now.scrollTop, y, nowY: window.scrollY, focus: now.contains(document.activeElement), end: /The end\.$/.test(now.textContent) };
}, whole);
for (const [whole, how] of [[false, 'patched in place'], [true, 'drawn afresh']]) {
  const r = await drawnAgain(whole);
  check(`a long post keeps where the box was scrolled to, and the page where it was, when the page is ${how}`,
    r.scrolls && r.top > 0 && Math.abs(r.nowTop - r.top) <= 1 && r.y > 0 && Math.abs(r.nowY - r.y) <= 1 && r.focus && r.end && r.same && (whole || !r.moved), JSON.stringify(r));
}
await B.screenshot({ path: OUT + '/devnews-page.png', fullPage: true });
const phone = await player('phone', { vp: { width: 390, height: 844 } });
await open(phone); await found(phone, 'Phoneland');
await phone.click('#tab-more'); await phone.click('#more-sheet [data-v="devnews"]');
check('on a phone the page fits the screen', await until(async () => !!await phone.$('.nw-post')) && await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await phone.screenshot({ path: OUT + '/devnews-phone.png', fullPage: true });
await finish();
