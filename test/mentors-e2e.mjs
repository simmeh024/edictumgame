// Mentors (functions/mentors.js, game/edictum.html "the Mentor Desk"), on the emulators: a player applies on Get help, an
// admin accepts with a reason (Support › Mentors), and the new mentor has the light blue pill, a letter with the tour and
// what is expected, and the Mentor Desk. On duty, they show to a player as online now; the player asks them directly,
// they answer, the player hears in the bell, a moderator adds to it (with their own pill), and the player marks it solved
// and thanks the mentor. A request for anybody waits in the queue, is taken, and goes to the team with a reason. In the
// chat, a line that asks for help carries a (!) for everyone, and a mentor takes it. A topic for the team opens the
// support ticket form instead. A support ticket about playing, sent from the Help page, waits on the Mentor Desk too (the
// mentor's own marked as theirs, with no Take), and the mentor's answer reaches the player on the ticket.
//   npm run test:mentors-e2e
import { player, open, ready, found, register, until, check, finish, setClaims, text, restListAdmin, restGet, clearEmulators, sleep, nav, OUT, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), M = await player('mentor'), P = await player('asker');
const uidA = await open(A); await found(A, 'Adminland');
const uidM = await open(M); await found(M, 'Mentorland');
const uidP = await open(P); await found(P, 'Askerland');
await register(A); await register(M, { old: true }); await register(P);
// applying needs a nation 3 days old (MT_APP_AGE); register's "old" backdates it 2 days, so the mentor's goes back 4
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/accountIdentity/${uidM}?updateMask.fieldPaths=nationAt`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { nationAt: { integerValue: String(Date.now() - 4 * 86400000) } } }) });
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
const reg = await P.evaluate(() => G.S.nation.reg);
check('the test nations share one region', (await Promise.all([A, M].map(p => p.evaluate(() => G.S.nation.reg)))).every(r => r === reg), reg);
const probe = (p, f, a) => p.evaluate(([f, a]) => new Function('T', 'a', 'return (' + f + ')(T,a)')(window.EDICTUM_PROBE.mtr, a), [String(f), a]);
const go = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const lineOf = (p, x) => p.$$eval('#rgc-list .rgc-l', (l, x) => { const li = l.find(li => li.querySelector('.rgc-x')?.textContent === x); return li ? { id: li.dataset.id, hq: !!li.querySelector('.rgc-hq'), take: !!li.querySelector('[data-mtr="take-chat"]'), on: li.querySelector('.rgc-hqs')?.textContent || '' } : null; }, x);

/* ── 1. Get help, with nobody online ── */
check('Get help is in every player’s menu, the Mentor Desk is not', await until(async () => !!(await P.$('.nav [data-v="gethelp"]')) && !(await P.$('.nav [data-v="mentors"]')), 15000));
await nav(P, 'gethelp');
check('with nobody online it says so, and offers a request', await until(async () => /No mentor is online just now/.test(await text(P, 'main')) && !!(await P.$('#mtr-ask')), 15000), (await text(P, 'main')).slice(0, 300));
await P.selectOption('#mtr-topic', 'shop');
check('a payments question goes to the team, not a mentor', await until(async () => /Mentors cannot help with this one/.test(await text(P, '.mtr-team')) && !(await P.$('#mtr-x')), 8000));
await P.click('[data-mtr="team"]');
check('the support ticket form opens, its topic chosen and the reason said', await until(async () => /Payments or the Shop|Only the team can see your purchases/.test(await text(P, '.ed-dlg')) && await P.evaluate(() => document.querySelector('.ed-dlg input[name="ed-topic"][value="other"]')?.checked === true), 8000), await text(P, '.ed-dlg'));
await P.click('.ed-dlg .ed-x');
await P.selectOption('#mtr-topic', 'econ');

/* ── 2. a player applies to become a mentor ── */
await nav(M, 'gethelp');
await M.click('[data-mtr="apply-open"]');
await M.fill('#mtr-a-why', 'I like helping new nations find their feet, and I answer on the board most days.');
await M.fill('#mtr-a-exp', 'Trade, cities and the Assembly.');
await M.fill('#mtr-a-when', 'Weekday evenings, Central European time');
await M.click('#mtr-apply [type="submit"]');
check('the application is under review', await until(async () => /Under review/.test(await text(M, 'main')), 15000), (await text(M, 'main')).slice(-400));
check('the server keeps it', await until(async () => (await restListAdmin('mentorApps')).some(d => d.id === uidM && d.fields.st?.stringValue === 'new')));

/* ── 3. the admin accepts it, with a reason ── */
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
await A.click('.adm-nav [data-v="admin-mentors"]');
check('Support › Mentors lists the application', await until(async () => (await text(A, '.adm-main')).includes('Mentorland') && !!(await A.$(`#mta-r-${uidM}`)), 15000), (await text(A, '.adm-main')).slice(0, 400));
check('accepting waits for a reason', await A.$eval(`[data-mta="ok"][data-uid="${uidM}"]`, b => b.disabled));
await A.fill(`#mta-r-${uidM}`, 'Patient and kind on the board for weeks.');
await A.click(`[data-mta="ok"][data-uid="${uidM}"]`);
check('accepting says so', await until(async () => /Accepted\./.test(await text(A, '.adm-main')), 15000), await text(A, '.adm-main'));
check('the server writes the mentor', await until(async () => (await restListAdmin('mentors')).some(d => d.id === uidM)));
check('and the audit log keeps it', await until(async () => (await restListAdmin('adminAudit')).some(d => d.fields.action?.stringValue === 'mentor_accepted' && d.fields.target?.stringValue === uidM)));
await A.screenshot({ path: OUT + '/mentors-admin.png' });

