// Colloquium Conditorum in the browser (npm run test:colloquium): the admin finds Colloquium Conditorum I prepared as a
// draft, previews its proclamations and opens it; every player hears of it (AMA OPEN in the menu, the bell's notice, the
// SYSTEM proclamation in their region's chat) and a nation founded during it finds it too; rulers ask, support and
// discuss; the developer answers; the address of a session, a question and a response opens them; an extension and the
// close update the marks; a phone. Screenshots in test/out: colloquium-*.png.
import { player, open, found, register, until, check, finish, clearEmulators, sleep, text, setClaims, ready, OUT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('player'), P = await player('phone', { vp: { width: 390, height: 844 } });
const uidA = await open(A); await found(A, 'Chanceryland');
const uidB = await open(B); await found(B, 'Askerland');
const uidP = await open(P); await found(P, 'Pocketland');
await register(A); await register(B);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
const shot = (p, f, o = {}) => p.screenshot({ path: `${OUT}/colloquium-${f}.png`, ...o }).catch(() => {});
const navTo = async (p, v) => { await p.evaluate(v => { const b = document.querySelector(`.nav [data-v="${v}"]`); if (b) b.click(); else window.EDICTUM_PROBE.cc().go(v); }, v); await sleep(300); };
const CCP = (p, f, ...a) => p.evaluate(([f, a]) => window.EDICTUM_PROBE.cc()[f](...a), [f, a]);
const bell = async p => { await p.evaluate(() => document.querySelector('.bell').click()); await sleep(250); };
const unpace = uid => fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${process.env.GCLOUD_PROJECT || 'demo-edictum'}/databases/(default)/documents/cbPace/${uid}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });

/* 1. the menu: under News and people, after the Community Board, saying what it is; no session yet */
const navEntry = p => p.$eval('.side .nav-grp[data-g="news"] .nav-g', g => [...g.querySelectorAll('[data-v]')].map(b => b.dataset.v));
check('the Colloquium sits under News and people, right after the Community Board', await until(async () => { const v = await navEntry(B); return v.indexOf('colloquium') === v.indexOf('community') + 1; }), JSON.stringify(await navEntry(B).catch(() => [])));
check('its entry says it is the official developer AMA', /official developer AMA/.test(await B.$eval('.nav [data-v="colloquium"]', b => b.title)));
check('with no session, the entry carries no AMA mark', !(await B.$('.nav [data-v="colloquium"] .cc-live')));
await navTo(B, 'colloquium');
check('the page says no session has been announced yet', await until(async () => /No session yet/.test(await text(B, '#main'))));

/* 2. the admin portal: Colloquium Conditorum I is ready as a draft, with the Chancery's words; players cannot see it */
await A.click('.side-who .adm-pill'); await A.waitForSelector('.adm-nav [data-v="admin-colloquium"]'); await A.click('.adm-nav [data-v="admin-colloquium"]');
check('the first session is prepared as a draft', await until(async () => /Colloquium Conditorum I/.test(await text(A, '.cca-f h2')) && /Draft/.test(await text(A, '.cca-f h2')), 12000), await text(A, '.adm-main'));
check('in the Chancery’s words', /When the first nations appeared upon our maps/.test(await A.inputValue('#cca-intro')) && (await A.inputValue('#cca-ti')) === 'The First Dialogue');
check('the preview shows the opening proclamation, the bell’s notice and the menu', await until(async () => /Praeconium Publicum/i.test(await text(A, '.cca-prev .cc-proc')) && /Forum Apertum/.test(await text(A, '.cca-prev .cc-proc')) && /Enter the Forum/.test(await text(A, '.cca-bell')) && /AMA OPEN/.test(await text(A, '.cca-navprev'))));
for (const [k, w] of [['ann', 'Forum Mox Aperietur'], ['remind', 'Ultima Vocatio'], ['close', 'Colloquium Conclusum']]) { await A.click(`.cca-prev [data-v="${k}"]`); check(`the preview of “${w}”`, await until(async () => new RegExp(w, 'i').test(await text(A, '.cca-prev .cc-proc')))); }
await A.click('.cca-prev [data-v="open"]');
await shot(A, 'admin', { fullPage: true });
await B.reload(); await ready(B); await navTo(B, 'colloquium');
check('a player never sees the draft', await until(async () => /No session yet/.test(await text(B, '#main'))));
/* the player is elsewhere when the Forum opens (reading the page as it opens counts as reading the proclamation) */
await navTo(B, 'nation');

/* 3. the developer opens the Forum */
await A.click('[data-act="cca-ask"][data-k="open"]');
await A.click('[data-act="cca-yes"][data-k="open"]');
check('opening reaches every chat', await until(async () => /Colloquium Conditorum I is open\. The proclamation reached (\d+) of \1 chats\./.test(await text(A, '.adm-main .cca-msg')), 15000), await text(A, '.adm-main'));

