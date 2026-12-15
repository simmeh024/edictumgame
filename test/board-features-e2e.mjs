// The Community Board, part three (15 Dec 2026, docs/community-board.md › Part three): a poll on a new topic and votes
// in it, views counted once a day, support and a status for a suggestion, a help topic's accepted answer, a trade
// deal marked done, and a YouTube video in a reply that loads only when pressed (with the page's own CSP in force).
import { player, open, found, register, until, check, finish, setClaims, text, clearEmulators, clickPast, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('author'), C = await player('reader');
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Authorland');
const uidC = await open(C); await found(C, 'Readerland');
await register(A); await register(B); await register(C);
await setClaims(uidA, { admin: true }); await A.reload(); await until(() => A.evaluate(() => !!(window.G && G.S && G.S.nation)), 20000);
const URL0 = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/`, OWN = { authorization: 'Bearer owner' };
const read = path => fetch(URL0 + path, { headers: OWN }).then(r => r.ok ? r.json() : null);
const unpace = uid => fetch(URL0 + 'cbPace/' + uid, { method: 'DELETE', headers: OWN });
const call = (p, data) => p.evaluate(d => window.claude.use('civic').then(api => api.request(d)).then(r => ({ ok: true, r }), e => ({ ok: false, code: e && (e.details && e.details.code || e.code), msg: e && e.message })), data);
const home = await B.evaluate(() => G.S.nation.reg);
const go = (p, hash) => p.evaluate(h => { location.hash = h; }, hash);

// ── a poll on a new topic, written in the editor ──
await go(B, '#community/' + home); await B.waitForSelector('.cb-start [data-act="cb-new"]');
await B.click('.cb-start [data-act="cb-new"]');
await B.fill('#cb-f-ti', 'Where should the new port go?'); await B.fill('#cb-f-x', 'Have your say below.');
await B.click('[data-act="cbf-poll"][data-v="1"]'); await B.waitForSelector('#cbf-po');
await B.fill('#cbf-po', 'North\nSouth\nEast');
await clickPast(B, '#cb-nf button[type="submit"]');
check('posting opens the topic with its poll', await until(async () => /Where should the new port go\?/.test(await text(B, '.cb-post .cb-ti')) && /Poll\s*Where should the new port go\?/.test(await text(B, '.cbf-poll'))), await text(B, '.cbf-poll').catch(e => e.message));
const tid = await B.evaluate(() => location.hash.split('/')[2]);
check('the author sees the counts at once, three answers, nobody voted yet', await until(async () => /0 nations have voted/.test(await text(B, '.cbf-poll')) && (await B.$$('.cbf-poll .nw-pl-r')).length === 3));

// ── a vote, shown with the results; it may change ──
await go(C, `#community/${home}/${tid}`);
await C.waitForSelector('.cbf-poll [data-act="cbf-vote"]');
check('a reader who has not voted sees the answers to choose, not the counts', !/%/.test(await text(C, '.cbf-poll')) && /You see the results after voting/.test(await text(C, '.cbf-poll')));
await C.click('.cbf-poll [data-act="cbf-vote"][data-i="1"]');
check('the vote shows the results, theirs marked', await until(async () => /South\s*Your vote\s*100%/.test(await text(C, '.cbf-poll')) && /1 nation has voted/.test(await text(C, '.cbf-poll'))), await text(C, '.cbf-poll'));
check('the author sees the new count live', await until(async () => /1 nation has voted/.test(await text(B, '.cbf-poll'))));
await C.click('.cbf-poll [data-act="cbf-chg"]'); await C.click('.cbf-poll [data-act="cbf-vote"][data-i="2"]');
check('a changed vote moves, still one voter', await until(async () => /East\s*Your vote\s*100%/.test(await text(C, '.cbf-poll')) && /1 nation has voted/.test(await text(C, '.cbf-poll'))));

// ── views: the reader's look is counted (once), the author's is not ──
check('the reader’s look is counted once', await until(async () => { const d = await read('cbVc/' + tid); return d && d.fields.n.integerValue === '1'; }, 10000));
check('the topic shows its views', await until(async () => /1 view/.test(await text(B, '.cb-post .cb-th'))), await text(B, '.cb-post .cb-th'));

// ── a suggestion: support, and a status from staff ──
await unpace(uidB);
const sg = await call(B, { op: 'cbTopic', reg: 'suggestions', ti: 'A ferry to the islands', x: 'Please add one.' });
check('a suggestion is posted', sg.ok, sg);
await go(C, `#community/suggestions/${sg.r.id}`);
await C.waitForSelector('.cbf-su [data-act="cbf-up"]');
await C.click('.cbf-su [data-act="cbf-up"]');
check('support counts, and the button says so', await until(async () => /Supported/.test(await text(C, '.cbf-su')) && /1 nation supports this/.test(await text(C, '.cbf-su'))), await text(C, '.cbf-su'));
await go(A, `#community/suggestions/${sg.r.id}`);
await A.waitForSelector('.cbf-su select[data-cbf="ss"]');
await A.selectOption('.cbf-su select[data-cbf="ss"]', 'planned');
check('staff set a status, which the player sees at once', await until(async () => /Planned/.test(await text(C, '.cb-post .cb-th'))), await text(C, '.cb-post .cb-th'));
await go(C, '#community/suggestions');
check('the board’s row shows the status and the support', await until(async () => /A ferry to the islands\s*Planned\s*▲ 1/.test(await text(C, '.cbx-rows'))), await text(C, '.cbx-rows').catch(e => e.message));

// ── a help topic's accepted answer ──
await unpace(uidB); await unpace(uidC);
const h = await call(B, { op: 'cbTopic', reg: home, ti: 'How do I build a port?', x: 'I cannot find it.', tg: 'help' });
const ans = await call(C, { op: 'cbReply', reg: home, topic: h.r.id, x: 'Open Cities, then Harbour.' });
check('a help topic and a reply', h.ok && ans.ok, { h, ans });
await go(B, `#community/${home}/${h.r.id}`);
await B.waitForSelector(`#cb-${ans.r.id} [data-act="cbf-ans"]`);
await B.click(`#cb-${ans.r.id} [data-act="cbf-ans"]`);
check('the reply is marked the accepted answer', await until(async () => /The accepted answer/.test(await text(B, `#cb-${ans.r.id}`))));
check('the first post links to it, and the topic is solved', await until(async () => /See the accepted answer/.test(await text(B, '.cb-post .cb-th')) && /Solved/.test(await text(B, '.cb-post .cb-th'))), await text(B, '.cb-post .cb-th'));

// ── a trade topic's deal marked done ──
await unpace(uidB);
const tr = await call(B, { op: 'cbTopic', reg: home, ti: 'Iron for grain', x: 'Ten iron a day.', tg: 'trade' });
await go(B, `#community/${home}/${tr.r.id}`);
await B.waitForSelector('.cbf-deal [data-act="cbf-deal"]');
await B.click('.cbf-deal [data-act="cbf-deal"]');
check('Deal done shows on the topic', await until(async () => /Deal done/.test(await text(B, '.cb-post .cb-th'))));
await go(C, `#community/${home}/${tr.r.id}`);
check('a reader sees it, and may not mark it', await until(async () => /Deal done/.test(await text(C, '.cb-post .cb-th'))) && !(await C.$('.cbf-deal')));

// ── the Help board, under General ──
await go(C, '#community');
check('the index lists Help under General, before Suggestions', await until(async () => /General discussion[\s\S]*Help\s*Stuck\? Ask how anything[\s\S]*Suggestions/.test(await text(C, '.cbx-cat'))), await text(C, '.cbx-cat').catch(e => e.message));

// ── a YouTube video in a reply: the Media button, then a plain button until pressed ──
/* nothing from the internet in a test (test/lib.mjs): the player's address answers with a page of our own */
await B.ctx.route(/^https:\/\/www\.youtube-nocookie\.com\//, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Player</title><p>A player</p>' }));
await B.evaluate(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
await B.waitForSelector('#cb-r-x');
await B.click('[data-act="cb-fmt"][data-v="md"][data-for="cb-r-x"]');
check('Media puts a line ready to paste over', /Paste a YouTube or Spotify link here/.test(await B.inputValue('#cb-r-x')) && await B.evaluate(() => { const t = document.getElementById('cb-r-x'); return t.value.slice(t.selectionStart, t.selectionEnd) === 'Paste a YouTube or Spotify link here'; }));
await B.keyboard.type('https://youtu.be/dQw4w9WgXcQ?t=42');
await unpace(uidB);
await clickPast(B, '#cb-rf button[type="submit"]');
check('the reply shows a play button, and nothing from YouTube yet', await until(async () => !!(await B.$('.cb-reps .cbf-yt .cbf-fac'))) && !(await B.$('.cb-reps iframe')));
await B.click('.cb-reps .cbf-yt .cbf-fac');
check('pressing play loads the privacy-enhanced player at 0:42', await until(async () => /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?autoplay=1&rel=0&start=42$/.test(await B.$eval('.cb-reps .cbf-yt iframe', f => f.src).catch(() => ''))));
await B.waitForTimeout(1500);
check('the page’s CSP lets the player in', !(await B.evaluate(() => window.__csp)).some(v => /frame-src/.test(v)), await B.evaluate(() => window.__csp));

await finish();
