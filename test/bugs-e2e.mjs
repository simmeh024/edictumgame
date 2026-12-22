// Report a bug: a player reports one from its own page under Other, with a screenshot and the game's technical
// details; the report shows on the admin portal's Bug reports page, an admin marks it fixed with a note, and the
// player is told and reads the note. Pacing, pasting a screenshot, deleting a report and deleting the account.
import { execFileSync } from 'node:child_process';
import { OUT, FS_HOST, PROJECT, player, open, ready, found, register, until, check, finish, setClaims, text, nav, openAccount, restListAdmin, clearEmulators, sleep } from './lib.mjs';
import { nextSlot } from '../scripts/release-train.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('player');
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Bugland');
await register(A);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
const toasts = p => p.evaluate(() => [...(window.__toastsSeen || []), ...[...document.querySelectorAll('.toast')].map(t => t.textContent)].join(' | '));
/* a notice can come and go between two looks: from here on, this page keeps every notice it showed (one #toast is reused) */
const watchToasts = p => p.evaluate(() => { if (window.__toastsSeen) return; window.__toastsSeen = []; let last = '';
  new MutationObserver(() => { for (const t of document.querySelectorAll('.toast')) { const x = t.textContent; if (x && x !== last) { last = x; window.__toastsSeen.push(x); } } }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
const bugs = async () => (await restListAdmin('bugs')).filter(d => d.fields.by.stringValue === uidB);
const owner = (path, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
/* the tab's own copy of the database unreadable, as Chrome leaves a long-open tab whose IndexedDB it dropped ("Connection
   to Indexed Database server lost"): the Firestore SDK fails a plain read of a report, and the query for the reports
   linked to a known bug, with unavailable, while transactions, which ask the server, still go through. Fixed by was saved
   that way and Resolve said "That did not work: unavailable." (12 December 2026, VIT-FBFXN). mendLocal says how many
   reads were refused */
const breakLocal = P => P.evaluate(() => {
  const f = window.firebase.firestore, D = f.DocumentReference.prototype, Q = f.Query.prototype;
  const lost = () => Object.assign(new Error("IndexedDB transaction 'Get document' failed: UnknownError: Connection to Indexed Database server lost. Refresh the page to try again"), { name: 'FirebaseError', code: 'unavailable' });
  window.__local = { get: D.get, qget: Q.get, where: Q.where }; window.__broke = { doc: 0, kid: 0 };
  D.get = function () { if (/^bugs\//.test(this.path)) { window.__broke.doc++; return Promise.reject(lost()); } return window.__local.get.apply(this, arguments); };
  Q.where = function (field) { const q = window.__local.where.apply(this, arguments); if (String(field) === 'kid') q.__kid = true; return q; };
  Q.get = function () { if (this.__kid) { window.__broke.kid++; return Promise.reject(lost()); } return window.__local.qget.apply(this, arguments); };
});
const mendLocal = P => P.evaluate(() => {
  const f = window.firebase.firestore, L = window.__local;
  f.DocumentReference.prototype.get = L.get; f.Query.prototype.get = L.qget; f.Query.prototype.where = L.where;
  return window.__broke;
});

// the menu: in Other, after Development news and the Community Board; the form starts at the page the player came from
check('Report a bug sits in Other, after Development news', /Development news\s*Report a bug/.test(await text(B, '.side .nav-grp[data-g="other"] .nav-g')));
await nav(B, 'map');
// an error the page hit (dispatched, so the test itself does not count it as one)
await B.evaluate(() => window.dispatchEvent(new ErrorEvent('error', { message: 'Test explosion', filename: location.origin + '/assets/game.abc.js', lineno: 12, colno: 3 })));
await nav(B, 'bugs');
await B.waitForSelector('#bg-form');
check('the page has its heading and form', /Report a bug/.test(await text(B, 'main h1')) && await B.$('#bg-ti') && await B.$('#bg-x'));
check('where in the game starts at the page the player came from', await B.$eval('#bg-where', s => s.value) === 'map');
check('the player has no reports yet', await until(async () => /You have not reported a bug yet/.test(await text(B, '.bg-mine'))));
const env = await text(B, '.bg-env dl');
check('the technical details are shown before sending', /Game version/.test(env) && /Browser.*Mozilla/.test(env) && /Screen.*1280×900 window/.test(env) && /Nation.*founded/.test(env));
check('with the last error the page hit', /Recent errors.*Test explosion \(game\.abc\.js:12:3\)/.test(env), env);

// a report needs a title and a description
await B.click('#bg-form button[type="submit"]');
check('an empty report asks for a title', /Give the report a title/.test(await text(B, '#bg-form .err')) && await B.evaluate(() => document.activeElement && document.activeElement.id) === 'bg-ti');
await B.fill('#bg-ti', 'The map stays blank');
await B.click('#bg-form button[type="submit"]');
check('and then for what happened', /Describe what happened/.test(await text(B, '#bg-form .err')));
const said = 'I claimed a hex and the whole map went white.\nReloading fixes it.';
await B.fill('#bg-x', said);
check('the counter follows the text', await text(B, '#bg-cc') === said.length + ' / 3000');
await B.check('input[name="bg-often"][value="sometimes"]');
await B.selectOption('#bg-where', 'map');

// a screenshot, chosen from a file: made smaller before it goes
const png = await B.screenshot();
/* the page makes the screenshot smaller (nwImgPrep) before it shows it. On CI (8 December 2026) it never showed in 8 s and
   the report went without it, which the page allows; the check could not say whether the page refused it, was still
   busy or never heard of the file. Now it waits longer, says what the page shows, and gives the file once more */
const shotState = () => B.evaluate(() => { const b = document.querySelector('.bg-shot'), e = document.querySelector('#bg-form .err'); return { img: !!(b && b.querySelector('img')), say: b ? b.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) : 'no .bg-shot', err: e ? e.textContent : '', input: !!document.getElementById('bg-file') }; });
const giveShot = () => B.setInputFiles('#bg-file', { name: 'shot.png', mimeType: 'image/png', buffer: png });
await giveShot();
let shotShown = await until(() => B.$('.bg-shot img'), 15000);
if (!shotShown) { console.log('bugs: the screenshot did not show; giving it again', JSON.stringify(await shotState())); await giveShot(); shotShown = await until(() => B.$('.bg-shot img'), 15000); }
check('the screenshot shows before sending', !!shotShown && /1280 × 900 pixels/.test(await text(B, '.bg-shot figcaption')), JSON.stringify(await shotState()));
check('what was typed survives the redraw', await B.$eval('#bg-ti', i => i.value) === 'The map stays blank' && /went white/.test(await B.$eval('#bg-x', t => t.value)));
await B.click('#bg-form button[type="submit"]');
check('sending thanks the player', await until(async () => /Thank you\. Your report “The map stays blank” is with the team/.test(await text(B, '.bg-sent'))));
check('the form is empty again', await B.$eval('#bg-ti', i => i.value) === '' && !(await B.$('.bg-shot img')));
check('the report is listed under Your reports, as new', await until(async () => /New VIT-[A-Z0-9]{5} · The map stays blank/.test(await text(B, '.bg-mine')) && /with a screenshot/.test(await text(B, '.bg-mine'))));
await B.screenshot({ path: OUT + '/bugs-page.png', fullPage: true });
let list = await bugs();
const f = list[0] && list[0].fields;
check('one report is stored, as the player wrote it', list.length === 1 && f.ti.stringValue === 'The map stays blank' && f.where.stringValue === 'map' && f.often.stringValue === 'sometimes' && f.st.stringValue === 'new' && f.name.stringValue === 'Bugland' && f.img?.booleanValue === true, JSON.stringify(f ? { img: f.img || 'missing' } : 'no report'));
check('with the technical details', /Game version: /.test(f.env.stringValue) && /Test explosion/.test(f.env.stringValue));
const shot = (await restListAdmin('bugImg')).find(d => d.id === list[0].id);
check('and the screenshot, smaller, under the same ID', !!shot && Number(shot.fields.w.integerValue) <= 1600 && shot.fields.d.stringValue.length <= 700000 && /image\/(webp|jpeg)/.test(shot.fields.m.stringValue));

// one report a minute
await B.fill('#bg-ti', 'A second one');
await B.fill('#bg-x', 'Right away.');
await B.click('#bg-form button[type="submit"]');
check('a second report within the minute is refused, kindly', await until(async () => /one report a minute/.test(await text(B, '#bg-form .err'))));
check('and nothing more is stored', (await bugs()).length === 1);

// a screenshot pasted onto the page
await B.evaluate(async () => {
  const c = document.createElement('canvas'); c.width = 300; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 300, 200);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), dt = new DataTransfer();
  dt.items.add(new File([blob], 'image.png', { type: 'image/png' }));
  document.querySelector('main').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }));
});
check('a pasted image becomes the screenshot', await until(async () => /300 × 200 pixels/.test(await text(B, '.bg-shot figcaption'))));
await B.click('[data-act="bg-shot-rm"]');
check('and can be removed', !(await B.$('.bg-shot img')) && await B.evaluate(() => document.activeElement && document.activeElement.dataset.act) === 'bg-shot-add');
await B.setViewportSize({ width: 390, height: 844 });
await B.screenshot({ path: OUT + '/bugs-page-mobile.png', fullPage: true });
const wide = await B.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check('the page fits a phone without sideways scrolling', wide <= 1, wide + ' px too wide');
await B.setViewportSize({ width: 1280, height: 900 });