/* ── 4. the new mentor: the pill, the letter, the desk ── */
check('the mentor’s game knows at once', await until(() => probe(M, T => T.may()), 15000));
check('their way in is a light blue Mentor pill', await until(async () => (await text(M, '.adm-pill.mentor')) === 'Mentor', 15000));
check('everyone sees the light blue pill on their nation', await until(() => P.evaluate(id => G.S.mentors && G.S.mentors.has(id), uidM), 15000));
const letter = () => M.evaluate(() => (G.LTR().dmThreads(Date.now()).get('office-team') || []).map(m => m.x).join(' | '));
check('a letter from the team, with the reason, the tour and what is expected', await until(async () => { const x = await letter(); return /accepted/.test(x) && /Patient and kind/.test(x) && /tour/.test(x) && /What we expect of a mentor/.test(x); }, 15000), (await letter()).slice(0, 300));
await nav(M, 'mentors');
check('the Mentor Desk opens with its tour', await until(async () => /Mentor Desk/.test(await text(M, 'main h1')) && !!(await M.$('.mtr-tour')), 15000), await text(M, 'main h1'));
await M.click('.mtr-tour [data-v="0"]');
check('a mentor has the mentor tabs, not the ambassadors’', await until(async () => { const t = await text(M, '.mtr-tabs'); return /Queue/.test(t) && /Mine/.test(t) && /Questions/.test(t) && !/Second opinion/.test(t); }, 8000), await text(M, '.mtr-tabs'));
await M.click('[data-mtr="duty"]');
check('on duty, the server has the switch at its own time', await until(async () => { const r = await restGet('mentorDuty/' + uidM); if (r.status !== 200) return false; const f = r.body?.fields || {}; return f.on?.booleanValue === true && !!f.t?.timestampValue; }, 15000));

