// Report a bug: a player reports one from its own page under Other, with a screenshot and the game's technical
// details; the report shows on the admin portal's Bug reports page, an admin marks it fixed with a note, and the
// player is told and reads the note. Pacing, pasting a screenshot, deleting a report and deleting the account.
import { OUT, FS_HOST, PROJECT, player, open, ready, found, register, until, check, finish, setClaims, text, nav, openAccount, restListAdmin, clearEmulators, sleep } from './lib.mjs';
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
check('the portal lists Bug reports under World, just below Statistics, with one new', await until(async () => /Statistics\s*Bug reports 1\s*Shop statistics/.test(await text(A, '.adm-nav-group[aria-label="World"]'))));
check('the overview counts the new bug report', await until(async () => /1 ?new bug reports/.test(await text(A, '.adm-kpis'))));
await A.click('.adm-nav [data-v="admin-bugs"]');
const bugId = list[0].id, rowSel = `#dk-rows .dk-r[data-id="${bugId}"]`;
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
check('beside the table, on a wide screen', await A.evaluate(() => { const l = document.querySelector('.dk-list').getBoundingClientRect(), p = document.querySelector('.dk-pane').getBoundingClientRect(); return l.width > 0 && p.left >= l.right - 1; }));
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
await A.click('[data-act="dk-sort"][data-k="st"]');
check('the sort is kept for this admin', await until(async () => (await restListAdmin('deskPrefs')).some(d => d.id === uidA && d.fields.s.stringValue === 'st')));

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
await A.screenshot({ path: OUT + '/bugs-admin.png', fullPage: true });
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
await A.click('[data-act="bga-refresh"]');
check('the admin sees the reply indicator, and Needs your reply counts it', await until(async () => /Player replied/.test(await text(A, rowSel).catch(() => '')) && /Needs your reply\s*1/.test(await text(A, '.dk-views'))));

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
check('the desk’s moderator has Bug reports in their portal, and none of the admin’s other pages', await until(async () => /Bug reports/.test(await text(C, '.adm-nav-group[aria-label="Support"]').catch(() => '')))
  && !(await C.$('.adm-nav [data-v="admin-stats"]')) && !(await C.$('.adm-nav [data-v="admin-help"]')));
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
check('and says so', /2 tickets were changed/.test(await text(A, '.adm-main')));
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
await A.click('[data-act="bga-refresh"]');
await A.waitForSelector('#dk-rows .dk-r[data-id="VIT-DUP01"]');
await A.click('#dk-rows .dk-r[data-id="VIT-DUP01"] .dk-ti');
await A.waitForSelector('#bga-link-VIT-DUP01');
await until(async () => A.$eval('#bga-link-VIT-DUP01', (s, id) => [...s.options].some(o => o.value === id), bugId));
await A.selectOption('#bga-link-VIT-DUP01', bugId);
await A.click('[data-act="bga-link"][data-id="VIT-DUP01"]');
check('a duplicate links to the same known bug', await until(async () => (await bugs()).some(d => d.id === 'VIT-DUP01' && d.fields.kid?.stringValue === bugId && d.fields.st.stringValue === 'seen')));

await A.waitForSelector(rowSel);
await A.click(rowSel + ' .dk-ti');
await A.waitForSelector('.dk-tk');
await A.click(`.dk-acts [data-act="dk-write"][data-st="fixed"][data-id="${bugId}"]`);
check('Resolve opens the reply with Fixed chosen and a resolution to pick', await until(async () => await A.$eval(`#dk-cst-${bugId}`, s => s.value).catch(() => '') === 'fixed' && !!(await A.$(`#dk-res-${bugId}`))));
await A.click(`[data-act="dk-send"][data-id="${bugId}"]`);
check('without a word to the player, it asks for one', await until(async () => /Tell the player what was done/.test(await text(A, '.adm-main'))) && (await bugs()).find(d => d.id === bugId).fields.st.stringValue === 'seen');
await A.fill(`#dk-cx-${bugId}`, 'Fixed in today’s update. Thank you!');
await A.selectOption(`#dk-res-${bugId}`, 'fixed');
await A.click(`[data-act="dk-send"][data-id="${bugId}"]`);
check('marking it fixed says so', await until(async () => /“The map stays blank” is now marked Fixed, with your reply/.test(await text(A, '.adm-main'))));
check('with its resolution kept for the staff', await until(async () => (await staffDoc()).res?.stringValue === 'fixed' && (await logOf()).some(e => e.x === 'set the resolution: Fixed')));
check('the report leaves the open list', await until(async () => !(await A.$(rowSel))) && /Bug reports(?! 1)/.test(await text(A, '.adm-nav-group[aria-label="World"]')));
await A.click('[data-act="dk-view"][data-v="fixed"]');
check('and shows under Recently fixed with the note', await until(async () => !!(await A.$(rowSel))) && /Fixed/.test(await text(A, '.dk-tk .dk-pills')) && (await text(A, '.dk-pnote')) === 'Fixed in today’s update. Thank you!');
list = await bugs();
check('the state, note and admin are stored', list.find(d => d.id === bugId).fields.st.stringValue === 'fixed' && /today’s update/.test(list.find(d => d.id === bugId).fields.note.stringValue) && list.find(d => d.id === bugId).fields.uby.stringValue === uidA);
check('fixing the issue updates its duplicate and sends its reporter a letter', list.some(d => d.id === 'VIT-DUP01' && d.fields.st.stringValue === 'fixed') && (await restListAdmin(`bugLetters/${uidB}/items`)).some(d => d.fields.report.stringValue === 'VIT-DUP01' && d.fields.st?.stringValue === 'fixed'));
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/bugs/VIT-DUP01`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
await A.setViewportSize({ width: 820, height: 900 });
check('on a narrow screen the open ticket takes the table’s place, with a way back', await until(async () => await A.$eval('.dk-list', e => getComputedStyle(e).display === 'none') && await A.$eval('.dk-back', e => getComputedStyle(e).display !== 'none')));
await A.click('.dk-back');
check('and back is the table', await until(async () => !(await A.$('.dk-pane')) && await A.$eval('.dk-list', e => getComputedStyle(e).display !== 'none')));
const wideA = await A.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check('the desk fits without sideways scrolling', wideA <= 1, wideA + ' px too wide');
await A.setViewportSize({ width: 1280, height: 900 });

// the player is told on their next visit (one that opens on Report a bug shows it there instead), and reads the note
await nav(B, 'nation');
await B.reload(); await ready(B);
check('the player is told the report is fixed', await until(async () => /Your bug report “The map stays blank” is now marked Fixed/.test(await toasts(B)), 15000));
await nav(B, 'bugs');
check('their page shows Fixed and the team’s note', await until(async () => /Fixed VIT-[A-Z0-9]{5} · The map stays blank/.test(await text(B, '.bg-mine')) && /The Edictum team.*Fixed in today’s update/.test(await text(B, '.bg-mine'))));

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