// the admin portal: a count in the menu and on the overview, and its own page, the bug desk
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
await A.waitForSelector('.adm-nav');
check('the portal lists Bug reports in Today, just below the Overview, and again under Support, with one new', await until(async () => /Overview\s*Bug reports 1\s*Live feed/.test(await text(A, '.adm-nav-group[aria-label="Today"]')) && /Help queries( \d+)?\s*Bug reports 1/.test(await text(A, '.adm-nav-group[aria-label="Support"]'))));
check('the overview counts the new bug report', await until(async () => /1 ?new bug reports/.test(await text(A, '.adm-kpis'))));
await A.click('.adm-nav [data-v="admin-bugs"]');
const bugId = list[0].id, rowSel = `#dk-rows .dk-r[data-id="${bugId}"]`;
// an open ticket is a window over the list: Back closes it before the list is used again
const back = async P => { if (await P.$('.dk-win')) { await P.click('.dk-back'); await P.waitForSelector('.dk-win', { state: 'detached' }); } };
await A.waitForSelector(rowSel);
const staffDoc = async () => (await restListAdmin('bugStaff')).find(d => d.id === bugId)?.fields || {};
const row = await text(A, rowSel);
check('the ticket is a row of the table: number, title, status, area', row.includes(bugId) && /The map stays blank/.test(row) && /New/.test(row) && /Map/.test(row), row);
check('the views count it', /New\s*1/.test(await text(A, '.dk-views')) && /Unassigned\s*1/.test(await text(A, '.dk-views')) && /All open\s*1/.test(await text(A, '.dk-views')) && /My tickets\s*0/.test(await text(A, '.dk-views')));
check('unread, it shows in bold', await A.$eval(rowSel, r => r.classList.contains('unread')));
await A.fill('#dk-q', 'pri:urgent');
check('the search understands fields: pri:urgent finds nothing yet', await until(async () => /No tickets here/.test(await text(A, '#dk-rows')) && /0 tickets match/.test(await text(A, '#dk-count'))));
await A.fill('#dk-q', 'area:map white');
check('area:map with a word from the description finds it', await until(async () => !!(await A.$(rowSel))));
await A.fill('#dk-q', '');
await A.click(rowSel + ' .dk-ti');
await A.waitForSelector('.dk-tk');
const card = await text(A, '.dk-tk');
check('the ticket opens with its title, place, frequency, nation and text', /New/.test(card) && /The map stays blank/.test(card) && /Map/.test(card) && /Sometimes/.test(card) && /Bugland/.test(card) && /whole map went white/.test(card));
check('in a large window over the list, which waits behind it', await A.evaluate(() => { const p = document.querySelector('.dk-win .dk-pane').getBoundingClientRect(), l = document.querySelector('.dk-list').getBoundingClientRect(); return p.width >= innerWidth * 0.9 && p.height >= innerHeight * 0.9 && l.width > 700 && document.querySelector('.dk-page').inert && document.querySelector('.dk-win').getAttribute('aria-modal') === 'true'; }));
check('on a big screen the conversation and the details scroll on their own', await A.evaluate(() => ['.dk-tk-main', '.dk-side'].every(q => getComputedStyle(document.querySelector(q)).overflowY === 'auto')));
await A.focus('.dk-back'); await A.keyboard.press('Shift+Tab');
check('Tab stays inside the window', await A.evaluate(() => !!document.activeElement.closest('.dk-win .dk-pane') && !document.activeElement.classList.contains('dk-back')));
check('opened, it is no longer bold', !(await A.$eval(rowSel, r => r.classList.contains('unread'))));
check('the screenshot shows inline, without asking', await until(() => A.$eval('.dk-tk .bga-shot img', i => i.complete && i.naturalWidth > 0).catch(() => false)));
check('the conversation loads by itself', await until(async () => /No messages yet/.test(await text(A, '.dk-conv'))));
await A.click(`[data-act="dk-take"][data-id="${bugId}"]`);
check('Take it makes the admin its owner', await until(async () => (await staffDoc()).own?.stringValue === uidA));
check('and the table and My tickets say so', await until(async () => /You/.test(await text(A, rowSel)) && /My tickets\s*1/.test(await text(A, '.dk-views'))));
await A.selectOption(`#dk-pri-${bugId}`, 'High');
check('the priority saves', await until(async () => (await staffDoc()).priority?.stringValue === 'High'));
await A.focus('#dk-tk-ti'); await A.keyboard.press('1');
check('pressing 1 makes it Urgent', await until(async () => (await staffDoc()).priority?.stringValue === 'Urgent' && /Urgent/.test(await text(A, rowSel))));
const logOf = async () => ((await staffDoc()).log?.arrayValue?.values || []).map(v => Object.fromEntries(Object.entries(v.mapValue.fields).map(([k, x]) => [k, x.stringValue ?? Number(x.integerValue ?? x.doubleValue)])));
await A.click(`.dk-acts [data-act="dk-write"][data-m="note"][data-id="${bugId}"]`);
check('Private note opens the composer as a note', await until(async () => await A.$eval(`#dk-cx-${bugId}`, t => t.classList.contains('is-note') && document.activeElement === t).catch(() => false)));
await A.fill(`#dk-cx-${bugId}`, 'Same as the blank map last week.');
await A.click(`[data-act="dk-send"][data-id="${bugId}"]`);
check('a private note goes on the staff-only log', await until(async () => (await logOf()).some(e => e.k === 'n' && /last week/.test(e.x) && e.by === uidA)) && (await staffDoc()).own?.stringValue === uidA);
check('and the player gets no letter for it', !(await restListAdmin(`bugLetters/${uidB}/items`)).some(d => /last week/.test(d.fields.x?.stringValue || '')));
check('the timeline shows the note, marked private, and the staff’s changes', await until(async () => { const t = await text(A, '.dk-tl'); return /You · private note[\s\S]*last week/.test(t) && /You took the ticket/.test(t) && /set the priority to Urgent/.test(t) && /Bugland sent the report/.test(t); }));
await A.click('.dk-back');
check('Back closes the window on the ticket’s own row, focused and marked', await until(async () => !(await A.$('.dk-win')) && await A.evaluate(s => { const r = document.querySelector(s); return !!r && r.classList.contains('on') && !!document.activeElement.closest(s); }, rowSel)));
await A.click('[data-act="dk-sort"][data-k="st"]');
check('the sort is kept for this admin', await until(async () => (await restListAdmin('deskPrefs')).some(d => d.id === uidA && d.fields.s.stringValue === 'st')));
await A.click(rowSel + ' .dk-ti'); await A.waitForSelector('.dk-tk');