/* ── 5. the player sees them online, and asks them directly ── */
await go(P, 'gethelp');
check('the player sees the mentor under “online now”', await until(async () => /These mentors are online now/.test(await text(P, 'main')) && !!(await P.$(`[data-mtr="ask-to"][data-id="${uidM}"]`)), 20000), (await text(P, 'main')).slice(0, 300));
await P.click(`[data-mtr="ask-to"][data-id="${uidM}"]`);
await P.fill('#mtr-x', 'How do I build a market in my capital?');
await P.click('#mtr-ask [type="submit"]'); const asked = Date.now();
check('the request is the mentor’s at once', await until(async () => (await text(P, '#mtr-mine-h + .mtr-rqs')).includes('Mentorland is on it') || /Mentorland is on it/.test(await text(P, 'main')), 15000), (await text(P, 'main')).slice(-500));
await go(M, 'mentors'); await M.click('[data-mtr="tab"][data-v="mine"]');
check('it waits under Mine', await until(async () => (await text(M, '.mtr-body')).includes('How do I build a market'), 15000), await text(M, '.mtr-body'));
const rid = await M.$eval('.mtr-body .mtr-rq', li => li.id.replace('mtr-rq-', ''));
check('the mentor is belled', await until(async () => (await restListAdmin(`mentions/${uidM}/m`)).some(d => d.fields.k?.stringValue === 'mentor')));
await M.fill(`#mtr-an-${rid}`, 'Open Cities, choose your capital, then Build › Market.');
await M.click(`[data-mtr="answer"][data-id="${rid}"]`);
check('the answer reaches the player', await until(async () => (await text(P, 'main')).includes('Build › Market'), 15000));
const bell = p => p.evaluate(() => { const b = document.querySelector('.bell'); if (!b.classList.contains('on')) b.click(); return [...document.querySelectorAll('.nt-item')].map(e => e.textContent).join(' | '); });
check('and the bell tells them', await until(async () => /answered your question/.test(await bell(P)), 15000), await bell(P));
await P.evaluate(() => { const b = document.querySelector('.bell'); if (b.classList.contains('on')) b.click(); });
/* a moderator answers it too: the page draws their pill (VIT-50A96: "MOD_PILL is not defined", and no page at all) */
await setClaims(uidA, { mod: true }); await A.reload(); await ready(A);
const modAns = await A.evaluate(async d => { try { const r = await (await window.claude.use('civic')).request(d); return r && r.data && !('ok' in r) ? r.data : r; } catch (e) { return { err: String(e && e.message || e) }; } }, { op: 'mtAnswer', id: rid, x: 'A market needs a road to it as well.' });
check('a moderator answers the same request', modAns && modAns.ok === true, JSON.stringify(modAns));
check('the player reads it on Get help, with the Moderator pill', await until(() => P.evaluate(() => [...document.querySelectorAll('main .mtr-ms')].some(li => /A market needs a road/.test(li.textContent) && !!li.querySelector('.mtr-ms-h .staff-pill.mod'))), 15000), (await text(P, 'main')).slice(0, 500));
await P.screenshot({ path: OUT + '/mentors-moderator.png' });
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
await P.click(`[data-mtr="solve"][data-id="${rid}"]`);
await P.click(`[data-mtr="solve-yes"][data-id="${rid}"]`);
check('solved, with thanks', await until(async () => /You thanked Mentorland/.test(await text(P, 'main')), 15000), (await text(P, 'main')).slice(-400));
check('the thanks count for the mentor', await until(async () => { const f = (await restListAdmin('mentorStats')).find(d => d.id === uidM)?.fields || {}; return Number(f.thanks?.integerValue ?? f.thanks?.doubleValue) === 1; }, 15000));

/* ── 6. a request for anybody: the queue, Take it, and to the team with a reason ── */
await sleep(Math.max(0, asked + 62000 - Date.now())); /* the server paces requests at one a minute */
await P.selectOption('#mtr-topic', 'war');
await P.fill('#mtr-x', 'Why can I not attack my neighbour?');
await P.click('#mtr-ask [type="submit"]');
await M.click('[data-mtr="tab"][data-v="queue"]');
check('it waits in the queue', await until(async () => (await text(M, '.mtr-body')).includes('Why can I not attack'), 15000), await text(M, '.mtr-body'));
await M.click('.mtr-body [data-mtr="take"]');
check('taken, it moves to Mine', await until(async () => /Mine/.test(await text(M, '.gv-tab.on')) && (await text(M, '.mtr-body')).includes('Why can I not attack'), 15000));
const rid2 = await M.$eval('.mtr-body .mtr-rq', li => li.id.replace('mtr-rq-', ''));
await M.click(`[data-mtr="esc"][data-v="team"][data-id="${rid2}"]`);
await M.fill(`#mtr-why-${rid2}`, 'Looks like a bug with the war panel.');
await M.click(`[data-mtr="esc-yes"][data-id="${rid2}"]`);
check('the player sees it is with the team', await until(async () => /With the Edictum team/.test(await text(P, 'main')), 15000));
check('a support ticket carries the whole thread', await until(async () => (await restListAdmin('support')).some(d => /Why can I not attack/.test(JSON.stringify(d.fields)))));