/* 4. every player hears of it: the menu's AMA OPEN, the bell's notice, the proclamation in their region's chat */
check('the menu marks it AMA OPEN, in gold', await until(async () => !!(await B.$('.nav [data-v="colloquium"] .badge.cc-live')), 12000));
check('the mark is a gold highlight on the entry', await B.$eval('.nav [data-v="colloquium"]', b => getComputedStyle(b).boxShadow !== 'none' && getComputedStyle(b.querySelector('.cc-live')).backgroundColor !== getComputedStyle(b).backgroundColor));
{ const g = await B.$('.side .nav-grp[data-g="news"]'); await g.scrollIntoViewIfNeeded(); await g.screenshot({ path: `${OUT}/colloquium-nav.png` }).catch(() => {}); }
await bell(B);
check('the bell has the proclamation pinned, with its call to action', await until(async () => /Colloquium Conditorum I — Apertum/.test(await text(B, '.notif-pop')) && /Enter the Forum/.test(await text(B, '.notif-pop .cc-nt'))));
await B.evaluate(() => { const t = document.getElementById('toast'); if (t) t.hidden = true; });
await shot(B, 'bell');
await B.click('.notif-pop .cc-nt .nt');
check('the notice opens the session', await until(async () => await B.evaluate(() => G.S.view) === 'colloquium' && /Apertum/.test(await text(B, '.cc-sess'))));
check('the address names the Colloquium', /#colloquium/.test(await B.evaluate(() => location.hash)));
await bell(B);
check('read, the notice leaves the bell', await until(async () => !(await B.$('.notif-pop .cc-nt'))));
await bell(B);
/* the chat: a card from the SYSTEM, not a nation's line */
await B.click('.rgc-btn'); await B.waitForSelector('#rgc-dock:not([hidden])');
check('the region chat shows the SYSTEM’s proclamation as a card', await until(async () => /SYSTEM/.test(await text(B, '#rgc-list .cc-proc .cc-sys')) && /Forum Apertum/.test(await text(B, '#rgc-list .cc-proc')) && /The Forum remains open until/.test(await text(B, '#rgc-list .cc-proc'))));
await B.$eval('#rgc-list .cc-proc', el => el.scrollIntoView({ block: 'center' }));
await shot(B, 'chat');
await B.click('#rgc-list .cc-proc [data-act="cc-go"]');
check('its button enters the Forum', await until(async () => await B.evaluate(() => G.S.view) === 'colloquium'));
await CCP(B, 'chat', false);

/* 5. a nation founded during the Colloquium finds it at once */
const N = await player('newcomer'); await open(N); await found(N, 'Lateland');
check('a new nation sees AMA OPEN in its menu', await until(async () => !!(await N.$('.nav [data-v="colloquium"] .badge.cc-live')), 12000));
await bell(N);
check('and the proclamation in its bell', await until(async () => /Colloquium Conditorum I — Apertum/.test(await text(N, '.notif-pop'))));
await N.ctx.close();

/* 6. asking: a question from the player, then the thread */
await navTo(B, 'colloquium');
await B.click('[data-act="cc-ask"]');
await B.fill('#cc-f-ti', 'Will we ever sail to other regions?');
await B.fill('#cc-f-x', 'Ships reach the coast and stop. **Will they cross** one day?');
await B.click('#cc-f button[type="submit"]');
check('the question is before the Forum, on its own page', await until(async () => /Will we ever sail to other regions\?/.test(await text(B, '.cb-post .cb-ti')) && /Awaiting response/.test(await text(B, '.cb-post .cb-th')), 12000), await text(B, '#main'));
const qB = await B.evaluate(() => location.hash.split('/')[2]);
check('its address is the session’s and the question’s', /^[A-Za-z0-9]{20}$/.test(qB || ''), qB);
check('one cannot support one’s own question', await B.$eval('.cc-vote.big', b => b.disabled));

/* 7. the phone: the More sheet shows AMA OPEN; a guest asks and supports (the guest's recovery-code dialog put away first) */
for (let i = 0; i < 3; i++) { const b = await P.$('[data-ed="recovery-saved"]'); if (b && await b.isVisible().catch(() => false)) { await b.click({ timeout: 3000 }).catch(() => {}); await sleep(300); } }
check('on a phone the More sheet has it, marked AMA OPEN', await until(async () => { await P.evaluate(() => document.querySelector('#tab-more').click()); await sleep(300); return !!(await P.$('#more-sheet [data-v="colloquium"] .badge.cc-live')); }));
await P.evaluate(() => { const t = document.getElementById('toast'); if (t) t.hidden = true; document.querySelector('#more-sheet [data-v="colloquium"]').scrollIntoView({ block: 'center' }); }); await sleep(200);
await shot(P, 'phone-more');
await P.click('#more-sheet [data-v="colloquium"]');
check('the phone opens the overview', await until(async () => /Colloquium Conditorum · I/i.test(await text(P, '.cc-sess'))));
check('a guest may submit a question', !!(await P.$('[data-act="cc-ask"]')));
await P.click('[data-act="cc-ask"]');
await P.fill('#cc-f-ti', 'Why Latin?'); await P.fill('#cc-f-x', 'I like it, I just wonder.');
await P.click('#cc-f button[type="submit"]');
const qP = await until(async () => { const h = await P.evaluate(() => location.hash); return /^#colloquium\/1\/[A-Za-z0-9]{20}$/.test(h) ? h.split('/')[2] : ''; }, 12000);
check('the guest’s question is posted', !!qP);
await CCP(P, 'open', 0, '');
await until(async () => (await P.$$('.cc-row')).length >= 2, 12000);
const voteB = `.cc-row .cc-vote[data-q="${qB}"]`;
check('the guest supports the player’s question', await until(async () => { const b = await P.$(voteB); if (!b) return false; if (await b.getAttribute('aria-pressed') !== 'true') await b.click(); await sleep(400); return (await P.$eval(voteB, b => b.getAttribute('aria-pressed') === 'true' && b.textContent.trim() === '1')); }, 10000));
await P.click(voteB);
check('pressing again takes the support back', await until(async () => P.$eval(voteB, b => b.getAttribute('aria-pressed') === 'false' && b.textContent.trim() === '0')));
await P.click(voteB);
check('and gives it again: one vote, counted once', await until(async () => P.$eval(voteB, b => b.getAttribute('aria-pressed') === 'true' && b.textContent.trim() === '1')));
await shot(P, 'phone-overview', { fullPage: true });

/* 8. sorting: most supported first; newest first */
await navTo(B, 'colloquium');
await until(async () => (await B.$$('.cc-row')).length >= 2, 10000);
check('the session counts two participants and one support', await until(async () => { const t = await text(B, '.cc-nums'); return /Participants\s*2/i.test(t) && /Support given\s*1/i.test(t); }, 30000), await text(B, '.cc-nums'));
check('most supported first', await until(async () => (await B.$$eval('.cc-row .cc-row-t', l => l.map(x => x.textContent)))[0].includes('sail')));
await B.click('[data-act="cc-sort"][data-v="new"]');
check('newest first', await until(async () => (await B.$$eval('.cc-row .cc-row-t', l => l.map(x => x.textContent)))[0].includes('Latin')));
await B.click('[data-act="cc-sort"][data-v="top"]');
await shot(B, 'overview', { fullPage: true });

/* 9. discussion: the player follows up on the guest's question */
await B.click(`.cc-row-m[data-q="${qP}"]`);
await B.waitForSelector('#cb-r-x');
await unpace(uidB);
await B.fill('#cb-r-x', 'A follow-up: will French stay too?');
await B.click('#cb-rf button[type="submit"]');
check('a follow-up under another ruler’s question', await until(async () => /will French stay too/.test(await text(B, '.cb-reps')), 12000));

/* 10. the developer answers: RESPONSUM OFFICIALE, distinct from every reply; the asker hears of it */
await CCP(A, 'open', 1, qB);
await A.waitForSelector('#cc-an-x', { timeout: 12000 });
await A.fill('#cc-an-x', 'Yes. Sea lanes between regions are planned for the spring. See the **development news** for the first plans.');
await A.click('#cc-an-f button[type="submit"]');
check('the official response is published under the question', await until(async () => /Responsum Officiale/i.test(await text(A, '#cc-resp')) && /Sea lanes between regions/.test(await text(A, '#cc-resp')), 12000));
check('the asker’s bell tells them', await until(async () => { await navTo(B, 'nation'); await bell(B); const ok = /published an official response to your question/.test(await text(B, '.notif-pop')); if (!ok) await bell(B); return ok; }, 15000));
await B.click('.notif-pop .cc-nt .nt');
check('the notice opens the response itself', await until(async () => /\/response$|colloquium\/1\/[A-Za-z0-9]{20}/.test(await B.evaluate(() => location.hash)) && /Official response from the developer of Edictum/.test(await text(B, '#cc-resp'))));
check('the response is set apart from the replies', await B.$eval('#cc-resp', el => getComputedStyle(el).borderLeftWidth !== '0px') && !(await B.$('.cb-reps #cc-resp')));
await B.$eval('.cb-post', el => el.scrollIntoView());
await shot(B, 'thread', { fullPage: true });
/* the address of a response opens it, after a reload */
await B.goto(B.url().replace(/#.*$/, '') + '#colloquium/1/' + qB + '/response'); await ready(B);
check('a link to a response opens it', await until(async () => await B.evaluate(() => G.S.view) === 'colloquium' && !!(await B.$('#cc-resp')), 15000));
check('the menu’s dot for new responses is gone once read', !(await B.$('.nav [data-v="colloquium"] .badge.dot')));

/* 11. the extension: a new closing time everywhere */
await CCP(A, 'go', 'admin-colloquium'); await A.waitForSelector('[data-act="cca-ask"][data-k="ext"]');
await A.click('[data-act="cca-ask"][data-k="ext"]'); await A.click('[data-act="cca-yes"][data-k="ext"]');
check('the extension is proclaimed', await until(async () => /is extended\. The proclamation reached/.test(await text(A, '.adm-main .cca-msg')), 15000));
await B.click('.rgc-btn'); await B.waitForSelector('#rgc-dock:not([hidden])');
check('the chat tells of the new close', await until(async () => /Tempus Prorogatum/.test(await text(B, '#rgc-list'))));
await CCP(B, 'chat', false);

/* 12. the close: AMA OPEN goes, submissions stop, the proceedings stay; the developer still answers */
await navTo(B, 'nation');
await A.click('[data-act="cca-ask"][data-k="close"]'); await A.click('[data-act="cca-yes"][data-k="close"]');
check('the developer concludes it', await until(async () => /is concluded\./.test(await text(A, '.adm-main .cca-msg')), 15000));
check('the menu no longer says AMA OPEN', await until(async () => !(await B.$('.nav [data-v="colloquium"] .badge.cc-live')), 12000));
await bell(B);
check('the bell has the closing proclamation', await until(async () => /Conclusum/.test(await text(B, '.notif-pop')) && /Read the Proceedings/.test(await text(B, '.notif-pop'))));
await bell(B);
await navTo(B, 'colloquium');
check('the page says Conclusum, with no Submit button', await until(async () => /Conclusum/.test(await text(B, '.cc-sess')) && !(await B.$('[data-act="cc-ask"]'))));
check('support can no longer be given', await until(async () => B.$$eval('.cc-row .cc-vote', l => l.length > 0 && l.every(b => b.disabled))));
await CCP(A, 'open', 1, qP);
await A.waitForSelector('#cc-an-x', { timeout: 12000 });
await A.selectOption('#cc-an-qs', 'answered');
await A.fill('#cc-an-x', 'Because the Forum deserves it.');
await A.click('#cc-an-f button[type="submit"]');
check('the developer answers an outstanding question after the close', await until(async () => /Because the Forum deserves it/.test(await text(A, '#cc-resp')), 12000));

/* 13. the archive: archived with a statement, searchable */
await CCP(A, 'go', 'admin-colloquium'); await A.waitForSelector('#cca-ce');
await A.fill('#cca-ce', 'Thank you, rulers. Until the next Colloquium.');
await A.click('#cca-f button[type="submit"]');
check('the concluding statement is saved', await until(async () => /Saved\./.test(await text(A, '.adm-main .cca-msg'))));
await A.click('[data-act="cca-ask"][data-k="arch"]'); await A.click('[data-act="cca-yes"][data-k="arch"]');
check('the session is archived', await until(async () => /is archived\./.test(await text(A, '.adm-main .cca-msg')), 12000));
await B.evaluate(() => { location.hash = '#colloquium/archive'; }); await sleep(500);
check('the Archive of Dialogues lists it with its counts and statement', await until(async () => /Colloquium Conditorum I/.test(await text(B, '.cc-arc-l')) && /2 questions/.test(await text(B, '.cc-arc-l')) && /Thank you, rulers/.test(await text(B, '.cc-arc-l')), 15000), await text(B, '.cc-arc'));
await B.fill('#cc-arc-find', 'sea lanes');
check('the archive search finds official responses too', await until(async () => /Will we ever sail/.test(await text(B, '.cc-arc-res')), 12000));
await shot(B, 'archive', { fullPage: true });

/* 14. the phone's thread and the Community Board's own section */
await P.evaluate(q => { location.hash = '#colloquium/1/' + q + '/response'; }, qB); await sleep(500);
check('a phone reads the thread and the response', await until(async () => !!(await P.$('#cc-resp')), 12000));
const wide = await P.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
check('nothing on the phone is wider than the screen', wide);
await shot(P, 'phone-thread', { fullPage: true });
await navTo(B, 'community');
/* since the 2026-12-14 redesign a row in the General category of the board's index, with its last question */
check('the Community Board lists the Colloquium in its General category', await until(async () => /Colloquium Conditorum/.test(await text(B, '.cbx-cat[aria-label="General"] .cbx-r:has([data-v="colloquium"])'))));
await B.click('.cbx-cat[aria-label="General"] a.cbx-bn[data-v="colloquium"]');
check('which opens the Colloquium’s own page', await until(async () => B.evaluate(() => G.S.view === 'colloquium')));

await finish();