// the Known bugs view: the admin adds the report to it, being investigated, and adds a second one that is fixed
await A.click('.dk-tk .dk-more summary');
await A.click('.dk-tk [data-act="kba-from"]');
check('Add to known bugs opens the Known bugs view, the title filled in, as being investigated', await until(async () => (await A.$eval('#kba-ti', i => i.value).catch(() => '')) === 'The map stays blank') && await A.$eval('#kba-st', s => s.value) === 'inv');
await A.fill('#kba-x', 'The map can go white after claiming land. Reloading brings it back.');
await A.click('[data-act="kba-add"]');
check('it is on the list', await until(async () => /Being investigated\s*The map stays blank/.test(await text(A, '.kba .kb-list'))));
await A.fill('#kba-ti', 'Toasts overlap on phones');
await A.selectOption('#kba-st', 'fixed');
await A.click('[data-act="kba-add"]');
check('a second, fixed', await until(async () => /Fixed\s*Toasts overlap on phones/.test(await text(A, '.kba .kb-list'))));
const known = await restListAdmin('known');
check('both are stored', known.length === 2 && known.some(d => d.fields.st.stringValue === 'inv' && /go white/.test(d.fields.x.stringValue)));
await A.click('[data-act="dk-view"][data-v="open"]');
await A.click(rowSel + ' .dk-ti');
await A.waitForSelector('.dk-tk');
check('with an Inspect link to the player', await A.$eval('.dk-tk [data-act="admin-inspect"]', b => b.dataset.id) === uidB);
await A.click('.dk-tk .bga-env summary');
check('and its technical details', /Game version/.test(await text(A, '.dk-tk .bga-env')) && /Test explosion/.test(await text(A, '.dk-tk .bga-env')));
await A.screenshot({ path: OUT + '/bugs-admin.png' });
check('ticket has a VIT number', /^VIT-[A-Z0-9]{5}$/.test(bugId));
await A.selectOption(`#dk-st-${bugId}`, 'seen');
await A.click(`[data-act="dk-st-set"][data-id="${bugId}"]`);
check('confirmation publishes a known bug', await until(async () => (await restListAdmin('known')).some(d => d.id === bugId && d.fields.st.stringValue === 'inv')));
check('confirmation sends a letter', await until(async () => (await restListAdmin(`bugLetters/${uidB}/items`)).some(d => d.fields.st?.stringValue === 'seen')));
await A.click(`[data-act="dk-mode"][data-m="reply"][data-id="${bugId}"]`);
await A.selectOption(`#dk-can-${bugId}`, 'b:0');
check('a saved reply goes in the box, the player and ticket filled in', await until(async () => { const v = await A.$eval(`#dk-cx-${bugId}`, t => t.value); return /Thank you for the report, Bugland/.test(v) && v.includes(bugId); }));
await A.fill(`#dk-cx-${bugId}`, 'Could you tell us which browser you use?');
await A.click(`[data-act="dk-send"][data-id="${bugId}"]`);
check('a staff reply sends a private letter', await until(async () => (await restListAdmin(`bugLetters/${uidB}/items`)).some(d => d.fields.kind?.stringValue === 'reply')));
check('and shows on the timeline, marked as a letter', await until(async () => /You replied letter sent[\s\S]*which browser/.test(await text(A, '.dk-tl'))));
await B.click(`[data-act="bt-open"][data-id="${bugId}"]`);
await B.waitForSelector(`#bt-reply-${bugId}`);
check('the reporter sees the staff reply', await until(async () => /which browser/.test(await text(B, '.bg-mine'))));
await B.fill(`#bt-reply-${bugId}`, 'I use Firefox.');
await B.click(`[data-act="bt-send"][data-id="${bugId}"]`);
check('a player reply marks the ticket for staff', await until(async () => (await bugs()).find(d => d.id === bugId)?.fields.responseAt?.timestampValue));
await A.focus('#dk-tk-ti'); await A.keyboard.press('Escape');
check('Esc goes back to the list too', await until(async () => !(await A.$('.dk-win')) && await A.evaluate(s => !!document.activeElement.closest(s), rowSel)));
await A.click('[data-act="bga-refresh"]');
check('the admin sees the reply indicator, and Needs your reply counts it', await until(async () => /Player replied/.test(await text(A, rowSel).catch(() => '')) && /Needs your reply\s*1/.test(await text(A, '.dk-views'))));
await A.click(rowSel + ' .dk-ti'); await A.waitForSelector('.dk-tk');