/* ── 6b. a support ticket about playing goes on the Mentor Desk; the mentor's own shows as theirs ── */
const sendPlay = async (p, x) => {
  await nav(p, 'help'); await p.locator('#sup-box [data-act="sup-new"]').first().click();
  await p.waitForSelector('dialog.ed-dlg[open] [data-ed="support-yes"]');
  await p.check('input[name="ed-topic"][value="play"]'); await p.fill('#ed-sup-x', x); await p.click('[data-ed="support-yes"]');
};
const deskRow = (p, x) => p.$$eval('.mtr-body .mtr-rq', (l, x) => { const li = l.find(li => li.textContent.includes(x)); return li ? { id: li.id.replace('mtr-rq-', ''), t: li.textContent, take: !!li.querySelector('[data-mtr="take"]') } : null; }, x);
await sendPlay(M, 'Testing: does my own ticket reach the desk?');
check('a play ticket goes on the desk, the server says', await until(async () => (await restListAdmin('helpReq')).some(d => d.fields.src?.stringValue === 'ticket' && d.fields.by?.stringValue === uidM), 15000));
await nav(M, 'mentors'); await M.click('[data-mtr="tab"][data-v="queue"]');
check('the mentor’s own ticket is in their queue, marked as theirs, with no Take', await until(async () => { const r = await deskRow(M, 'does my own ticket reach'); return !!r && /Your own request/.test(r.t) && /a support ticket about playing/.test(r.t) && !r.take; }, 15000), JSON.stringify(await deskRow(M, 'does my own ticket reach')));
await sendPlay(P, 'Where do I find iron for my first factory?');
check('the player is told the Mentors have it too', await until(async () => /with the Edictum Mentors and the team/.test(await P.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).concat(window.G && typeof G.PT === 'function' ? G.PT().toasts() : []).join(' | '))), 15000));
await go(M, 'mentors'); await M.click('[data-mtr="tab"][data-v="queue"]');
check('the player’s ticket waits in the queue, with Take it', await until(async () => { const r = await deskRow(M, 'iron for my first factory'); return !!r && r.take && /a support ticket about playing/.test(r.t); }, 15000), (await text(M, '.mtr-body')).slice(0, 500));
await M.click(`#mtr-rq-${(await deskRow(M, 'iron for my first factory')).id} [data-mtr="take"]`);
check('taken, it moves to Mine', await until(async () => /Mine/.test(await text(M, '.gv-tab.on')) && !!(await deskRow(M, 'iron for my first factory')), 15000));
const rid3 = (await deskRow(M, 'iron for my first factory')).id;
await M.fill(`#mtr-an-${rid3}`, 'Build Ore Pits on hills: the iron comes from there.');
await M.click(`[data-mtr="answer"][data-id="${rid3}"]`);
check('the answer is on the ticket too, waiting for the player', await until(async () => { const d = (await restListAdmin('support')).find(d => d.id === rid3); const m = d?.fields.m?.arrayValue?.values || []; const last = m.at(-1)?.mapValue?.fields || {};
  return d?.fields.w?.stringValue === 'p' && /Mentorland, an Edictum Mentor, answered on the Mentor Desk/.test(last.x?.stringValue || '') && /Ore Pits/.test(last.x?.stringValue || ''); }, 15000));
await go(P, 'nation'); await sleep(300); await nav(P, 'help'); /* coming back to the Help page reads the tickets again */
check('the player reads it on the Help page, as the team’s reply', await until(async () => { const t = await text(P, '#sup-box'); return /The team replied/.test(t) && /answered on the Mentor Desk/.test(t) && /Ore Pits/.test(t); }, 15000), (await text(P, '#sup-box')).slice(0, 600));

/* ── 7. the chat: (!) on a line that asks for help, for everyone; Take it, for the mentor ── */
await openChat(P); await P.fill('#rgc-x', 'can someone help me with trade please'); await P.press('#rgc-x', 'Enter');
await go(A, 'nation'); await A.waitForSelector('.rgc-btn'); // the admin is still in the portal, which has no chat button
await openChat(A);
check('every reader sees the (!)', await until(async () => (await lineOf(A, 'can someone help me with trade please'))?.hq === true && (await lineOf(P, 'can someone help me with trade please'))?.hq === true, 20000));
check('the player gets no Take it', (await lineOf(P, 'can someone help me with trade please'))?.take === false);
check('the head says “Need a mentor?” to a player', /Need a mentor\?/.test(await text(P, '.rgc-hside .rgc-mtr')));
await openChat(M);
check('a mentor sees Take it, and the question waiting', await until(async () => (await lineOf(M, 'can someone help me with trade please'))?.take === true && /Questions waiting/.test(await text(M, '.rgc-hside .rgc-mtr')), 15000));
await M.click('#rgc-list [data-mtr="take-chat"]');
check('taken, every reader sees a mentor is on it', await until(async () => /Mentorland, a mentor, is on it/.test((await lineOf(A, 'can someone help me with trade please'))?.on || ''), 15000), JSON.stringify(await lineOf(A, 'can someone help me with trade please')));
check('the mentors’ chat is a tab for the mentor, not for the player', await until(async () => !!(await M.$('#rgc-tab-mentors')) && !(await P.$('#rgc-tab-mentors')), 15000));
await M.screenshot({ path: OUT + '/mentors-chat.png' });
await finish();