// part 2b (18 Dec 2026): a moderator without the desk reads every ticket, and nothing they press changes one
const R = await player('reader');
const uidR = await open(R); await found(R, 'Readland');
await setClaims(uidR, { mod: true });
await R.reload(); await ready(R);
await R.waitForSelector('.side-who .adm-pill'); await R.click('.side-who .adm-pill');
await R.waitForSelector('.adm-nav');
await R.click('.adm-nav [data-v="admin-bugs"]');
await R.waitForSelector(rowSel, { timeout: 20000 });
check('a moderator without the desk reads the tickets, and is told it is read-only', await until(async () => /Read-only/.test(await text(R, '.adm-main'))), (await text(R, '.adm-main')).slice(0, 300));
await R.click(rowSel + ' .dk-ti');
check('a ticket opens to read, with no writing box and its controls switched off', await until(async () => !!(await R.$('.dk-tk')) && !(await R.$('.dk-tk .dk-comp')) && !!(await R.$('.dk-tk select:disabled')), 15000));
check('nor do they show on the desk as looking', !(await (async () => { const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/deskView/${uidR}`, { headers: { authorization: 'Bearer owner' } }); return r.status === 200; })()));
await R.close().catch(() => {});

// part 3: a moderator an admin has given the bug desk answers reports from their own portal, and sees who else is looking
const C = await player('desk');
const uidC = await open(C); await found(C, 'Deskland');
await register(C);
await setClaims(uidC, { mod: true, desk: true });
await owner('staff/' + uidC, { t: { integerValue: String(Date.now()) }, m: { booleanValue: true } });
await owner('deskStaff/' + uidC, { t: { integerValue: String(Date.now()) }, by: { stringValue: uidA } });
await C.reload(); await ready(C);
await C.waitForSelector('.side-who .adm-pill'); await C.click('.side-who .adm-pill');
await C.waitForSelector('.adm-nav');
/* every moderator reads Statistics and answers help queries since 18 Dec 2026: the Shop and the Watchlist stay the admins' */
check('the desk’s moderator has Bug reports in their portal, and none of the admin’s other pages', await until(async () => /Bug reports/.test(await text(C, '.adm-nav-group[aria-label="Support"]').catch(() => '')))
  && !(await C.$('.adm-nav [data-v="admin-shop"]')) && !(await C.$('.adm-nav [data-v="admin-watch"]')));
await C.click('.adm-nav [data-v="admin-bugs"]');
await C.waitForSelector(rowSel);
check('they see the admin has the ticket open', await until(async () => !!(await C.$(rowSel + ' .dk-eye-i')), 20000));
await C.click(rowSel + ' .dk-ti');
await C.waitForSelector('.dk-tk');
check('and on the ticket, by name', await until(async () => /Adminland is looking at this ticket/.test(await text(C, '#dk-peers')), 20000));
check('the admin sees them looking too', await until(async () => /Deskland is looking at this ticket/.test(await text(A, '#dk-peers')), 20000));
await C.click('.dk-tk .dk-more summary');
check('their More menu has no Delete', !(await C.$('.dk-tk [data-act="bga-del"]')) && !!(await C.$('.dk-tk [data-act="kba-from"]')));
await C.click(`[data-act="dk-mode"][data-m="reply"][data-id="${bugId}"]`);
await C.fill(`#dk-cx-${bugId}`, 'Thanks, Firefox it is. We are on it.');
check('while they write, the admin is told', await until(async () => /Deskland is writing a reply/.test(await text(A, '#dk-peers')), 20000));
await C.click(`[data-act="dk-send"][data-id="${bugId}"]`);
check('their reply goes to the player as a letter, like an admin’s', await until(async () => (await restListAdmin(`bugLetters/${uidB}/items`)).some(d => /Firefox it is/.test(d.fields.x?.stringValue || ''))));
// the admin gives the moderator a ticket: it lands in their inbox, with a notice (none while they have it open)
await C.click('[data-act="dk-close"]:visible');
await watchToasts(C);
await A.selectOption(`#dk-own-${bugId}`, uidC);
check('the owner picker lists the desk’s moderator, and the ticket is theirs', await until(async () => (await staffDoc()).own?.stringValue === uidC));
check('it lands in their inbox, counted in the menu', await until(async () => /Your inbox\s*1/.test(await text(C, '.dk-views')) && /Bug reports\s*\d/.test(await text(C, '.adm-nav-group[aria-label="Support"]')), 20000));
check('with a notice', await until(async () => /gave you a bug ticket/.test(await toasts(C)), 15000), await toasts(C));
await C.click('[data-act="dk-view"][data-v="inbox"]');
check('the inbox says who gave it', /Adminland gave you/.test(await text(C, '.dk-inbox')));
await C.click(`.dk-inbox [data-act="dk-in-open"][data-id="${bugId}"]`);
check('opening it clears it', await until(async () => (await restListAdmin(`deskInbox/${uidC}/items`)).length === 0 && /Your inbox\s*0/.test(await text(C, '.dk-views'))));
await C.click('[data-act="dk-close"]:visible');
check('closing the ticket tells the others', await until(async () => !/Deskland/.test(await text(A, '#dk-peers').catch(() => '')), 20000));
await A.selectOption(`#dk-own-${bugId}`, uidA);
await until(async () => (await staffDoc()).own?.stringValue === uidA);
// several at once: two tickets, one priority
await owner('bugs/VIT-BULK1', { ...f, ti: { stringValue: 'Bulk one' } });
await owner('bugs/VIT-BULK2', { ...f, ti: { stringValue: 'Bulk two' } });
await A.click('[data-act="dk-close"]:visible');
await A.click('[data-act="bga-refresh"]');
await A.click('[data-act="dk-view"][data-v="new"]');
await A.waitForSelector('#dk-rows .dk-r[data-id="VIT-BULK2"]');
await A.check('.dk-pick[data-id="VIT-BULK1"]'); await A.check('.dk-pick[data-id="VIT-BULK2"]');
check('ticking tickets shows what can be done to them all', await until(async () => /2 tickets ticked/.test(await text(A, '.dk-bulk'))));
await A.selectOption('#dk-b-pri', 'Low');
await A.selectOption('#dk-b-st', 'closed');
await A.selectOption('#dk-b-res', 'dup');
await A.click('[data-act="dk-bulk-apply"]');
check('a status for several asks first, saying the players get letters', await until(async () => /2 players get a letter/.test(await text(A, '.dk-bulk'))));
await A.click('[data-act="dk-bulk-go"]');
check('then sets them all: closed as duplicates, priority Low', await until(async () => { const L = await restListAdmin('bugs'), S2 = await restListAdmin('bugStaff');
  return ['VIT-BULK1', 'VIT-BULK2'].every(id => L.find(d => d.id === id)?.fields.st.stringValue === 'closed' && S2.find(d => d.id === id)?.fields.priority?.stringValue === 'Low' && S2.find(d => d.id === id)?.fields.res?.stringValue === 'dup'); }, 30000));
check('and says so', await until(async () => /2 tickets were changed/.test(await text(A, '.adm-main'))));
for (const id of ['VIT-BULK1', 'VIT-BULK2']) await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/bugs/${id}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
await A.click('[data-act="dk-view"][data-v="playbook"]');
check('the playbook is a view of its own', /The desk’s playbook/.test(await text(A, '.dk-pb')));
await A.click('[data-act="dk-view"][data-v="open"]');
await A.click('[data-act="bga-refresh"]');
await A.waitForSelector(rowSel);
await A.click(rowSel + ' .dk-ti');
await A.waitForSelector('.dk-tk');

// A second private report can follow the same public issue without copying its contents to the public list.
const duplicateFields = { ...f, ti: { stringValue: 'Same blank map' } }; delete duplicateFields.img;
await owner('bugs/VIT-DUP01', duplicateFields);
await back(A);
await A.click('[data-act="bga-refresh"]');
await A.waitForSelector('#dk-rows .dk-r[data-id="VIT-DUP01"]');
await A.click('#dk-rows .dk-r[data-id="VIT-DUP01"] .dk-ti');
await A.waitForSelector('#bga-link-VIT-DUP01');
await until(async () => A.$eval('#bga-link-VIT-DUP01', (s, id) => [...s.options].some(o => o.value === id), bugId));
await A.selectOption('#bga-link-VIT-DUP01', bugId);
await A.click('[data-act="bga-link"][data-id="VIT-DUP01"]');
check('a duplicate links to the same known bug', await until(async () => (await bugs()).some(d => d.id === 'VIT-DUP01' && d.fields.kid?.stringValue === bugId && d.fields.st.stringValue === 'seen')));

await back(A);
await A.waitForSelector(rowSel);
await A.click(rowSel + ' .dk-ti');
await A.waitForSelector('.dk-tk');
await A.click(`.dk-acts [data-act="dk-write"][data-st="fixed"][data-id="${bugId}"]`);
check('Resolve opens the reply with Fixed chosen and a resolution to pick', await until(async () => await A.$eval(`#dk-cst-${bugId}`, s => s.value).catch(() => '') === 'fixed' && !!(await A.$(`#dk-res-${bugId}`))));
await A.click(`[data-act="dk-send"][data-id="${bugId}"]`);
check('without a word to the player, it asks for one', await until(async () => /Tell the player what was done/.test(await text(A, '.adm-main'))) && (await bugs()).find(d => d.id === bugId).fields.st.stringValue === 'seen');
await A.fill(`#dk-cx-${bugId}`, 'Fixed in today’s update. Thank you!');
await A.selectOption(`#dk-res-${bugId}`, 'fixed');
await breakLocal(A);
await A.click(`[data-act="dk-send"][data-id="${bugId}"]`);
check('marking it fixed says so, though the tab cannot read its own copy of the database', await until(async () => /“The map stays blank” is now marked Resolved, with your reply/.test(await text(A, '.adm-main'))), await text(A, '.dk-act').catch(() => ''));
const brokeFixed = await mendLocal(A);
check('the reports linked to it were asked of the server instead', brokeFixed.doc === 0 && brokeFixed.kid >= 1, JSON.stringify(brokeFixed));
check('with its resolution kept for the staff', await until(async () => (await staffDoc()).res?.stringValue === 'fixed' && (await logOf()).some(e => e.x === 'set the resolution: Fixed')));
check('the report leaves the open list', await until(async () => !(await A.$(rowSel))) && /Bug reports(?! 1)/.test(await text(A, '.adm-nav-group[aria-label="Today"]')));
await back(A);
await A.click('[data-act="dk-view"][data-v="fixed"]');
check('and shows under Recently resolved', await until(async () => !!(await A.$(rowSel))));
await A.click(rowSel + ' .dk-ti'); await A.waitForSelector('.dk-tk');
check('with the note', /Resolved/.test(await text(A, '.dk-tk .dk-pills')) && (await text(A, '.dk-pnote')) === 'Fixed in today’s update. Thank you!');
list = await bugs();
check('the state, note and admin are stored', list.find(d => d.id === bugId).fields.st.stringValue === 'fixed' && /today’s update/.test(list.find(d => d.id === bugId).fields.note.stringValue) && list.find(d => d.id === bugId).fields.uby.stringValue === uidA);
check('fixing the issue updates its duplicate and sends its reporter a letter', list.some(d => d.id === 'VIT-DUP01' && d.fields.st.stringValue === 'fixed') && (await restListAdmin(`bugLetters/${uidB}/items`)).some(d => d.fields.report.stringValue === 'VIT-DUP01' && d.fields.st?.stringValue === 'fixed'));
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/bugs/VIT-DUP01`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
await A.setViewportSize({ width: 820, height: 900 });
check('on a narrower screen the window still fills it, with a way back', await until(async () => await A.evaluate(() => { const p = document.querySelector('.dk-win .dk-pane').getBoundingClientRect(), b = document.querySelector('.dk-back').getBoundingClientRect(); return p.width >= innerWidth - 41 && b.width > 0 && b.top >= p.top; })));
await A.screenshot({ path: OUT + '/bug-desk-window-narrow.png' });
await A.click('.dk-back');
check('and back is the table', await until(async () => !(await A.$('.dk-pane')) && await A.$eval('.dk-list', e => getComputedStyle(e).display !== 'none')));
const wideA = await A.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check('the desk fits without sideways scrolling', wideA <= 1, wideA + ' px too wide');
await A.setViewportSize({ width: 1280, height: 900 });

// the player is told on their next visit (one that opens on Report a bug shows it there instead), and reads the note
await nav(B, 'nation');
await B.reload(); await ready(B);
check('the player is told the report is fixed', await until(async () => /Your bug report “The map stays blank” is now marked Resolved/.test(await toasts(B)), 15000));
await nav(B, 'bugs');
check('their page shows Resolved and the team’s note', await until(async () => /Resolved VIT-[A-Z0-9]{5} · The map stays blank/.test(await text(B, '.bg-mine')) && /The Edictum team.*Fixed in today’s update/.test(await text(B, '.bg-mine'))));

// the player sees the Known bugs list beside the form, with filters and a search
check('the Known bugs list sits beside the form', await until(async () => /The map stays blank/.test(await text(B, '.bg-known'))) && await B.evaluate(() => { const a = document.querySelector('.bg-known').getBoundingClientRect(), f = document.querySelector('#bg-form').getBoundingClientRect(); return a.left > f.right; }));
check('the filters count each status', /All 3/.test(await text(B, '.kb-f')) && /New 0/.test(await text(B, '.kb-f')) && /Being investigated 1/.test(await text(B, '.kb-f')) && /Fixed 2/.test(await text(B, '.kb-f')));
await B.click('[data-act="kb-f"][data-f="fixed"]');
check('Fixed shows only the fixed one', /Toasts overlap/.test(await text(B, '#kb-items')) && !/map stays blank/.test(await text(B, '#kb-items')));
await B.click('[data-act="kb-f"][data-f="all"]');
await B.fill('#kb-q', 'white');
check('the search finds by description', /map stays blank/.test(await text(B, '#kb-items')) && !/Toasts/.test(await text(B, '#kb-items')));
await B.fill('#kb-q', '');
await B.screenshot({ path: OUT + '/bugs-known.png', fullPage: true });

// the Help page leads here
await nav(B, 'help');
await B.click('#sup-box [data-act="go"][data-v="bugs"]');
check('the Help page links to Report a bug', await until(() => B.evaluate(() => G.S.view === 'bugs')));

// part 4, the train: a ticket linked to its pull request is resolved only once GitHub says it is merged; it goes On train
// with the time the fix reaches the game, and the deploy's script (scripts/bug-train.mjs) makes it Resolved, or Error, not
// deployed for the staff alone. The player answers "Did this fix it?"; a closed report is followed by a new one.
const TR = 'VIT-TRAIN', H = 36e5, trSel = `#dk-rows .dk-r[data-id="${TR}"]`;
const tGet = async id => (await restListAdmin('bugs')).find(d => d.id === id)?.fields || {};
const tStaff = async id => (await restListAdmin('bugStaff')).find(d => d.id === id)?.fields || {};
const lettersOf = async id => (await restListAdmin(`bugLetters/${uidB}/items`)).filter(d => d.fields.report?.stringValue === id).map(d => d.fields);
const trainRun = (...a) => JSON.parse(execFileSync(process.execPath, ['scripts/bug-train.mjs', '--project', PROJECT, ...a], { encoding: 'utf8', env: { ...process.env, FIRESTORE_EMULATOR_HOST: FS_HOST } }));
const S_ = v => ({ stringValue: v }), T_ = ms => ({ timestampValue: new Date(ms).toISOString() });
const report = (id, ti, st, more = {}) => owner('bugs/' + id, { by: S_(uidB), ti: S_(ti), x: S_('It happens after a reload.'), where: S_('map'), often: S_('always'), env: S_(''), t: T_(Date.now() - 2 * H), st: S_(st), name: S_('Bugland'), ...more });
await report(TR, 'Harbours vanish', 'progress');
if (await A.$('[data-act="dk-close"]:visible')) await A.click('[data-act="dk-close"]:visible');
await A.click('[data-act="dk-view"][data-v="open"]'); await A.click('[data-act="bga-refresh"]');
await A.waitForSelector(trSel);
check('the Due column runs the reply clock of a ticket nobody answered', /Reply in \d+ (d|h)/.test(await text(A, trSel)), await text(A, trSel));
await A.click(trSel + ' .dk-ti'); await A.waitForSelector('.dk-tk');
await A.selectOption(`#dk-imp-${TR}`, 'many'); await A.selectOption(`#dk-urg-${TR}`, 'now');
check('impact × urgency set the priority', await until(async () => { const s = await tStaff(TR); return s.priority?.stringValue === 'Urgent' && s.imp?.stringValue === 'many' && s.urg?.stringValue === 'now'; }));
check('and the clocks follow it: Urgent, unanswered for two hours, is due a reply in 2 h', await until(async () => /First reply by .*in 2 h/.test(await text(A, '.dk-clocks'))), await text(A, '.dk-clocks').catch(() => ''));
await A.fill(`#dk-pr-${TR}`, '4242'); await A.click(`[data-act="dk-pr-save"][data-id="${TR}"]`);
check('Fixed by links the pull request', await until(async () => Number((await tStaff(TR)).pr?.integerValue) === 4242) && await until(() => A.$('.dk-tk a[href$="/pull/4242"]')));
let pull = { number: 4242, state: 'open', merged_at: null, title: 'Keep the harbours', labels: [] };
await A.route('https://api.github.com/repos/simmeh024/edictumgame/pulls/4242', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pull) }));
await A.click(`.dk-acts [data-act="dk-write"][data-st="fixed"][data-id="${TR}"]`);
check('Resolve says GitHub is asked first', await until(async () => /Fixed by pull request #4242: sending checks with GitHub/.test(await text(A, '.dk-comp'))));
await A.click(`[data-act="dk-send"][data-id="${TR}"]`);
check('a pull request not merged yet is refused, and nothing changes', await until(async () => /Pull request #4242 is not merged yet/.test(await text(A, '.adm-main'))) && (await tGet(TR)).st?.stringValue === 'progress');
const merged = Date.now() - 60e3, slotThen = nextSlot(Date.now());
pull = { ...pull, state: 'closed', merged_at: new Date(merged).toISOString() };
await breakLocal(A);
await A.click(`[data-act="dk-send"][data-id="${TR}"]`);
check('merged: the ticket goes On train, with the next train’s time', await until(async () => { const f = await tGet(TR); return f.st?.stringValue === 'train' && [slotThen, nextSlot(Date.now())].includes(Number(f.eta?.integerValue)) && Math.abs(Number(f.pm?.integerValue) - merged) < 1000; }), JSON.stringify(await tGet(TR)));
const eta = Number((await tGet(TR)).eta?.integerValue);
check('the desk says so', await until(async () => /is now On train: the fix reaches the game/.test(await text(A, '.adm-main'))), await text(A, '.dk-act'));
const brokeTrain = await mendLocal(A);
check('even with the tab’s own copy of the database unreadable: the report is read from the server', brokeTrain.doc === 0, JSON.stringify(brokeTrain));
check('the player gets a letter with the same time', !!(await until(async () => (await lettersOf(TR)).find(l => l.st?.stringValue === 'train' && Number(l.eta?.integerValue) === eta), 15000)));
check('the resolution and the train go on the staff log', await until(async () => { const s = await tStaff(TR); return s.res?.stringValue === 'fixed' && (s.log?.arrayValue?.values || []).some(v => /put it on the train: pull request #4242 is merged/.test(v.mapValue.fields.x.stringValue)); }));
check('the ticket has no Resolve while it is on the train, and On train is set by itself', await until(async () => !(await A.$(`.dk-acts [data-act="dk-write"][data-st="fixed"]`)) && await A.$eval(`#dk-st-${TR}`, s => s.value) === 'train'));
await A.click('[data-act="dk-close"]:visible');
await A.click('[data-act="dk-view"][data-v="train"]');
check('On the train is a view of its own', await until(() => A.$(trSel)));
const teamLetters = () => B.evaluate(() => (G.LTR().dmThreads(Date.now()).get('office-team') || []).map(m => m.x).join(' | '));
check('the letter: the fix is finished, when it reaches the game, nothing to do, reply if it is not fixed', await until(async () => /The fix is finished\. It moves to the game (at \d{1,2}:\d\d(\s?[AP]M)? (today|tomorrow).*\(your time\)|in the next few minutes)\. You do not need to do anything: if the game is open, your browser refreshes itself\. If it is still not fixed after that, let us know by replying to this letter\./.test(await teamLetters()), 20000), await teamLetters());
await nav(B, 'messages'); await B.click('.conv-list [data-id="office-team"]');
check('with a button to reply about the report', await until(() => B.$(`[data-act="bg-letter-reply"][data-id="${TR}"]`)));
await B.click(`[data-act="bg-letter-reply"][data-id="${TR}"]`);
check('which opens the report’s conversation on Report a bug', await until(async () => await B.evaluate(() => G.S.view) === 'bugs' && !!(await B.$(`#bt-reply-${TR}`))));
check('the page says the fix is on its way', await until(async () => /On train VIT-TRAIN · Harbours vanish/.test(await text(B, '.bg-mine')) && /The fix is finished\. It moves to the game/.test(await text(B, '.bg-mine'))));
/* the deploy fails: the staff see it, the player hears only of the new time */
const failed = trainRun('--outcome', 'failure', '--head-time', String(merged + 1000), '--now', String(eta + 5 * 60e3));
check('a failed deploy: Error, not deployed, for the staff alone; the player keeps On train', failed[0].errors.includes(TR) && (await tStaff(TR)).dep?.stringValue === 'err' && (await tGet(TR)).st?.stringValue === 'train', JSON.stringify(failed));
check('and the player gets the new time: the next train', (await lettersOf(TR)).some(l => l.kind?.stringValue === 'eta' && Number(l.eta?.integerValue) === eta + 6 * H));
await A.click('[data-act="bga-refresh"]');
check('the desk shows the error on the ticket', await until(async () => /Error, not deployed/.test(await text(A, trSel).catch(() => ''))));
/* the deploy goes live: Resolved, the player told */
const live = trainRun('--outcome', 'success', '--head-time', String(merged + 1000), '--run', 'https://github.com/simmeh024/edictumgame/actions/runs/1');
check('the deploy that went live: Resolved, the error gone', live[0].resolved.includes(TR) && (await tGet(TR)).st?.stringValue === 'fixed' && (await tStaff(TR)).dep?.stringValue === '', JSON.stringify(live));
check('the player is told the fix is in the game', (await lettersOf(TR)).some(l => l.kind?.stringValue === 'live') && /The fix is now in the game/.test(await teamLetters()));
check('the newest deploy is kept for the desk', (await restListAdmin('deskTrain')).some(d => d.id === 'last' && d.fields.ok?.booleanValue === true));
/* "Did this fix it?" No: the reply reopens it */
await B.reload(); await ready(B); await nav(B, 'bugs');
check('a Resolved report asks: did this fix it?', await until(async () => /Did this fix it\?/.test(await text(B, '.bg-mine'))));
await B.click(`[data-act="bg-notok"][data-id="${TR}"]`);
await B.waitForSelector(`#bt-reply-${TR}`);
check('no: the reply box, saying a reply reopens the report', /Your reply reopens the report/.test(await text(B, '.bg-mine')));
await B.fill(`#bt-reply-${TR}`, 'The harbours still vanish after a reload.');
await B.click(`[data-act="bt-send"][data-id="${TR}"]`);
check('the reply reopens it', await until(async () => (await tGet(TR)).st?.stringValue === 'reopened'));
await A.click('[data-act="dk-view"][data-v="reply"]'); await A.click('[data-act="bga-refresh"]');
check('the desk shows it Reopened, needing a reply', await until(async () => /Reopened/.test(await text(A, trSel).catch(() => ''))));
/* resolved again: its pull request is already in the game, so it is Resolved at once */
await A.click(trSel + ' .dk-ti'); await A.waitForSelector('.dk-tk');
await A.click(`.dk-acts [data-act="dk-write"][data-st="fixed"][data-id="${TR}"]`);
await A.fill(`#dk-cx-${TR}`, 'That was a second bug, fixed in the same update. Reload once more.');
await A.click(`[data-act="dk-send"][data-id="${TR}"]`);
check('a pull request already in the game resolves the ticket at once', await until(async () => /is now marked Resolved.*already in the game/.test(await text(A, '.adm-main'))) && (await tGet(TR)).st?.stringValue === 'fixed', await text(A, '.adm-main'));
/* Yes: closed, and a closed report is followed by a new one */
await B.reload(); await ready(B); await nav(B, 'bugs');
await B.waitForSelector(`[data-act="bg-ok"][data-id="${TR}"]`);
await B.click(`[data-act="bg-ok"][data-id="${TR}"]`);
check('yes closes it, with their word on the conversation', await until(async () => (await tGet(TR)).st?.stringValue === 'closed') && (await restListAdmin(`bugThreads/${TR}/items`)).some(d => /Yes, it is fixed/.test(d.fields.x.stringValue)));
await until(() => B.$(`[data-act="bt-open"][data-id="${TR}"]`)); await B.click(`[data-act="bt-open"][data-id="${TR}"]`);
check('a closed report takes no reply: report it again instead', await until(() => B.$(`[data-act="bg-again"][data-id="${TR}"]`)) && !(await B.$(`#bt-reply-${TR}`)));
await B.click(`[data-act="bg-again"][data-id="${TR}"]`);
check('which starts a new report that names the old one', await until(async () => /This report follows VIT-TRAIN/.test(await text(B, '#bg-form'))) && await B.$eval('#bg-ti', i => i.value) === 'Harbours vanish');
await B.click('[data-act="bg-prev-rm"]'); await B.fill('#bg-ti', '');
/* the tidying: Waiting for player closes itself after seven days unanswered */
await report('VIT-WAIT1', 'Which browser?', 'waiting', { t: T_(Date.now() - 9 * 864e5), ut: T_(Date.now() - 8 * 864e5), note: S_('Which browser do you use?') });
trainRun('--house');
check('a ticket Waiting for player closes itself after seven days without an answer, with a letter', (await tGet('VIT-WAIT1')).st?.stringValue === 'closed' && (await lettersOf('VIT-WAIT1')).some(l => /did not hear back from you in seven days/.test(l.x?.stringValue || '')));
for (const id of [TR, 'VIT-WAIT1']) await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/bugs/${id}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
await B.reload(); await ready(B); await nav(B, 'bugs');

// part 5, context and overview: an old build, similar tickets, the reporter, the area, Copy for Claude, the dashboard,
// the board and one queue
const SIM = ['VIT-SIM01', 'VIT-SIM02'], numOf = f => Number(f?.integerValue ?? f?.doubleValue ?? 0);
const envOf = n => `Game version: 0123456789\nBrowser: Chrome\nNation: 1.2M people, 2 cities, founded 1 Dec 2026\nRecent errors: TypeError: harbour is undefined at game.js:${120 + n}:7`;
for (const [i, id] of SIM.entries()) await owner('bugs/' + id, { by: S_('p-sim'), ti: S_(i ? 'Harbour list empty' : 'Harbours vanish on the map'), x: S_('After a reload.'), where: S_('map'), often: S_('always'), env: S_(envOf(i)), t: T_(Date.now() - (3 - i) * H), st: S_('new'), name: S_('Simland') });
if (await A.$('[data-act="dk-close"]:visible')) await A.click('[data-act="dk-close"]:visible');
await A.click('[data-act="dk-view"][data-v="all"]'); await A.click('[data-act="bga-refresh"]');
const sim1 = `#dk-rows .dk-r[data-id="${SIM[0]}"]`;
await A.waitForSelector(sim1); await A.click(sim1 + ' .dk-ti'); await A.waitForSelector('.dk-tk');
check('a report sent from an older build says so', /Old build Sent from build 0123456789; the game is now on [0-9a-f]{6,}/.test(await text(A, '.dk-tk')), await text(A, '.dk-old'));
await A.click(`[data-act="dk-reload-ask"][data-id="${SIM[0]}"]`);
check('and Ask them to reload writes that reply', await until(async () => /please reload the page/.test(await A.$eval(`#dk-cx-${SIM[0]}`, t => t.value))));
check('similar tickets: the one with the same first error', /Similar tickets\s*VIT-SIM02 · Harbour list empty.*the same error/.test(await text(A, '.dk-side')), await text(A, '.dk-side'));
const side = await text(A, '.dk-side');
check('the reporter: their nation, how long they had played, their other report', /Nation\s*1\.2M people, 2 cities/.test(side) && /Playing\s*\d+ days when they reported/.test(side) && /1 more:\s*VIT-SIM02/.test(side), side);
const areaTo = await A.$eval(`#dk-area-${SIM[0]}`, s => [...s.options].find(o => o.value && !/map/i.test(o.value + ' ' + o.textContent))?.value);
await A.selectOption(`#dk-area-${SIM[0]}`, areaTo);
check('the staff change the area, and the player’s choice is still said', await until(async () => (await tStaff(SIM[0])).area?.stringValue === areaTo) && await until(async () => /The player chose: /.test(await text(A, '.dk-side'))));
await A.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
await A.click('.dk-more summary'); await A.click(`[data-act="dk-copy"][data-id="${SIM[0]}"]`);
let brief = '';
await until(async () => { brief = (await A.evaluate(() => navigator.clipboard.readText()).catch(() => '')) || await A.$eval(`#dk-copy-${SIM[0]}`, x => x.value).catch(() => ''); return /Edictum bug report VIT-SIM01/.test(brief); });
check('Copy for Claude: the ticket as a brief, without the player’s account or nation', /^Edictum bug report VIT-SIM01: Harbours vanish on the map/.test(brief) && /- Recent errors: TypeError: harbour is undefined/.test(brief) && !/p-sim|Simland|1\.2M people/.test(brief), brief.slice(0, 400));
await A.click('[data-act="dk-close"]:visible');
await A.click('[data-act="dk-view"][data-v="dash"]'); await A.waitForSelector('.dk-dash');
check('the dashboard: the figures, and a day a column', /Open\s*\d+/.test(await text(A, '.dk-tiles')) && /First reply, median/.test(await text(A, '.dk-tiles')) && (await A.$$('.dk-ch-hit')).length === 30, await text(A, '.dk-tiles'));
await A.hover('.dk-ch-hit[data-d="Today"]');
check('pointing at today shows its numbers', await until(async () => /Today\s*\d+ new\s*\d+ resolved or closed/.test(await text(A, '.dk-tip'))), await text(A, '.dk-tip'));
await A.screenshot({ path: OUT + '/bug-desk-dashboard.png', fullPage: true });
await A.click('[data-act="dk-dash-area"][data-k="map"]');
check('Open by area lists those tickets, by the area the staff chose', await until(async () => !!(await A.$(`#dk-rows .dk-r[data-id="${SIM[1]}"]`)) && !(await A.$(`#dk-rows .dk-r[data-id="${SIM[0]}"]`))));
await A.fill('#dk-q', '');
await A.click('[data-act="dk-view"][data-v="board"]');
await A.waitForSelector(`.dk-col[data-st="new"] .dk-card[data-id="${SIM[1]}"]`);
await A.dragAndDrop(`.dk-card[data-id="${SIM[1]}"]`, '.dk-col[data-st="investigating"]');
check('the board: a card dragged to Investigating is set so', await until(async () => (await tGet(SIM[1])).st?.stringValue === 'investigating') && !!(await until(() => A.$(`.dk-col[data-st="investigating"] .dk-card[data-id="${SIM[1]}"]`))));
await A.screenshot({ path: OUT + '/bug-desk-board.png', fullPage: true });
check('and the team’s first answer is timed, for the dashboard', await until(async () => numOf((await tStaff(SIM[1])).fa) > 0), JSON.stringify(await tStaff(SIM[1])));
await A.click('[data-act="dk-view"][data-v="queue"]');
check('one queue: the bug reports with the help queries, emails and player reports', await until(async () => /Bug report\s*Harbours vanish on the map/.test(await text(A, '.dk-q')) && /Everything \d+/.test(await text(A, '.dk-qt'))), await text(A, '.dk-q'));
for (const id of SIM) for (const c of ['bugs', 'bugStaff']) await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${c}/${id}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
await A.click('[data-act="dk-view"][data-v="open"]'); await A.click('[data-act="bga-refresh"]');

// the player deletes a report, screenshot and all
await B.click(`[data-act="bg-del"][data-id="${bugId}"]`);
await B.click(`[data-act="bg-del-yes"][data-id="${bugId}"]`);
check('a deleted report leaves the page', await until(async () => /You have not reported a bug yet/.test(await text(B, '.bg-mine'))));
check('and the database, with its screenshot', await until(async () => !(await bugs()).length && !(await restListAdmin('bugImg')).some(d => d.id === bugId)));
check('deleting the report removes its conversation', (await restListAdmin(`bugThreads/${bugId}/items`)).length === 0);
await A.click('[data-act="dk-view"][data-v="known"]');
await A.click(`[data-act="kba-release"][data-id="${bugId}"]`);
check('a known bug can be managed after its last ticket is deleted', await until(async () => (await restListAdmin('known')).find(d => d.id === bugId)?.fields.linked?.booleanValue === false));

// deleting the account deletes the reports too
await owner('blimits/' + uidB, { b: { timestampValue: new Date(Date.now() - 120000).toISOString() } });
await B.fill('#bg-ti', 'One more');
await B.fill('#bg-x', 'Before I leave.');
await B.setInputFiles('#bg-file', { name: 'shot.png', mimeType: 'image/png', buffer: png });
await until(() => B.$('.bg-shot img'));
await B.click('#bg-form button[type="submit"]');
check('a report a minute later is accepted', await until(async () => (await bugs()).length === 1));
const lastId = (await bugs())[0].id;
await openAccount(B);
await B.click('[data-ed="delete"]');
await Promise.all([B.waitForNavigation({ timeout: 20000 }), B.click('[data-ed="delete-yes"]')]);
check('deleting the account deletes the player’s reports, screenshots and pacing', await until(async () => !(await bugs()).length && !(await restListAdmin('bugImg')).some(d => d.id === lastId) && !(await restListAdmin('blimits')).some(d => d.id === uidB)));
await finish();
