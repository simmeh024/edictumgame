// End-to-end tests of the built site on the Firebase emulators:
//   python3 build.py
//   npx firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/e2e.mjs"
// Covers: two players sharing a region and its message board, a player in another region (not
// downloaded, but counted and listed on the World page), reloads, the security rules as the game
// meets them, battles rolled by the referee (functions/index.js) and its seals checked by other players,
// admin moderation, region steering when a region is full, browser-only mode when Firebase is blocked,
// keeping a founding draft across a region switch, the front page (its first paint, sample edict, region
// counts and Found buttons), and Google sign-in (linking, switching, signing out) with the Auth emulator's
// stand-in for Google.
import path from 'node:path';
import {
  BASE, OUT, register, check, finish, sleep, until, player, open, ready, found, establish, nav, czSection, text, sideName, localNation,
  restGet, restList, restListAdmin, accountExists, restPatch, nationDoc, clearEmulators, setClaims, googlePopup, openAccount, errors, FS_HOST, PROJECT, regionTab, fieldsText, clickPast, passStudio, savePassStudio, closePassStudio } from './lib.mjs';
import { traceInit, hitDiag } from './hit-diag.mjs';

await clearEmulators();
const t0 = Date.now();

/* ── 1. two players in one region ───────────────────────────────────────── */
const A = await player('A');
const uidA = await open(A);
check('A gets an anonymous account at once', typeof uidA === 'string' && uidA.length > 10, uidA);
await found(A, 'Aldoria');
await until(()=>nationDoc(uidA));await register(A,{old:true});
const docA = await until(() => nationDoc(uidA));
check('A’s nation is saved to nations/<uid> in the stored shape, deflated (v 2, z), with the headline numbers the rules bound and the save stamps of its private halves (xt, pt)', docA && docA.v === 2 && docA.name === 'Aldoria' && docA.rec && docA.rec.name === 'Aldoria' && docA.keys.join() === 'army,cl,mv,name,permit,pop,pt,reg,rev,ts,updatedAt,v,xt,z', docA && docA.keys.join());
const xA = await until(async () => { const r = await restGet('nationx/' + uidA); return r.status === 200 ? r.body.fields : null; });
const xrec = xA && xA.j ? JSON.parse(xA.j.stringValue) : {};
check('its private half is saved to nationx/<uid>, and the shared half leaves it out', xA && Object.keys(xA).sort().join() === 'j,t,ts' && Array.isArray(xrec.inbox) && typeof xrec.issueClock === 'number'
  && docA && docA.shared && !('inbox' in docA.shared) && !('issueClock' in docA.shared) && !('tly' in docA.shared), xA && Object.keys(xA).join());
const sumA = await restGet('summaries/' + uidA);
check('its summary is saved beside it', sumA.status === 200 && sumA.body.fields.name.stringValue === 'Aldoria' && sumA.body.fields.reg.stringValue === 'meridian');
check('a nation with no Moon, Mars or belt data has no space record', (await restGet('space/' + uidA)).status === 404);
check('the mode line says the region is connected', /Connected to/.test(await text(A, '.mode.world')));

const B = await player('B');
const uidB = await open(B);
await found(B, 'Borvia');
await until(()=>nationDoc(uidB));await register(B,{old:true});
check('B is a different player', uidB && uidB !== uidA);
await nav(A, 'region'); await nav(B, 'region');
const regionA = await until(async () => { const t = await text(A, '.tbl'); return /Aldoria/.test(t) && /Borvia/.test(t) ? t : ''; });
const regionB = await until(async () => { const t = await text(B, '.tbl'); return /Aldoria/.test(t) && /Borvia/.test(t) ? t : ''; });
check('A’s Region page lists both nations', !!regionA);
check('B’s Region page lists both nations', !!regionB);

/* ── 2. the region message board ────────────────────────────────────────── */
await regionTab(A, 'board');
/* once on CI (23 December 2026) the field stayed hidden for the whole 30 s, just after the Delegate's letter had opened.
   Neither that letter nor a page redrawn during the click did it in 360 tries, so say what the page shows next time */
await A.fill('#rmb-text', 'Greetings from Aldoria').catch(async e => {
  console.log('the board has no field to write in: ' + JSON.stringify(await A.evaluate(() => ({ view: G.S.view, hash: location.hash, tab: document.getElementById('rgn')?.dataset.tab, on: [...document.querySelectorAll('.rgn-tab.on')].map(x => x.id),
    dialogs: [...document.querySelectorAll('dialog[open],[aria-modal="true"]')].map(x => x.id || x.className), above: (() => { const out = []; for (let el = document.getElementById('rmb-text'); el; el = el.parentElement) if (getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility !== 'visible') out.push(el.id || el.className); return out; })() }))));
  throw e;
});
/* founding earns achievements, whose toast sits over the board's Post button until it is dismissed (CI group 1,
   8 December 2026: "2 achievements earned" intercepted the click for the whole 30 s) */
/* Post, pressed; and pressed again, saying so, when the press did nothing: a window that opens while the button is down (the
   Delegate's letter) takes it, and the text stays in the box, as it does for a player (CI, 24 December 2026: A's first post
   was never sent, and five checks failed for it) */
const pressPost = async p => {
  await p.evaluate(() => { if (window.__sent === undefined) { window.__sent = 0; addEventListener('submit', e => { if (e.target.id === 'rmb-form') window.__sent++; }, true); } });
  for (let i = 0, n = await p.evaluate(() => window.__sent); ; i++) {
    await clickPast(p, '#rmb-form button[type="submit"]');
    if (await p.evaluate(() => window.__sent) > n) return;
    console.log('the press on Post did nothing: ' + JSON.stringify(await p.evaluate(() => ({ box: document.getElementById('rmb-text')?.value, windows: [...document.querySelectorAll('dialog[open]')].map(d => d.id || d.className) }))));
    if (i >= 2) throw new Error('three presses on Post did nothing');
  }
};
await pressPost(A);
check('B sees A’s post on the board', await until(async () => /Greetings from Aldoria/.test(await text(B, '.posts'))));
const postsM = await restList('boards/meridian/posts');
check('the post is its own document in boards/meridian/posts', postsM.some(p => p.fields.a.stringValue === uidA && p.fields.x.stringValue === 'Greetings from Aldoria' && p.fields.t.timestampValue));
/* B and the database can see the post before A's page has its answer: until then the board is busy sending, and a
   second Post is let go without a word (CI group 1, 12 December 2026: the second click came moments after the server
   finished, and no toast came in 40 s). The 20 seconds start with that answer, and "Say hi" is ticked just after it. */
await until(() => A.evaluate(() => (G.S.nation.tut?.lc || []).includes('rmb')), 15000);
await A.fill('#rmb-text', 'Too soon');
await pressPost(A);
/* what the player is being told: the toast on screen and those queued behind it (G.PT().toasts(): the one showing and the
   queue). Toasts show one at a time, several seconds each, so a message can wait behind founding's and a battle's for
   longer than a check's patience; it counts once it is on its way (CI, 22 Nov 2026: the board's "every 20 seconds" toast
   was still queued after 40 s). */
const toasts = p => p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).concat(window.G && typeof G.PT === 'function' ? G.PT().toasts() : []).join(' | '));
// toasts show one at a time, and founding queued several: allow for the queue
check('a second post within 20 seconds waits, and the player is told', await until(async () => /every 20 seconds/.test(await toasts(A)), 40000) && (await A.inputValue('#rmb-text')) === 'Too soon');
await A.fill('#rmb-text', '');
check('the post ticks “Say hi” in the ledger of ambitions, kept in the saved record', await until(async () => await A.evaluate(() => (G.S.nation.tut?.lc || []).includes('rmb')) && ((await localNation(A))?.tut?.lc || []).includes('rmb')));

// the decisions page is called Edicts, at #edicts; an old #issues link still opens it
await nav(A, 'issues');
check('the Edicts page is at #edicts', /#edicts$/.test(A.url()) && (await text(A, 'main h1, .vh h1')) === 'Edicts' && (await A.$$eval('.issue-list .issue-card', l => l.map(c => [c.querySelector('.issue-title').textContent, c.querySelector('.form-code').textContent]))).every(([t, at]) => t && /just now|\d+ (min|h) ago/.test(at)) && await A.$$eval('.issue-list .issue-card', l => l.length) >= 2);
await A.goto(BASE + '/#issues'); await ready(A);
check('an old #issues link opens it too', await until(async () => (await text(A, '.vh h1')) === 'Edicts'));

/* ── 2b. other regions are not downloaded, but are counted and listed ──── */
const R = await player('R');
await open(R);
await R.evaluate(() => localStorage.setItem('statehood.region', 'frostmarch'));
await R.reload(); const uidR = await ready(R);
await found(R, 'Frostia');
check('R founds in the Frostmarch', await until(async () => ((await nationDoc(uidR)) || {}).reg === 'frostmarch'));
await nav(A, 'region');
await sleep(1500);
check('A’s region does not list a nation of another region', !/Frostia/.test(await text(A, '.tbl')) && /Borvia/.test(await text(A, '.tbl')));
await nav(A, 'world');
const frostCard = await until(async () => { const t = await text(A, '.wr-card:has([data-id="frostmarch"]) .wr-meta'); return /1 player/.test(t) ? t : ''; }, 10000);
check('the World page counts the Frostmarch’s player', !!frostCard, frostCard);
await A.click('[data-act="wr-sel"][data-id="frostmarch"]');
check('and lists it when the region is opened', await until(async () => /Player nations: Frostia/.test(await text(A, '.wr-detail'))));
await nav(R, 'region');
await regionTab(R, 'board');
check('R’s board is the Frostmarch’s, without Meridian’s posts', !/Greetings from Aldoria/.test(await text(R, '.posts')));

/* ── 3. reloads ─────────────────────────────────────────────────────────── */
await A.reload(); const uidA2 = await ready(A);
check('a reload keeps the same account', uidA2 === uidA);
check('a reload keeps the nation', await until(async () => (await sideName(A)) === 'Aldoria'));
await A.evaluate(() => localStorage.removeItem('statehood.nation.v1'));
await A.reload(); await ready(A);
check('with this browser’s copy gone, the nation comes back from Firestore', await until(async () => (await sideName(A)) === 'Aldoria', 10000));

/* ── 4. the rules, as the game meets them ───────────────────────────────── */
const tryWrite = (p, path, data) => p.evaluate(async ([path, data]) => {
  const db = await window.claude.use('db');
  try { await db.doc(path).set(data); return 'ok'; } catch (e) { return e.code; }
}, [path, data]);
const tryDo = (p, fn, arg) => p.evaluate(async ([fn, arg]) => {
  const db = await window.claude.use('db');
  try { await (new Function('db', 'arg', 'return (' + fn + ')(db, arg)'))(db, arg); return 'ok'; } catch (e) { return e.code; }
}, [fn.toString(), arg]);
check('A cannot write B’s nation (code not_granted)', (await tryWrite(A, 'nations/' + uidB, { name: 'Stolen', s: {} })) === 'not_granted');
check('A cannot post to another region’s board (code not_granted)', (await tryDo(A, (db, reg) => db.post(reg, 'Hello, Frostmarch'), 'frostmarch')) === 'not_granted');
const pidA = (postsM.find(p => p.fields.a.stringValue === uidA) || {}).id;
check('B cannot delete A’s post (code not_granted)', !!pidA && (await tryDo(B, (db, path) => db.doc(path).delete(), 'boards/meridian/posts/' + pidA)) === 'not_granted');
check('the old board format is closed (code not_granted)', (await tryWrite(A, 'rmb/' + uidA, { posts: [] })) === 'not_granted');
const anonRead = await restGet('nations/' + uidB);
check('a visitor who is not signed in can read a nation', anonRead.status === 200);
check('a visitor who is not signed in cannot write one', (await restPatch('nations/' + uidB, { name: { stringValue: 'x' } })) === 403);
check('B’s nation is unchanged', (await nationDoc(uidB)).name === 'Borvia');

/* ── 5. an admin moderates the board ────────────────────────────────────── */
await regionTab(B, 'board');
await B.fill('#rmb-text', 'A rude remark from Borvia');
await B.click('#rmb-form button[type="submit"]');
await until(async () => /rude remark/.test(await text(A, '.posts')));
check('before the claim, A has no Remove button on B’s post', !(await A.$(`.posts [data-act="del-post"][data-a="${uidB}"]`)));
check('before the claim, no player has the Admin pill', !(await A.$('.adm-pill')) && !(await B.$('.adm-pill')));
check('the admin claim is set (Auth emulator)', (await setClaims(uidA, { admin: true })) === 200);
await A.reload(); await ready(A); // the game asks for a fresh token on load, so no sign-out is needed
check('user.isOwner() is true with the claim', await A.evaluate(() => window.claude.use('user').then(u => u.isOwner())));
check('the admin has a purple Admin pill beside the nation’s name', await until(async () => (await text(A, '.side-who .adm-pill')) === 'Admin'));
check('other players still do not', !(await B.$('.adm-pill')));
await A.click('.side-who .adm-pill');
check('the pill opens the admin portal at #admin', await until(async () => !!(await A.$('.adm')) && (await A.evaluate(() => location.hash)) === '#admin'));
/* each figure goes on the page as it comes in (26 Dec 2026), so what is read is waited for */
const admText = await until(async () => { const t = await text(A, '.adm'); return /active in the last \d+ days/.test(t) && /Aldoria/.test(t) && /Borvia/.test(t) ? t : ''; }, 15000);
check('it shows the player count, the regions and the largest nations', !!admText && /Meridian Reach/.test(admText) && /Aldoria/.test(admText) && /Borvia/.test(admText), (admText.match(/Players\s*(\d[\d,]*) active in the last \d+ days/) || [])[0]);
check('it counts the players in Meridian and the Frostmarch', await until(() => A.evaluate(() => { const row = n => [...document.querySelectorAll('.adm tbody tr')].find(r => r.cells[0].textContent === n); const a = row('Meridian Reach'), f = row('Frostmarch'); return !!a && Number(a.cells[1].textContent) >= 2 && !!f && Number(f.cells[1].textContent) >= 1; }), 15000));
check('admin navigation is grouped by job: Today, the Ambassador’s desk (18 Dec 2026), Players, Moderation, Support, Numbers, Events, World, Publishing, Health and System', (await A.$$eval('.adm-nav-group', s => s.map(x => x.getAttribute('aria-label')))).join('|') === 'Today|Ambassador’s desk|Players|Moderation|Support|Numbers|Events|World|Publishing|Health|System');
check('the desktop admin menu sits to the left of its content', await A.evaluate(() => {
  const s = document.querySelector('.adm-sidebar').getBoundingClientRect(), m = document.querySelector('.adm-main').getBoundingClientRect();
  return s.width >= 200 && s.right < m.left && Math.abs(s.top - m.top) < 10;
}));
check('the admin menu hugs the left edge and every link has an icon of its own', await A.evaluate(() => {
  /* one icon a page: Bug reports, there twice (Today and Support), wears the same one both times */
  const by = new Map();for (const a of document.querySelectorAll('.adm-nav a')) by.set(a.dataset.v, a.querySelector('.adm-nav-ic svg') && a.querySelector('.adm-nav-ic').innerHTML);
  const ics = [...by.values()];
  return document.querySelector('.adm-sidebar').getBoundingClientRect().left < 40 && by.size >= 30 && ics.every(Boolean) && new Set(ics).size === ics.length;
}));
for (const [view, title] of [['admin-regions','Regions'],['admin-reports','Reports'],['admin-hidden','Hidden nations'],['admin-bans','Banned players'],['admin-sus','Suspicious nations'],['admin-help','Help queries']]) {
  await A.click(`.adm-nav [data-v="${view}"]`);
  check('the sidebar opens ' + title, await until(async () => await text(A, '.adm-main h1') === title && !!await A.$(`.adm-nav [data-v="${view}"][aria-current="page"]`) && new URL(A.url()).hash === '#' + view));
}
await A.click('.adm-nav [data-v="admin-reports"]');
await A.reload(); await ready(A);
check('a direct admin page survives reloading', await until(async () => await text(A, '.adm-main h1') === 'Reports'));
await A.click('.adm-nav [data-v="admin-regions"]');
await A.goBack();
check('browser Back restores the previous admin page', await until(async () => await text(A, '.adm-main h1') === 'Reports'));
await A.goForward();
check('browser Forward restores the next admin page', await until(async () => await text(A, '.adm-main h1') === 'Regions'));
await A.waitForSelector('.adm-main .tbl tbody tr');
await A.screenshot({ path: OUT + '/admin-sidebar-desktop.png', fullPage: true });
await A.setViewportSize({ width: 390, height: 844 });
check('on a phone the content fits and the drawer starts closed', await until(async () => await A.evaluate(() => !document.querySelector('#adm-menu').open && document.documentElement.scrollWidth <= innerWidth)));
await A.click('[data-act="adm-menu-open"]');
check('the phone menu opens as a modal drawer on the left', await A.evaluate(() => {
  const d = document.querySelector('#adm-menu'), r = d.getBoundingClientRect();
  return d.matches(':modal') && r.left === 0 && r.width <= innerWidth && d.getAttribute('role') === 'dialog';
}));
await A.screenshot({ path: OUT + '/admin-sidebar-phone.png' });
await A.evaluate(() => G.render());
check('a background redraw keeps the phone menu open', await A.evaluate(() => document.querySelector('#adm-menu').matches(':modal')));
await A.keyboard.press('Escape');
check('Escape closes the drawer and restores focus to its button', await until(async () => await A.evaluate(() => !document.querySelector('#adm-menu').open && document.activeElement.dataset.act === 'adm-menu-open')));
await A.evaluate(() => G.render());
check('a redraw after dismissal keeps the drawer closed and focus on its button', await A.evaluate(() => !document.querySelector('#adm-menu').open && document.activeElement.dataset.act === 'adm-menu-open'));
await A.click('[data-act="adm-menu-open"]');
await A.click('.adm-nav [data-v="admin-help"]');
check('choosing a phone menu item opens its page and closes the drawer', await until(async () => await text(A, '.adm-main h1') === 'Help queries' && !await A.evaluate(() => document.querySelector('#adm-menu').open)));
await A.click('[data-act="adm-menu-open"]');
await A.click('[data-act="adm-menu-close"]');
check('the close button dismisses the phone menu', !await A.evaluate(() => document.querySelector('#adm-menu').open));
await A.click('[data-act="adm-menu-open"]');
await A.setViewportSize({ width: 1280, height: 900 });
check('resizing to desktop restores the sidebar without a modal overlay', await until(async () => await A.evaluate(() => { const m = document.querySelector('#adm-menu'); return !m.open && m.getBoundingClientRect().width > 100 && getComputedStyle(m).display === 'flex' && m.getAttribute('role') === 'complementary'; })));
await A.click('[data-act="admin-close"]');
check('Back to the game returns to the nation page', await until(async () => !!(await A.$('.layout')) && !(await A.$('.adm'))));
await nav(A, 'region');
await regionTab(A, 'board');
const del = await until(() => A.$(`.posts [data-act="del-post"][data-a="${uidB}"]`));
check('the admin sees Remove on B’s post', !!del);
if (del) await del.click();
check('Remove asks first, and the post stays until the answer', await until(async () => /Remove this message by Borvia\?/.test(await text(A, '.posts .adm-ask'))) && (await sleep(600), (await restList('boards/meridian/posts')).some(p => /rude remark/.test(p.fields.x.stringValue))));
await A.click('.posts [data-act="del-post-no"]');
check('Keep it closes the question', await until(async () => !await A.$('.posts .adm-ask')));
await A.click(`.posts [data-act="del-post"][data-a="${uidB}"]`); await A.click(`.posts [data-act="del-post-yes"][data-a="${uidB}"]`);
/* the first answer of the staff's function may have to wait for the emulator to start it: past 8 s on a busy machine (23 Dec 2026) */
check('the admin deleted B’s post document', await until(async () => !(await restList('boards/meridian/posts')).some(p => /rude remark/.test(p.fields.x.stringValue)), 20000));
check('B no longer sees the removed post', await until(async () => !/rude remark/.test(await text(B, '.posts'))));
check('B still sees A’s post', /Greetings from Aldoria/.test(await text(B, '.posts')));
await B.goto(BASE + '/#admin'); await ready(B);
check('#admin shows a non-admin the game, not the portal', await until(async () => !!(await B.$('.layout')) && !(await B.$('.adm'))));
for (const view of ['admin-regions','admin-reports','admin-hidden','admin-bans']) {
  await B.goto(BASE + '/#' + view); await ready(B);
  check('a non-admin cannot open #' + view, await until(async () => !!await B.$('.layout') && !await B.$('.adm')));
}

/* ── 5b. reports, and hiding a nation ──────────────────────────────────── */
const M = await player('M');
const uidM = await open(M);
await found(M, 'Spamland');
await nav(M, 'region');
await register(M);
await regionTab(M, 'board');
await M.fill('#rmb-text', 'Buy cheap gold at spam.example');
await M.click('#rmb-form button[type="submit"]');
await nav(B, 'region');
await regionTab(B, 'board');
const repBtn = await until(() => B.$(`.posts [data-act="report-post"][data-a="${uidM}"]`));
check('players see Report on other players’ posts, not on their own', !!repBtn && !(await B.$(`.posts [data-act="report-post"][data-a="${uidB}"]`)));
await B.click(`.posts [data-act="report-post"][data-a="${uidM}"]`);
await B.waitForSelector('dialog.ed-dlg[open] [data-ed="report-yes"]');
check('the report dialog quotes the post', /Buy cheap gold/.test(await text(B, 'dialog.ed-dlg .ed-quote')));
await B.check('input[name="ed-reason"][value="spam"]');
await B.fill('#ed-note', 'Advertising');
await B.click('[data-ed="report-yes"]');
check('the report is sent, and the player thanked', await until(async () => /with the moderators/.test(await toasts(B))));
const reps1 = await until(async () => { const l = await restListAdmin('reports'); return l.length ? l : null; });
check('the report keeps what was reported, and why', !!reps1 && reps1[0].fields.kind.stringValue === 'post' && reps1[0].fields.target.stringValue === uidM && /Buy cheap gold/.test(reps1[0].fields.x.stringValue) && reps1[0].fields.reason.stringValue === 'spam' && reps1[0].fields.note.stringValue === 'Advertising');
check('players cannot read reports', (await restGet('reports')).status === 403);
await regionTab(B); await B.click(`.tbl [data-act="visit"][data-id="${uidM}"]`);
await B.waitForSelector('[data-act="report-nation"]');
await B.click('[data-act="report-nation"]');
await B.waitForSelector('dialog.ed-dlg[open] [data-ed="report-yes"]');
await B.click('[data-ed="report-yes"]');
check('a second report within 30 seconds is refused, with the reason', await until(async () => /every 30 seconds/.test(await text(B, '.ed-msg'))));
await B.keyboard.press('Escape');
const N = await player('N');
const uidN = await open(N);
await found(N, 'Nettleton');
await nav(N, 'region'); await regionTab(N);
await until(() => N.$(`.tbl [data-act="visit"][data-id="${uidM}"]`)); await N.click(`.tbl [data-act="visit"][data-id="${uidM}"]`);
await N.click('[data-act="report-nation"]');
await N.waitForSelector('dialog.ed-dlg[open] [data-ed="report-yes"]');
check('a nation report starts at the nation’s name', await N.isChecked('input[name="ed-reason"][value="name"]'));
await N.click('[data-ed="report-yes"]');
await until(async () => (await restListAdmin('reports')).length === 2);
// the admin deals with the tickets from the portal, opened with the pill
await A.click('.side-who .adm-pill');
await A.click('.adm-nav [data-v="admin"]');   /* the portal opens on the last page used; the queue is on the Overview */
const repList = await until(async () => { const t = await text(A, '.adm-reps'); return /Spamland/.test(t) && /Buy cheap gold/.test(t) ? t : ''; }, 15000);
check('the portal’s ticket queue lists both reports, with what was reported', !!repList, repList ? '' : (await text(A, '.adm')).replace(/\s+/g, ' ').slice(0, 600));
await A.click('.adm-rep:has(.adm-quote) [data-act="adm-delpost"]');
check('Remove the post asks first, and nothing is removed yet', await until(async () => /Remove this post by/.test(await text(A, '.adm-rep .adm-ask'))) && (await sleep(600), (await restList('boards/meridian/posts')).some(p => /cheap gold/.test(p.fields.x.stringValue))));
await A.click('.adm-rep [data-act="adm-delpost-yes"]');
check('Remove the post deletes it and closes its ticket', await until(async () => !(await restList('boards/meridian/posts')).some(p => /cheap gold/.test(p.fields.x.stringValue)) && (await restListAdmin('reports')).length === 1));
check('the other players no longer see the post', await until(async () => !/cheap gold/.test(await text(B, '.posts'))));
await A.click('.adm-rep [data-act="adm-hide"]');
check('Hide the nation asks first, and hides nothing yet', await until(async () => /Hide (.* )?Spamland from the other players\?/.test(await text(A, '.adm-rep .adm-ask'))) && (await sleep(600), (await restGet('mod/' + uidM)).status === 404));
await A.click('.adm-rep [data-act="adm-hide-yes"]');
check('Hide the nation records it in mod/<uid>, readable by all', await until(async () => (await restGet('mod/' + uidM)).status === 200));
await nav(B, 'region');
check('a hidden nation leaves the other players’ region', await until(async () => !/Spamland/.test(await text(B, '.tbl')) && /Aldoria/.test(await text(B, '.tbl'))));
await M.reload(); await ready(M);
check('its owner still plays it, and is told why', await until(async () => (await sideName(M)) === 'Spamland' && /moderator has hidden Spamland/.test(await toasts(M)), 15000));
check('the portal lists it under Hidden nations', await until(async () => !!(await A.$('[data-act="adm-unhide"]'))));
await A.click('[data-act="adm-unhide"]');
check('Unhide brings it back', await until(async () => (await restGet('mod/' + uidM)).status === 404) && await until(async () => /Spamland/.test(await text(B, '.tbl'))));

// a third report, and the admin bans the player behind Spamland
const O = await player('O');
await open(O);
await found(O, 'Ostrava');
await nav(O, 'region'); await regionTab(O);
await until(() => O.$(`.tbl [data-act="visit"][data-id="${uidM}"]`)); await O.click(`.tbl [data-act="visit"][data-id="${uidM}"]`);
await O.click('[data-act="report-nation"]');
await O.waitForSelector('dialog.ed-dlg[open] [data-ed="report-yes"]');
await O.check('input[name="ed-reason"][value="cheating"]');
await O.click('[data-ed="report-yes"]');
await until(async () => (await restListAdmin('reports')).length === 1);
await A.click('[data-act="admin-refresh"]');
await A.locator('.adm-rep [data-act="adm-ban"]').first().click();
check('banning asks to confirm first, and says what happens', await until(async () => /can no longer play/.test(await text(A, '.adm-ask'))) && !(await restGet('bans/' + uidM).then(r => r.status === 200)));
await A.click('[data-act="adm-ban-yes"]');
check('Ban removes the nation and its records, and closes its tickets', await until(async () => (await restGet('nations/' + uidM)).status === 404 && (await restGet('nationx/' + uidM)).status === 404 && (await restGet('summaries/' + uidM)).status === 404 && (await restListAdmin('reports')).length === 0, 15000));
check('the ban is recorded in bans/<uid>, not readable by strangers', (await restListAdmin('bans')).some(b => b.id === uidM) && (await restGet('bans/' + uidM)).status === 403);
check('the portal lists the banned player', await until(async () => !!(await A.$(`[data-act="adm-unban"][data-id="${uidM}"]`))));
await M.reload(); await ready(M);
check('the banned player’s browser drops the nation, and they are told', await until(async () => !!(await M.$('#d-name')) && /banned/.test(await toasts(M)), 15000));
await M.fill('#d-name', 'Spamland Reborn'); await M.click('#found-btn');
check('and they cannot found a new nation', await until(async () => /This account is banned/.test(await text(M, 'form .err'))) && !(await M.$('.layout')));
await A.click(`[data-act="adm-unban"][data-id="${uidM}"]`);
check('Unban lifts it', await until(async () => !(await restListAdmin('bans')).some(b => b.id === uidM)));

// a ticket the admin simply closes
const P = await player('P');
await open(P);
await found(P, 'Pellmell');
await nav(P, 'region'); await regionTab(P);
await until(() => P.$(`.tbl [data-act="visit"][data-id="${uidB}"]`)); await P.click(`.tbl [data-act="visit"][data-id="${uidB}"]`);
await P.click('[data-act="report-nation"]');
await P.waitForSelector('dialog.ed-dlg[open] [data-ed="report-yes"]');
await P.click('[data-ed="report-yes"]');
await until(async () => (await restListAdmin('reports')).length === 1);
await A.click('[data-act="admin-refresh"]');
await A.locator('.adm-rep [data-act="adm-close"]').first().click();
check('Close ticket closes it and leaves the nation alone', await until(async () => (await restListAdmin('reports')).length === 0) && (await restGet('nations/' + uidB)).status === 200);
await A.click('[data-act="admin-close"]');
await O.ctx.close(); await P.ctx.close();

/* ── 5b2. support tickets, and the admin's Help queries page ───────────── */
await nav(N, 'help');
await N.locator('#sup-box [data-act="sup-new"]').first().click();
await N.waitForSelector('dialog.ed-dlg[open] [data-ed="support-yes"]');
check('the Help page opens a support ticket form', /Create a support ticket/.test(await text(N, '#ed-dlg-h')));
await N.click('[data-ed="support-yes"]');
check('an empty ticket is refused, with the reason', await until(async () => /Write a few words/.test(await text(N, '.ed-msg'))));
await N.check('input[name="ed-topic"][value="account"]');
await N.fill('#ed-sup-x', 'My nation shrank overnight. Is that a bug?');
await N.fill('#ed-sup-mail', 'not-an-email');
await N.click('[data-ed="support-yes"]');
check('a malformed email address is refused', await until(async () => /does not look right/.test(await text(N, '.ed-msg'))));
await N.fill('#ed-sup-mail', 'nettleton@example.com');
await N.click('[data-ed="support-yes"]');
check('the ticket is sent, and the player told where the reply will appear', await until(async () => /reply will appear on the Help page, where you can write back/.test(await toasts(N))));
const tk = await until(async () => { const l = await restListAdmin('support'); return l.length ? l : null; });
const tf = tk && tk[0].fields;
check('the ticket keeps the player, nation, topic, text and email', !!tf && tf.by.stringValue === uidN && tf.name.stringValue === 'Nettleton' && tf.topic.stringValue === 'account' && /shrank overnight/.test(tf.x.stringValue) && tf.email.stringValue === 'nettleton@example.com' && tf.st.stringValue === 'open');
check('strangers cannot read support tickets', (await restGet('support')).status === 403);
check('the Help page lists it as waiting for the team', await until(async () => { const t = await text(N, '#sup-box .sup-list'); return /Waiting for the team/i.test(t) && /shrank overnight/.test(t); }));
await N.click('#sup-box [data-act="sup-new"]');
await N.waitForSelector('dialog.ed-dlg[open] [data-ed="support-yes"]');
await N.fill('#ed-sup-x', 'And another thing');
await N.click('[data-ed="support-yes"]');
check('a second ticket within a minute is refused, with the reason', await until(async () => /one ticket a minute/.test(await text(N, '.ed-msg'))));
await N.keyboard.press('Escape');
await A.click('.side-who .adm-pill');
await A.locator('.adm-nav [data-v="admin-help"]').first().click();
const hq = await until(async () => { const t = await text(A, '.adm-reps'); return /shrank overnight/.test(t) ? t : ''; }, 15000);
check('the admin portal has a Help queries page listing the ticket', !!hq && /#admin-help$/.test(A.url()) && /Nettleton/.test(hq) && /nettleton@example\.com/.test(hq), hq ? '' : (await text(A, '.adm')).slice(0, 400));
check('its tab shows how many wait for the team', /Help queries 1/.test(await text(A, '.adm-nav')));
const tkf = async () => ((await restListAdmin('support'))[0] || {}).fields || {};
const said = f => JSON.stringify((f.m && f.m.arrayValue && f.m.arrayValue.values) || []);
await A.click('[data-act="admh-reply"]');
check('an empty reply is refused', await until(async () => /Write a reply first/.test(await text(A, '.adm'))));
await A.fill('.admh-in', 'Nations shrink when their people leave. When did it happen?');
await A.click('[data-act="admh-reply"]');
check('Send reply keeps the ticket open, waiting for the player', await until(async () => {
  const f = await tkf();
  return f.st && f.st.stringValue === 'open' && f.w && f.w.stringValue === 'p' && /When did it happen/.test(said(f)) && !f.exp && !f.ct;
}));
check('the page moves it to Waiting for the player', await until(async () => { const t = await text(A, '.adm'); return /No help queries waiting for the team/.test(t) && /Waiting for the player 1/.test(t); }));
check('and its tab counts none to answer', await until(async () => !/Help queries \d/.test(await text(A, '.adm-nav'))));
await nav(N, 'nation');                                                      // on the Help page itself the reply simply shows
await N.reload(); await ready(N);
check('the player is told the team has replied', await until(async () => /replied to your support ticket/.test(await toasts(N)), 15000));
const helpBadge = () => N.evaluate(() => [...document.querySelectorAll('nav.nav [data-v="help"] .badge')].map(b => b.textContent).join(''));
check('the Help menu item counts the unread reply', await until(async () => (await helpBadge()) === '1'));
await nav(N, 'help');
check('the reply shows on the Help page, marked new, with a box to write back', await until(async () => {
  const t = await text(N, '#sup-box .sup-list'); return /The team replied/i.test(t) && /When did it happen/.test(t) && /New/.test(t);
}) && !!(await N.$('#sup-box .sup-in')));
await N.click('#sup-box [data-act="sup-send"]');
check('an empty reply from the player is refused', await until(async () => /Write your reply first/.test(await text(N, '#sup-box'))));
await N.fill('#sup-box .sup-in', 'Last night, after the harvest edict.');
await N.click('#sup-box [data-act="sup-send"]');
check('the player writes back, and the ticket waits for the team again', await until(async () => /Sent\. The team will reply here/.test(await text(N, '#sup-box')) && /Waiting for the team/i.test(await text(N, '#sup-box .sup-list'))));
check('their reply is kept in the ticket, the team’s turn', await until(async () => { const f = await tkf(); return /after the harvest/.test(said(f)) && !f.w && f.st.stringValue === 'open'; }));
check('and the menu badge has gone', (await helpBadge()) === '');
await A.click('[data-act="admh-refresh"]');
check('the admin finds it under To answer again, with the whole conversation', await until(async () => { const t = await text(A, '.adm'); return /To answer 1/.test(t) && /after the harvest/.test(t) && /When did it happen/.test(t); }));
await A.fill('.admh-in', 'That edict moves people to the farms. See Migration on the Help page.');
await A.click('[data-act="admh-answer"]');
check('Send and close closes the ticket, with the reply and an expiry', await until(async () => {
  const f = await tkf();
  return f.st && f.st.stringValue === 'closed' && /Migration/.test(said(f)) && !!(f.exp && f.exp.timestampValue) && f.rby.stringValue === uidA && !f.w;
}));
check('the page moves it to Recently closed, where it can be reopened', await until(async () => { const t = await text(A, '.adm'); return /No help queries waiting for the team/.test(t) && /closed .* by the team/.test(t) && !!(await A.$('[data-act="admh-reopen"]')); }));
await nav(N, 'nation');
await N.reload(); await ready(N);
check('the player is told again', await until(async () => /replied to your support ticket/.test(await toasts(N)), 15000));
await nav(N, 'help');
check('and reads the whole conversation, closed', await until(async () => { const t = await text(N, '#sup-box .sup-list'); return /Closed/.test(t) && /Migration/.test(t) && /after the harvest/.test(t) && /The team closed this ticket/.test(t); }));
await N.click('#sup-box [data-act="sup-more"]');
await N.fill('#sup-box .sup-in', 'Thanks! Can I stop it happening again?');
await N.click('#sup-box [data-act="sup-send"]');
check('writing in a closed ticket opens it again', await until(async () => /open again/.test(await text(N, '#sup-box')) && (await tkf()).st.stringValue === 'open'));
await N.click('#sup-box [data-act="sup-close"]');
check('the player closes it themself', await until(async () => { const f = await tkf(); return f.st.stringValue === 'closed' && f.rby.stringValue === uidN; }) && await until(async () => /You closed this ticket/.test(await text(N, '#sup-box'))));
await A.click('[data-act="admh-refresh"]');
check('the admin sees who closed it', await until(async () => /by the player/.test(await text(A, '.adm'))));
check('the player’s ticket was emailed the team’s replies, from support@, with its reference', await until(async () => {
  const l = (await restListAdmin('mailOutbox')).filter(d => d.fields.to && d.fields.to.stringValue === 'nettleton@example.com');
  return l.length >= 2 && l.every(d => d.fields.from.stringValue === 'Edictum Support <support@edictumgame.com>' && /^Your Edictum support ticket \[#[A-HJ-NP-Z2-9]{6}\]$/.test(d.fields.subject.stringValue));
}));

/* ── 5b3. the Inbox: email to support@ and privacy@ (functions/mail-in.js files it; test/mail-in-flow.test.mjs) ── */
const mailT = { src: 's:mail', box: 's:privacy', email: 's:ana@example.org', name: 's:Ana López', subj: 's:Delete my data', topic: 's:privacy', x: 's:Please delete my nation and everything about me.',
  st: 's:open', ref: 's:K7Q2MX', eid: 's:e2e-mail-1', due: 'i:' + (Date.now() + 20 * 864e5) };
const fsVal = v => v.startsWith('s:') ? { stringValue: v.slice(2) } : { integerValue: v.slice(2) };
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/support/me2email1`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { ...Object.fromEntries(Object.entries(mailT).map(([k, v]) => [k, fsVal(v)])), t: { timestampValue: new Date().toISOString() }, lt: { timestampValue: new Date().toISOString() },
    mids: { arrayValue: { values: [{ stringValue: '<ana.1@mail.example>' }] } } } }) });
await A.click('[data-act="admh-refresh"]');
check('the admin portal has an Inbox under Support, counting the email to answer', await until(async () => /Inbox 1/.test(await text(A, '.adm-nav'))));
check('Help queries does not list emails', !/Delete my data/.test(await text(A, '.adm-main')));
await A.click('.adm-nav [data-v="admin-inbox"]');
const ibx = await until(async () => { const t = await text(A, '.adm-main'); return /Delete my data/.test(t) ? t : ''; }, 15000);
check('the Inbox lists the email as a privacy request with its sender, due date and reference', !!ibx && /#admin-inbox$/.test(A.url()) && /Privacy request/.test(ibx) && /Answer by/.test(ibx)
  && /Ana López <ana@example\.org>/.test(ibx) && /to privacy@edictumgame\.com/.test(ibx) && /#K7Q2MX/.test(ibx) && /Please delete my nation/.test(ibx), ibx ? ibx.slice(0, 300) : (await text(A, '.adm')).slice(0, 300));
check('and says whether mail comes in', await until(async () => /Not receiving mail yet|Receiving mail/.test(await text(A, '.admi-st'))));
await A.click('[data-act="admi-tab"][data-v="support"]');
check('the support@ filter hides it', await until(async () => !/Delete my data/.test(await text(A, '.adm-main'))));
await A.click('[data-act="admi-tab"][data-v="privacy"]');
await until(async () => /Delete my data/.test(await text(A, '.adm-main')));
await A.click('[data-act="admi-reply"]');
check('an empty email reply is refused', await until(async () => /Write a reply first/.test(await text(A, '.adm-main'))));
await A.fill('.admi-in', 'Which nation is yours? We will delete it within the week.');
await A.click('[data-act="admi-reply"]');
check('Send reply emails it from privacy@, threaded on the sender’s message, and keeps the ticket open', await until(async () => {
  const l = (await restListAdmin('mailOutbox')).find(d => d.fields.to && d.fields.to.stringValue === 'ana@example.org');
  return !!l && l.fields.from.stringValue === 'Edictum Privacy <privacy@edictumgame.com>' && l.fields.subject.stringValue === 'Re: Delete my data [#K7Q2MX]'
    && /Which nation is yours/.test(l.fields.text.stringValue) && /> Please delete my nation/.test(l.fields.text.stringValue);
}) && await until(async () => /emailed to ana@example\.org/.test(await text(A, '.adm-main')) && /Waiting for the sender 1/.test(await text(A, '.adm-main'))));
check('the sent reply is marked Emailed', /Emailed/.test(await text(A, '.admi-t')));
await A.click('[data-act="admi-del"]');
await A.click('[data-act="admi-del-yes"]');
check('Delete removes the email', await until(async () => !(await restListAdmin('support')).some(d => d.id === 'me2email1')) && await until(async () => /The email was deleted/.test(await text(A, '.adm-main'))));

/* ── 5b4. Act Now: Google Cloud's security notice to management@, in red for admins and moderators (functions/mail-in.js
   marks it; test/mail-in-flow.test.mjs; game/parts/js/2026-12-17-act-now.js) ── */
const actAt = new Date().toISOString(), sv = v => ({ stringValue: v });
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/support/me2act1`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { src: sv('mail'), box: sv('management'), topic: sv('management'), email: sv('cloudplatform-noreply@google.com'), name: sv('Google Cloud'),
    subj: sv('[Act Now] Update Cloud SQL clients before 8 January 2027'), x: sv('Hello Google Cloud customer,\nA security fix needs your action.'), st: sv('open'), ref: sv('ACT2NW'),
    eid: sv('e2e-act-1'), act: { booleanValue: true }, t: { timestampValue: actAt }, lt: { timestampValue: actAt } } }) });
await A.click('[data-act="admi-refresh"]');
const actSec = await until(async () => { const t = await text(A, '.act-sec'); return /Update Cloud SQL clients/.test(t) ? t : ''; }, 15000);
check('the Inbox puts the Act Now notice on top, with [!] and no reply box', !!actSec && /\[!\] Act Now/.test(actSec) && /cloudplatform-noreply@google\.com/.test(actSec)
  && !(await A.$('.act-card .admi-in')) && !!(await A.$('.act-card [data-act="admi-close"]')), actSec ? actSec.slice(0, 200) : (await text(A, '.adm-main')).slice(0, 200));
await A.screenshot({ path: path.join(OUT, 'act-now-inbox.png') }).catch(() => {});
check('the menu marks Inbox and Needs attention with [!]', await until(async () => !!(await A.$('.adm-nav-row.act-row[data-k="admin-inbox"]')) && !!(await A.$('.adm-nav-row.act-row[data-k="admin-triage"]')), 15000));
await A.click('.adm-nav [data-v="admin-triage"]');
check('Needs attention lists it above everything', await until(async () => /Act Now/.test(await text(A, '.adm-tri li:first-child')) && /Update Cloud SQL clients/.test(await text(A, '.adm-tri li:first-child'))));
check('every other page of the portal carries a bright red banner', await until(async () => /Act Now/.test(await text(A, '.act-banner')))
  && await A.$eval('.act-banner', el => getComputedStyle(el).backgroundColor) === 'rgb(224, 0, 0)');
await A.screenshot({ path: path.join(OUT, 'act-now-banner.png') }).catch(() => {});
await A.selectOption('#role-preview', 'moderator');
await A.click('.adm-nav [data-v="admin-inbox"]');
check('a moderator opens the Inbox for the notice alone, read-only', await until(async () => { const t = await text(A, '.adm-main'); return /Update Cloud SQL clients/.test(t) && /The rest of the Inbox is for admins/.test(t) && !/Waiting for the sender/.test(t); })
  && !(await A.$('.act-card [data-act="admi-close"]')), (await text(A, '.adm-main')).slice(0, 300));
await A.screenshot({ path: path.join(OUT, 'act-now-moderator.png') }).catch(() => {});
await A.selectOption('#role-preview', 'admin');
await A.click('.adm-nav [data-v="admin-inbox"]');
await until(async () => !!(await A.$('.act-card [data-act="admi-close"]')));
await A.click('.act-card [data-act="admi-close"]');
check('Mark as handled closes it, and the red goes', await until(async () => { const d = (await restListAdmin('support')).find(d => d.id === 'me2act1'); return !!d && d.fields.st.stringValue === 'closed'; }, 20000)
  && await until(async () => !(await A.$('.adm-nav-row.act-row')) && /marked as handled/.test(await text(A, '.adm-main')), 15000));
await A.click('[data-act="adm-tab"][data-v="admin"]');
check('the Overview tab leads back, counting no help queries to answer', await until(async () => /help queries to answer/.test(await text(A, '.adm-kpis')) && !!(await A.$('.adm-nav [data-v="admin"][aria-current="page"]'))));
await A.click('[data-act="admin-close"]');

/* ── 5c. deleting a nation and account ─────────────────────────────────── */
const Q = await player('Q');
const uidQ = await open(Q);
await Q.click('[data-act="found-help"]');
check('the founding page’s help offers a support ticket too', !!(await until(() => Q.$('#sup-box [data-act="sup-new"]'))));
await Q.click('[data-act="found-help-close"]');
await found(Q, 'Fleeting');
await nav(Q, 'help');
await Q.locator('#sup-box [data-act="sup-new"]').first().click(); // a locator, not a handle: the page may redraw in between
await Q.waitForSelector('dialog.ed-dlg[open] [data-ed="support-yes"]');
await Q.fill('#ed-sup-x', 'How do I leave for good?');
await Q.click('[data-ed="support-yes"]');
await until(async () => (await restListAdmin('support')).some(t => t.fields.by.stringValue === uidQ));
await nav(Q, 'region');
await register(Q);
await regionTab(Q, 'board');
await Q.fill('#rmb-text', 'Goodbye, region');
await Q.click('#rmb-form button[type="submit"]');
await until(async () => (await restList('boards/meridian/posts')).some(p => p.fields.a.stringValue === uidQ));
await openAccount(Q);
await Q.click('[data-ed="delete"]');
check('deleting asks first, and says what goes', /Delete your nation and account/.test(await text(Q, '#ed-dlg-h')) && /cannot be undone/.test(await text(Q, 'dialog.ed-dlg')));
await Promise.all([Q.waitForNavigation({ timeout: 20000 }), Q.click('[data-ed="delete-yes"]')]);
const uidQ2 = await ready(Q);
check('the browser starts again as a new guest, on the founding page', !!uidQ2 && uidQ2 !== uidQ && !!(await Q.$('#d-name')));
check('the player is told', await until(async () => /have been deleted/.test(await toasts(Q))));
const leftQ = async () => [(await restGet('nations/' + uidQ)).status !== 404 && 'nation', (await restGet('nationx/' + uidQ)).status !== 404 && 'private half', (await restGet('summaries/' + uidQ)).status !== 404 && 'summary', (await restList('boards/meridian/posts')).some(p => p.fields.a.stringValue === uidQ) && 'posts'].filter(Boolean);
check('the nation, its summary and its posts are gone', await until(async () => !(await leftQ()).length), 'still there: ' + (await leftQ()).join(', '));
check('and so is the account', !(await accountExists(uidQ)));
check('and the player’s support tickets', !(await restListAdmin('support')).some(t => t.fields.by && t.fields.by.stringValue === uidQ) && !(await restListAdmin('slimits')).some(t => t.id === uidQ));

/* ── 5d. the privacy notice and the terms ──────────────────────────────── */
for (const [path, h] of [['/privacy', 'Privacy notice'], ['/privacidad', 'Aviso de privacidad'], ['/terms', 'Terms of use'], ['/terminos', 'Términos de uso']]) {
  const r = await fetch(BASE + path), t = await r.text();
  check(`${path} is served, with the team's addresses`, r.status === 200 && t.includes('<h1>' + h + '</h1>') && t.includes('support@edictumgame.com')
    && (!/priv/.test(path) || t.includes('mailto:privacy@edictumgame.com')) && !t.includes('gmail.com'));
}
for (const [from, to] of [['/privacy', '/privacidad'], ['/privacidad', '/privacy'], ['/terms', '/terminos'], ['/terminos', '/terms']]) {
  const t = await (await fetch(BASE + from)).text();
  check(`${from} has a button to ${to}`, new RegExp('class="lang" href="' + to + '"').test(t));
}
const home = await (await fetch(BASE + '/')).text();
check('the home page’s own HTML says what Edictum is and links to the privacy notice and terms', /multiplayer nation simulator/.test(home) && home.includes('href="/privacy"') && home.includes('href="/terms"'));
check('the game replaces that loading screen when it starts', !(await A.$('.boot')) && !(await Q.$('.boot')));
check('the side bar and the founding page link to both', !!(await A.$('.side-legal a[href="/privacy"]')) && !!(await A.$('.side-legal a[href="/terms"]')) && !!(await Q.$('.found-legal a[href="/terms"]')));
await M.ctx.close(); await N.ctx.close(); await Q.ctx.close();

/* ── 5e. edicts before the Senate (or the Crown), and the passport ───────── */
await nav(A, 'issues');
await until(() => A.$('.issue-card')); await A.click('.issue-card');
await A.waitForSelector('.edict .opt');
check('in a republic an edict goes before the Senate, its motions in Roman numerals', /Curia of Aldoria · Anno I/.test(await text(A, '.edict .form-code')) && /Speeches before the Senate/.test(await text(A, '.edict')) && /^Vote for motion I$/.test(await text(A, '.edict [data-act="answer"]')) && /^Veto$/.test(await text(A, '.edict [data-act="dismiss"]')));
await A.click('[data-act="close-issue"]');
const KG = await player('KG');
await KG.ctx.addInitScript(traceInit); // a timeline for the diagnosis below
await open(KG);
await KG.waitForSelector('#d-name');
await KG.fill('#d-name', 'Kingsmoor');
await KG.selectOption('#d-pretitle', 'Kingdom'); await KG.click('#found-btn'); await KG.waitForSelector('.layout', { timeout: 10000 });
await nav(KG, 'nation'); // founding opens the first edict, where the capital is placed
await nav(KG, 'issues');
await until(() => KG.$('.issue-card')); await KG.click('.issue-card'); await KG.waitForSelector('.edict .opt');
check('in a kingdom it goes before the Privy Council', /Privy Council of Kingsmoor/.test(await text(KG, '.edict .form-code')) && /^Assent to motion I$/.test(await text(KG, '.edict [data-act="answer"]')));
/* when the answer cannot be clicked, say why (test/hit-diag.mjs: which ancestors the browser treats as inert, where the
   button can be hit, what makes it hittable again, and what the page did before) and keep a picture in test/out */
try { await KG.click('.edict [data-act="answer"]', { timeout: 20000 }); }
catch (e) {
  console.log('the founding edict’s answer could not be clicked:', JSON.stringify(await hitDiag(KG, '.edict [data-act="answer"]').catch(err => ({ evaluate: String(err) })), null, 1));
  await KG.screenshot({ path: path.join(OUT, 'core-founding-answer-blocked.png') }).catch(() => {});
  throw e;
}
await KG.waitForSelector('.result');
const kgLead = await KG.evaluate(() => G.S.nation.leader);
check('and comes back a royal decree under a REX or REGINA seal', /^By royal decree of the .+? of Kingsmoor, /.test(await text(KG, '.result-fx')) && /REX|REGINA/.test(await text(KG, '.result .stamp')), await text(KG, '.result-fx'));
check('signed by the nation’s own leader, by title while the leader has no name', (await text(KG, '.result-fx')).startsWith('By royal decree of the ' + kgLead + ' of Kingsmoor, '), await text(KG, '.result-fx'));
// who signs decrees is a choice on the Customise page
await nav(KG, 'settings'); await KG.click('#sg-tab-nation'); await KG.fill('#s-ruler', 'Ada Brook'); await KG.click('#settings-form button[type="submit"]');
await until(async () => ((await localNation(KG)) || {}).ruler === 'Ada Brook');
await nav(KG, 'customise'); await czSection(KG, 's');
check('once the leader has a name, decrees give it', await until(async () => (await text(KG, '.cz-ds-ex')).includes('By royal decree of ' + kgLead + ' Ada Brook of Kingsmoor, …')), await text(KG, '.cz-ds-ex'));
await KG.click('#cz-l-ds-s');
check('signed by the type of state, they read as they used to', await until(async () => /By royal decree of the Crown of Kingsmoor/.test(await text(KG, '.cz-ds-ex')) && ((await localNation(KG)).cz || {}).ds === 's'));
await KG.click('#cz-l-ds-t');
check('and by the leader’s title, without the name', await until(async () => (await text(KG, '.cz-ds-ex')).includes('By royal decree of the ' + kgLead + ' of Kingsmoor') && ((await localNation(KG)).cz || {}).ds === 't'));
await KG.click('#cz-l-ds-l');
await until(async () => (await KG.getAttribute('#cz-l-ds-l', 'aria-pressed')) === 'true');
await KG.locator('#cz-sec-s').screenshot({ path: path.join(OUT, 'customise-decrees.png') }); // a locator: choosing redraws the page
/* that answer once ignored every click (1 Core game run in 12 on CI, 20 Nov): the guest recovery dialog had just closed
   and Chrome kept the page column inert. While anything is modal the root carries ed-modal (game: modalEra), so
   no style worked out then is used after it */
check('while a dialog is modal, or the page behind a guide inert, the root says so, and not after', await KG.evaluate(async () => {
  const fr = () => new Promise(r => requestAnimationFrame(() => r())), on = () => document.documentElement.classList.contains('ed-modal'), app = document.getElementById('app'), seen = [on()];
  const d = document.createElement('dialog'); document.body.appendChild(d); d.showModal(); await fr(); seen.push(on()); d.close(); await fr(); seen.push(on());
  d.showModal(); await fr(); seen.push(on()); d.remove(); await fr(); seen.push(on());
  app.inert = true; await fr(); seen.push(on()); app.inert = false; await fr(); seen.push(on());
  return seen.join() === 'false,true,false,true,false,true,false';
}));
await KG.ctx.close();
// the passport: A opens B's page and collects its entry stamp
await nav(A, 'region'); await regionTab(A);
await until(() => A.$(`.tbl [data-act="visit"][data-id="${uidB}"]`)); await A.click(`.tbl [data-act="visit"][data-id="${uidB}"]`);
check('opening a nation’s page stamps its entry stamp into your passport', await until(async () => { const r = await nationDoc(uidA); return !!(r && r.rec.pp && r.rec.pp.v[uidB] && r.rec.pp.p[0].includes(uidB)); }, 15000));
check('the stamps stay in the private half; the shared half counts them by hash', await until(async () => { const r = await nationDoc(uidA); return !!(r && !r.shared.pp.v && Array.isArray(r.shared.pph) && r.shared.pph.length === Object.keys(r.rec.pp.v).length); }, 15000));
check('its page shows the stamp and where it went', await until(async () => /In your passport since .* on page I\./.test(await text(A, '.pp-visit'))));
check('the first stamp earns First Stamp', await until(async () => !!(((await nationDoc(uidA)) || { rec: {} }).rec.ach || {})['pass-1'], 15000));
// the banner's stamps: a seat in the Assembly, the Delegate's chair, an alliance
// its seat shows as Member, or as Delegate when the computer nations happen to back it (only the highest stamp shows).
// Away from the Assembly page a game asks for the Assembly every 10 minutes, and B registered after A last asked: ask now.
await A.evaluate(() => window.dispatchEvent(new Event('edictum:linked')));
check('a player nation’s banner is stamped with its Assembly seat, and with no alliance it has none', await until(async () => /Meridian Reach Assembly\s*Member|Assembly\s*Delegate\s*of Meridian Reach/.test(await text(A, '.hero .hero-stamps'))) && !(await A.$('.hero .hs-al')));
if (await A.$(`[data-act="asm-end"][data-id="${uidB}"]`)) {
  await A.click(`[data-act="asm-end"][data-id="${uidB}"]`);
  if(!await until(()=>A.evaluate(id=>G.S.civic?.own.e.some(e=>e.i===id&&!e.w),uidB),15000))throw Error('The endorsement was not confirmed by the Assembly.');
}
await nav(A, 'region'); await regionTab(A);
await until(() => A.$('.tbl [data-act="visit"][data-id="npc-vellmark"]')); await A.click('.tbl [data-act="visit"][data-id="npc-vellmark"]');
check('a computer nation’s shows its seat and its alliance', await until(async () => /Member/.test(await text(A, '.hero .hs-asm')) && /The Iron Compact/.test(await text(A, '.hero .hs-al'))));
await until(async()=>{await A.locator('.hero').screenshot({ path: path.join(OUT, 'banner-stamps.png') });return true;});
await nav(A, 'assembly');
const delName = await until(() => text(A, '.asm-del-n'));
await nav(A, 'nation');
const delA = !!(await A.$('.hero .hs-del')), memA = !!(await A.$('.hero .hs-asm'));
await nav(A, 'region'); await regionTab(A); await until(() => A.$(`.tbl [data-act="visit"][data-id="${uidB}"]`)); await A.click(`.tbl [data-act="visit"][data-id="${uidB}"]`); await A.waitForSelector('.hero');
const delB = !!(await A.$('.hero .hs-del')), memB = !!(await A.$('.hero .hs-asm'));
check('the Delegate’s stamp is on the nation the Assembly names, and on no other', !!delName && /Aldoria/.test(delName) === delA && /Borvia/.test(delName) === delB && !(delA && delB), JSON.stringify({ delName, delA, delB }));
check('each member shows only its highest seat: the Delegate, or a member', delA !== memA && delB !== memB, JSON.stringify({ delA, memA, delB, memB }));
check('an admin sees no staff pill on a player’s banner', !(await A.$('.hero .staff-pill')));
// B opens A's passport from A's page
await nav(B, 'region'); await regionTab(B);
await until(() => B.$(`.tbl [data-act="visit"][data-id="${uidA}"]`)); await B.click(`.tbl [data-act="visit"][data-id="${uidA}"]`);
check('an admin’s nation is marked Edictum staff on its banner, for other players too', await until(async () => /Edictum staff/.test(await text(B, '.hero .hero-cat')), 15000));
await until(() => B.$('.visit-acts [data-act="pp-view"]')); await B.click('.visit-acts [data-act="pp-view"]');
check('every nation’s page has View passport, which opens on the cover', !!(await until(() => B.$('#pp-view[aria-modal="true"] .pp-cover'))) && /Aldoria/.test(await text(B, '#pp-view-h')));
await B.keyboard.press('ArrowRight');                                        // the identity page and page I, side by side
check('its pages turn with the arrow keys, and carry the stamps', !!(await until(() => B.$(`#pp-view .pp-st[data-id="${uidB}"]`))));
check('turning the cover swings it open over the spine, and the page block shows at the edge', !!(await B.$('#pp-view .pp-flip, #pp-view .pp-spread')) && !!(await B.$('#pp-view .pp-edge')));
await B.click('#pp-view [data-act="pp-uv"]');
check('the UV lamp shows the fluorescent print', !!(await until(() => B.$('#pp-view .pp-book.uv .pp-uvl'))));
await B.click('#pp-view [data-act="pp-uv"]');
await until(() => B.$(`#pp-view .pp-st[data-id="${uidB}"]`));
await B.click(`#pp-view .pp-st[data-id="${uidB}"]`);
check('a stamp says where it came from', await until(async () => /Borvia/.test(await text(B, '#pp-view .pp-info'))));
await B.selectOption('#pp-view .pp-jump', '1');
check('the identity page shows the holder: a citizen with a photograph, a name and a matching machine-readable zone', await until(async () => {
  const ts = await B.$$eval('#pp-view .pp-bio text', els => els.map(e => e.textContent)), sur = ts[ts.indexOf('SURNAME') + 1] || '';
  return !!sur && ts.includes('DATE OF BIRTH') && ts.includes('PLACE OF BIRTH') && ts.some(t => t.startsWith('P<ALD' + sur.replace(/[^A-Z]+/g, '<') + '<<')) && (await B.$$('#pp-view .pp-bio svg[viewBox="0 0 80 100"]:not([data-ppf]) feGaussianBlur')).length === 2;
}));
await B.selectOption('#pp-view .pp-jump', '42');   /* the cover, the identity page and forty pages before it */
check('the last page carries the observations, under the seal of state', await until(async () => /OBSERVATIONS/.test(await text(B, '#pp-view .pp-stage')) && /Curia of Aldoria/.test(await text(B, '#pp-view .pp-stage'))));
await B.keyboard.press('Escape');
check('Esc closes it', await until(async () => !(await B.$('#pp-view'))));
// A designs the passport and moves a stamp
await passStudio(A, 'c', 'col');
// Aldoria starts with a green one, and only a change counts as designing the cover
await A.click('#pp-stu [data-pps="set"][data-f="c.col"][data-v="pc-navy"]');
await A.click('#pp-stu .pp-tile.locked[data-v="pc-purple"]');
check('a locked choice is marked, is tried on and says how to earn it', await until(async () => /Trying on Tyrian purple, which is not saved\. Earn/.test(await text(A, '#pp-stu .pps-say'))), await text(A, '#pp-stu .pps-tools'));
await passStudio(A, 's', 'sh');
await A.click('#pp-stu [data-pps="set"][data-f="s.sh"][data-v="ps-ticket"]');
await passStudio(A, 's', 't1');
await A.fill('#pps-t2', 'Salve amice'); await savePassStudio(A);
check('the design is saved with the nation', await until(async () => { const r = await nationDoc(uidA); const p = r && r.rec.pp; return !!p && p.c.col === 'pc-navy' && p.s.sh === 'ps-ticket' && p.s.t2 === 'SALVE AMICE' && (p.ds & 5) === 5; }, 15000));
await nav(A, 'passport');
await A.click('[data-act="pp-tab"][data-v="arrange"]');
await until(() => A.$(`.pp-arr .pp-st[data-id="${uidB}"]`)); await A.click(`.pp-arr .pp-st[data-id="${uidB}"]`);
await A.selectOption('#pp-move', '4');
check('the editor moves a stamp to another page', await until(async () => { const p = (await localNation(A)).pp.p; return p[4].includes(uidB) && !p[0].includes(uidB); }));
await A.fill('.pp-arr-t[data-pp-title="4"]', 'Old friends'); await A.press('.pp-arr-t[data-pp-title="4"]', 'Tab');
check('and titles pages', await until(async () => (await localNation(A)).pp.l[4] === 'Old friends'));
await passStudio(A, 'g', 'hs');
const holderNow = () => A.$eval('#pp-stu .pps-k[data-g="hs"] b', e => e.textContent).catch(() => ''), holder1 = await until(holderNow);
await A.click('#pp-stu [data-pps="holder"]'); const holder2 = await holderNow(); await savePassStudio(A);
check('the owner can issue the passport to another citizen', !!holder2 && holder2 !== holder1 && await until(async () => Number.isInteger((await localNation(A)).pp.hs)), { holder1, holder2 });
check('the tutorial counts a first stamp and a passport design, a land credit each', await until(async () => { const t = ((await nationDoc(uidA)) || { rec: {} }).rec.tut || {}; return Array.isArray(t.lc) && t.lc.includes('stamp') && t.lc.includes('ppdes'); }, 15000));

/* ── 6. Firebase blocked: browser-only mode ─────────────────────────────── */
const C = await player('C', { block: /\/assets\/firebase\.|\/vendor\/firebase\/|\/__\/firebase\//, inject: false });
const uidC = await open(C);
check('with Firebase blocked, use() resolves null', uidC === null);
await found(C, 'Cornmarsh');
check('the game plays in this browser only', /Offline/.test(await text(C, '.side-foot .mode')));
check('the account control says the game is offline', /Playing offline/.test(await text(C, '.ed-acct-b')));
check('a nation in browser-only mode has an Offline sync indicator', await text(C, '.ed-sync') === 'Offline');
await openAccount(C);
check('and offers no nation files any more', !(await C.$('[data-ed="export"], [data-ed="import"], .ed-file')));
await C.keyboard.press('Escape');
await C.reload(); await ready(C);
check('the local nation survives a reload', (await sideName(C)) === 'Cornmarsh');
// every 20 stamps earn a land credit: give the book 19, then open a computer nation's page
await C.evaluate(() => {
  const k = 'statehood.nation.v1', n = JSON.parse(localStorage.getItem(k)), v = {}, p = Array.from({ length: 20 }, () => Array(10).fill(0));
  for (let i = 0; i < 19; i++) { v['test-' + i] = ['Testland ' + i, 'meridian', Date.now() - i * 864e5, 'ps-circle', 'pb-single', 'pi-blue', 'c-star', '', 'ADMITTED']; p[Math.floor(i / 10)][i % 10] = 'test-' + i; }
  n.pp = { v, p, l: [] }; localStorage.setItem(k, JSON.stringify(n));
});
await C.reload(); await ready(C);
await nav(C, 'region'); await regionTab(C);
const npc1 = await until(() => C.$eval('.tbl [data-act="visit"][data-id^="npc-"]', e => e.dataset.id).catch(() => null));
await C.click(`.tbl [data-act="visit"][data-id="${npc1}"]`);
check('the 20th stamp earns a land credit', await until(async () => { const n = await localNation(C); return !!n.pp && Object.keys(n.pp.v).length === 20 && n.pp.cr === 1; }, 10000));
check('and the player is told', await until(async () => /20 stamps in your passport: a land credit/.test(await toasts(C)), 40000));
// the Diplomata: one per nation, and it unlocks more passport designs
await nav(C, 'cities'); await until(() => C.$('[data-act="ct-open"]')); await C.click('[data-act="ct-open"]');
check('a city can build a Diplomata, one per nation', await until(async () => { const t = await text(C, '#app'); return /Diplomata/.test(t) && /Immigration \+3%, up to \+6% with its upgrades\. One per nation\./.test(t); }));
await C.evaluate(() => { const k = 'statehood.nation.v1', n = JSON.parse(localStorage.getItem(k)); n.cities[0].b = (n.cities[0].b || []).concat([{ k: 'diplo', s: 1, d: 2, a: 1 }]); localStorage.setItem(k, JSON.stringify(n)); });
await C.reload(); await ready(C);
await passStudio(C, 'c', 'fn');
const fonts7 = await until(async () => (await C.$$('#pp-stu .pp-tiles-font .pp-tile')).length === 7 && !(await C.$('#pp-stu .pp-tiles-font .pp-tile.locked'))); await passStudio(C, 'c', 'emb');
check('a finished Diplomata unlocks its typefaces and devices', fonts7 && await until(async () => !!(await C.$('#pp-stu [data-f="c.emb"][data-v="pk-globe"]:not(.locked)'))));
// a passport edict: its first answer unlocks a design no other way can (here, ultraviolet ink)
const allInks = async () => { await passStudio(C, 's', 'ink'); await C.evaluate(() => { const b = document.querySelector('#pp-stu [data-pps="all"]'); if (b) b.click(); }); await sleep(150); };
await allInks();
check('a design that comes with an edict says which one', await until(async () => /Ink You Cannot See/.test(await C.getAttribute('#pp-stu [data-f="s.ink"][data-v="pi-uv"].locked', 'title'))));
await closePassStudio(C);
await C.evaluate(() => { const k = 'statehood.nation.v1', n = JSON.parse(localStorage.getItem(k)); n.inbox = [{ id: 'pp-uv-ink', at: Date.now() }].concat(n.inbox || []).slice(0, 5); localStorage.setItem(k, JSON.stringify(n)); });
await C.reload(); await ready(C);
await nav(C, 'issues');
await until(() => C.$('.issue-card[data-id="pp-uv-ink"]')); await C.click('.issue-card[data-id="pp-uv-ink"]');
await C.waitForSelector('.edict [data-act="answer"]'); await C.click('.edict [data-act="answer"][data-o="0"]');
check('answering it that way unlocks the design, and the result says so', await until(async () => /Passport office/.test(await text(C, '.result')) && /Ultraviolet ink/.test(await text(C, '.result')) && ((await localNation(C)).ppx || []).includes('pi-uv')));
await allInks();
check('and the Studio offers it', await until(async () => !!(await C.$('#pp-stu [data-f="s.ink"][data-v="pi-uv"]:not(.locked)'))));
await closePassStudio(C);

/* ── 7. no injected config: init.json and the local emulators are found on their own ── */
const D0 = await player('D0', { inject: false });
check('the Hosting emulator’s init.json plus a demo project id reach the emulators', typeof (await open(D0)) === 'string');
await D0.ctx.close();

/* ── 7b. Edictum staff, in posts and messages ───────────────────────────── */
await nav(B, 'region');
await regionTab(B, 'board');
check('an admin’s board posts carry the staff pill', await until(async () => B.$$eval('.post', ps => ps.some(p => /Aldoria/.test((p.querySelector('.post-h') || {}).textContent || '') && !!p.querySelector('.staff-pill'))), 15000));
await nav(A, 'messages');
/* A letter's addressee is chosen in the one picker (UX polish, 2026-11-12): open it, then click the nation. The list is
   repainted whole whenever presence or a "last letter" time ticks, so click the row in the page rather than waiting for
   Playwright to find it stable, and wait until the conversation is open (as test/letters-e2e.mjs does). */
const pickPeer = async (p, id) => {
  const o = `#dm-pk-l .dm-pk-o[data-id="${id}"]`;
  const got = await until(async () => {
    if (!(await p.$(o))) { await p.focus('#dm-to'); await p.press('#dm-to', 'ArrowDown'); return false; }
    await p.evaluate(s => { const el = document.querySelector(s); if (el) el.click(); }, o);
    return p.evaluate(x => G.S.msgPeer === x, id);
  }, 20000);
  if (!got) throw new Error('the letter picker never opened the conversation with ' + id);
};
await pickPeer(A, uidB); await A.waitForSelector('#dm-text');
await A.fill('#dm-text', 'Hello from the Edictum team.'); await A.click('#dm-form button[type="submit"]');
await nav(B, 'messages');
await until(() => B.$(`[data-act="dm-peer"][data-id="${uidA}"]`), 20000); await B.click(`[data-act="dm-peer"][data-id="${uidA}"]`);
check('a message from staff says it comes from the Edictum team', await until(async () => /Edictum team/.test(await text(B, '.staff-note')) && /Edictum staff/.test(await text(B, '.bub.staff .bub-staff')) && /Edictum staff/.test(await text(B, `[data-act="dm-peer"][data-id="${uidA}"]`))));
await B.locator('.thread').screenshot({ path: path.join(OUT, 'staff-message.png') });
const sentLetter = async () => (await restListAdmin('letters')).find(d => d.fields.by?.stringValue === uidA && d.fields.to?.stringValue === uidB);
check('a letter goes to its reader as a letters/ document', !!(await until(sentLetter, 15000)) && (await sentLetter()).fields.x.stringValue === 'Hello from the Edictum team.');
check('and stays out of the writer’s public record', await until(async () => { const r = await nationDoc(uidA); return !!r && !JSON.stringify(r.rec).includes('Hello from the Edictum team'); }, 15000));
check('nobody else can read it', (await restGet('letters/' + (await sentLetter()).id)).status === 403 && (await restGet('nationp/' + uidA)).status === 403);

/* ── 7c. battles, rolled by the referee ─────────────────────────────────── */
const ownerDoc = (p, init) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${p}`, Object.assign({ headers: { 'content-type': 'application/json', authorization: 'Bearer owner' } }, init));
const ownerFields = async p => ((await (await ownerDoc(p)).json()) || {}).fields || {};
// The battle fixture must start from a confirmed revision, as a real client now does.
await until(async () => { const n = await localNation(A); return n && !n._dirty && await text(A, '.ed-sync') === 'Synced'; }, 15000);
// A has grown past the 10 million war needs, with an army that can win, its capital beside a computer
// nation's border, and is at war with it (its record written past the rules, as a long game would have it)
const war = await A.evaluate(() => {
  const keep = G.S.nation, now = Date.now(), M = G.MAP;
  try {
    // free land a few hexes from a computer nation's, nearest first
    const T0 = G.territory(), dist = new Int16Array(M.N).fill(-1), q = [];
    for (let c = 0; c < M.N; c++) { const o = T0.owner[c]; if (o >= 0 && T0.list[o].npc) { dist[c] = 0; q.push(c); } }
    for (let i = 0; i < q.length; i++) for (let d = 0; d < 6; d++) { const nb = M.nbr[q[i] * 6 + d]; if (nb >= 0 && dist[nb] < 0) { dist[nb] = dist[q[i]] + 1; q.push(nb); } }
    const spots = [];
    for (let c = 0; c < M.N; c++) if (M.T[c] >= 2 && T0.owner[c] < 0 && dist[c] >= 3 && dist[c] <= 5) spots.push(c);
    spots.sort((a, b) => dist[a] - dist[b]);
    for (const pop of [12, 50, 200]) for (const spot of spots.slice(0, 24)) {
      const n = G.clone(keep); Object.assign(n, { pop, popAt: now, updatedAt: now, loc: G.locOf(spot), claims: [], wars: {} }); n.s = { ...n.s, mil: 100 };
      for (const x of G.allNations()) if (x.npc) n.wars[x.id] = { t: now - 60000 };
      G.S.nation = n;
      const T = G.territory(), mi = T.byId[G.myId()];let best = null;
      if (mi === undefined) continue;
      for (const [cell, reach] of G.frontier(T)) { const bi = T.owner[cell], o = T.list[bi]; if (!o || !o.npc) continue; if (window.EDICTUM_PROBE?.csg?.csgCity(T, cell)) continue; const p = G.battle(T, cell, mi, bi, reach).p; if (!best || p > best.p) best = { cell, p, npc: o.id }; }
      if (best && best.p >= 0.7) { n.wars = { [best.npc]: { t: now - 60000 } }; n.apw = Math.round(G.armyPower(n) * 1000) / 1000; return { n, keep: G.clone(keep), ...best }; }
    }
    return null;
  } finally { G.S.nation = keep; }
});
check('A can reach a computer nation’s land, with good odds', !!war, war ? `${Math.round(war.p * 100)}% against ${war.npc}` : 'no target');
const putA = rec => ownerDoc('nations/' + uidA, { method: 'PATCH', body: JSON.stringify({ fields: { v: { integerValue: '1' }, j: { stringValue: JSON.stringify(rec) }, reg: { stringValue: rec.reg },
  name: { stringValue: rec.name }, updatedAt: { integerValue: String(rec.updatedAt) }, ts: { timestampValue: new Date().toISOString() }, pop: { doubleValue: Math.round(rec.pop * 1e4) / 1e4 },
  army: { doubleValue: rec.apw || 0 }, cl: { integerValue: String((rec.claims || []).length) }, rev: { integerValue: String(rec._rev) } } }) });
await putA(war.n);
await A.evaluate(n => { G.S.nation = n; G.saveLocal(n); G.render(); }, war.n);
await nav(A, 'map');
const pick = () => A.evaluate(npc => { const T = G.territory(), mi = T.byId[G.myId()];let best = null;
  /* a city is besieged before it is stormed (7 December 2026, city-sieges.test.mjs): the plain hexes only here */
  const P = window.EDICTUM_PROBE && window.EDICTUM_PROBE.csg;
  for (const [cell, reach] of G.frontier(T)) { const bi = T.owner[cell], o = T.list[bi]; if (!o || o.id !== npc) continue; if (P && P.csgCity(T, cell)) continue; const p = G.battle(T, cell, mi, bi, reach).p; if (!best || p > best.p) best = { cell, p }; }
  return best; }, war.npc);
const fight = async cell => {
  await A.evaluate(c => { G.S.mapTarget = c; G.S.warMsg = ''; G.updateMapPanel(); }, cell);
  /* the hand-built record loaded just above earns its achievements, and that notice can come down over Attack and
     stay there while the pointer rests on it (CI, 26 Nov 2026): close it and try again, as elsewhere */
  await clickPast(A, '#map-panel [data-act="attack"]');
  return until(() => A.evaluate(() => /Victory|held the line|not ready|could not be reached/.test(G.S.warMsg || '') ? G.S.warMsg : ''), 20000);
};
/* up to six attacks, of the page's 14 readiness points (the referee keeps one more): at odds of 70% or better, four
   tries all repelled left one run in 120 to 360 without a victory (four at 77%, CI, 14 Nov 2026); six leave one in
   1,400 to 7,000 */
let fights = 0, won = null, msg = '';
while (fights < 6 && won == null) { const tg = await pick(); if (!tg) break; fights++; msg = await fight(tg.cell); if (/^Victory/.test(msg || '')) won = tg.cell; }
check('an attack from the war map is rolled by the referee, and a victory takes the hex', won != null, msg);
const army = await ownerFields('armies/' + uidA);
check('the referee keeps the battles and the army’s readiness', army.n && Number(army.n.integerValue) === fights && Number(army.r.integerValue) === 15 - fights, JSON.stringify(army));
const own = await A.evaluate(c => { const e = (G.S.nation.conq || []).find(x => x.c === c); return e ? { e, ok: G.REF.ok.get(G.refK(G.myId(), e)), ready: G.readiness(G.S.nation, Date.now()).r } : null; }, won);
check('the conquest carries the server’s time and the referee’s seal', own && own.e.s === undefined && typeof own.e.s2 === 'string' && own.e.s2.length > 80 && own.e.d === war.npc && own.ok === true && own.ready === 14 - fights, JSON.stringify(own));
/* the server checked the seal as the nation was saved, and keeps the hex without it (functions/conq-keep.js) */
let kept = null;
check('the saved record keeps the hex as checked, without its signatures', won != null && await until(async () => { kept = (JSON.parse(fieldsText(await ownerFields('nations/' + uidA))).conq || []).find(e => e.c === won) || null; return !!kept && kept.ok === 1 && kept.s === undefined && kept.s2 === undefined && kept.d === war.npc; }, 20000), JSON.stringify(kept));
check('and another player’s game counts it on the server’s word', won != null && await until(() => B.evaluate(([c, a]) => { const T = G.territory(), e = ((G.S.world[a] || {}).conq || []).find(x => x.c === c); return !!e && e.ok === 1 && !e.s2 && T.owner[c] === T.byId[a]; }, [won, uidA]), 20000));
// the conquest's seal, copied onto hexes it was not made for below; with no victory there is none, and those checks fail
const sealed = own ? own.e : {};
await A.screenshot({ path: path.join(OUT, 'referee-victory.png') });
/* a master spy's gift (27 Nov 2026, functions/war-rules.js spyGifts): with both counts at 0, a master result gives A a
   point and the attack goes in at once, before the report's save lands. The referee credits it from the saved report
   (the game saves it and asks once more), so the battle is fought; before, the referee knew nothing of the gift */
{
  const v = x => ({ integerValue: String(x) });
  await ownerDoc('armies/' + uidA + '?updateMask.fieldPaths=r&updateMask.fieldPaths=at', { method: 'PATCH', body: JSON.stringify({ fields: { r: v(0), at: v(Date.now()) } }) });
  const tg = await pick();
  await A.evaluate(npc => { const n = G.clone(G.S.nation); n.ready = 0; n.readyAt = Date.now(); n.intel = []; G.commit(n);
    G.S.cvTg = npc; const r = Math.random; Math.random = () => { Math.random = r; return 0.99; };
    const b = document.createElement('button'); b.dataset.act = 'ib-mil'; document.body.appendChild(b); b.click(); b.remove(); }, war.npc);
  const gift = await A.evaluate(() => { const r = (G.S.nation.intel || [])[0] || {}; return { k: r.k, rp: r.rp, t: r.t, ready: G.readiness(G.S.nation, Date.now()).r }; });
  check('a master spy result gives A a readiness point', gift.k === 'master' && gift.rp === 1 && gift.ready === 1, gift);
  const m2 = tg ? await fight(tg.cell) : '';
  check('and the referee counts it, though the attack went in before the report was saved', /^Victory|held the line/.test(m2 || ''), m2);
  const a2 = await ownerFields('armies/' + uidA);
  check('the referee keeps the time of the gift it credited', !!a2.gt && Number(a2.gt.integerValue) === gift.t, JSON.stringify(a2));
  /* a record that declares no army (a save from before 25 Dec 2026: VIT-T9J6H) is not fought: the referee says so, and the
     game saves the nation, with its army, and asks once more. Told here for the referee, which asks it of a player's hex */
  const tg2 = await pick(), asked = [], order = [], see = r => { const d = r.method() === 'POST' && /\/civic$/.test(r.url()) && r.postDataJSON()?.data; if (d && d.op === 'save') order.push(d.record.army > 0 ? 'save' : 'save without an army'); };
  await ownerDoc('armies/' + uidA + '?updateMask.fieldPaths=r&updateMask.fieldPaths=at', { method: 'PATCH', body: JSON.stringify({ fields: { r: v(3), at: v(Date.now()) } }) });
  await A.evaluate(() => { const n = G.clone(G.S.nation); n.ready = 1; n.readyAt = Date.now(); G.commit(n); });
  await until(async () => { const n = await localNation(A); return n && !n._dirty; }, 15000);
  const refuse = async route => {
    const d = route.request().postDataJSON()?.data; if (d?.op !== 'battle') return route.continue();
    asked.push(d.k); order.push('battle'); if (asked.length > 1) return route.continue();
    await A.evaluate(() => { delete G.S.nation.apw; });   // as a nation just loaded
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ result: { ok: false, why: 'army' } }) });
  };
  await A.ctx.route('**/europe-west1/referee', refuse); A.on('request', see);
  const m3 = tg2 ? await fight(tg2.cell) : '';
  await A.ctx.unroute('**/europe-west1/referee', refuse); A.off('request', see);
  /* flushNow lets a save already under way finish before it sends its own, so there can be two in a row (CI, 25 Dec
     2026); each of them must carry the army */
  check('told that no army is on record, the game saves the nation with its army and asks for the same battle again', /^Victory|held the line/.test(m3 || '') && asked.length === 2 && asked[0] === asked[1] && /^battle(,save)+,battle/.test(order.join()), JSON.stringify({ m3, asked, order }));
  /* the referee's readiness as it was, for the battles below */
  await ownerDoc('armies/' + uidA + '?updateMask.fieldPaths=r&updateMask.fieldPaths=at', { method: 'PATCH', body: JSON.stringify({ fields: { r: army.r || v(6), at: v(Date.now()) } }) });
}
/* the battle just fought is in A's saved record first: a page made read-only sends nothing more, and where the computer
   nation struck back and took A's hex again, B would go on seeing that hex as A's, rightly (CI, 23 Dec 2026) */
await until(async () => { const n = await localNation(A); return n && !n._dirty && await text(A, '.ed-sync') === 'Synced'; }, 20000);
// Keep the sender from overwriting the administrator's tamper fixture during the observer assertion.
await A.evaluate(()=>{G.S.mode='readonly';G.render();});
// conquests typed into A's record past the game: one without a seal, one with the seal of another hex
await sleep(2500);
/* two hexes A never took: one it won and lost again carries a genuine seal in the record already */
const spare = await A.evaluate(npc => { const T = G.territory(), out = [], had = new Set((G.S.nation.conq || []).map(e => e.c)); for (const [cell] of G.frontier(T)) { const o = T.list[T.owner[cell]]; if (o && o.id === npc && !had.has(cell)) out.push(cell); } return out.slice(0, 2); }, war.npc);
const fA = await ownerFields('nations/' + uidA), recA = JSON.parse(fieldsText(fA)), at = Date.now();
recA.conq = (recA.conq || []).concat({ c: spare[0], t: at - 2000 }, { c: spare[1], t: at - 1000, d: sealed.d, s: sealed.s, s2: sealed.s2 }); recA.updatedAt = at;
await ownerDoc('nations/' + uidA, { method: 'PATCH', body: JSON.stringify({ fields: { ...fA, j: { stringValue: JSON.stringify(recA) }, updatedAt: { integerValue: String(at) }, ts: { timestampValue: new Date().toISOString() } } }) });
check('another player’s game counts neither, and says why', spare.length === 2 && await until(() => B.evaluate(([a, at, cs]) => {
  const x = G.S.world[a]; if (!x || x.updatedAt !== at) return false;
  const T = G.territory(), why = (G.AUDIT.get(a) || {}).why || [];
  return cs.every(c => T.owner[c] !== T.byId[a]) && why.some(w => /no seal from the referee/.test(w)) && why.some(w => /a seal the referee did not make/.test(w)); }, [uidA, at, spare]), 20000), JSON.stringify({ spare, at, seen: await B.evaluate(([a, cs]) => {
  const x = G.S.world[a] || {}, T = G.territory(); return { at: x.updatedAt, owners: cs.map(c => (T.list[T.owner[c]] || {}).id), why: (G.AUDIT.get(a) || {}).why, conq: (x.conq || []).map(e => [e.c, e.t, e.n || '', e.s ? 1 : 0]) }; }, [uidA, spare]) }));
// a genuine seal for odds asked against another nation (a computer nation, with no army to hold them to), spent on a hex
// of the nation at war: the seal names that other nation, so the hex stays its holder's
const odd = await A.evaluate(async ([npc, used]) => {
  const T = G.territory(), other = G.allNations().find(x => x.npc && x.id !== npc);let cell = null;
  for (const [c] of G.frontier(T)) { const o = T.list[T.owner[c]]; if (o && o.id === npc && !used.includes(c)) { cell = c; break; } }
  if (!other || cell == null) return null;
  const api = await window.claude.use('referee');
  for (let i = 0; i < 3; i++) { const r = await api.battle({ d: other.id, c: cell, p: 0.95 }); if (!r.ok) return { why: r.why }; if (r.win) return { c: cell, t: r.t, d: other.id, s: r.s, s2: r.s2 }; }
  return null; }, [war.npc, spare]);
let atO = 0;
if (odd && odd.s2) {
  const fO = await ownerFields('nations/' + uidA), recO = JSON.parse(fieldsText(fO));atO = Date.now();
  recO.conq = recO.conq.concat({ c: odd.c, t: odd.t, d: odd.d, s: odd.s, s2: odd.s2 }); recO.updatedAt = atO;
  await ownerDoc('nations/' + uidA, { method: 'PATCH', body: JSON.stringify({ fields: { ...fO, j: { stringValue: JSON.stringify(recO) }, updatedAt: { integerValue: String(atO) }, ts: { timestampValue: new Date().toISOString() } } }) });
}
check('a sealed conquest naming another defender does not take the hex', !!(odd && odd.s2) && await until(() => B.evaluate(([a, at, c, npc]) => {
  const x = G.S.world[a]; if (!x || x.updatedAt !== at) return false;
  const T = G.territory(); return T.owner[c] === T.byId[npc] && G.REF.ok.get(G.refK(a, (x.conq || []).find(e => e.c === c && e.s2))) !== false; }, [uidA, atO, odd && odd.c, war.npc]), 20000), JSON.stringify(odd && { c: odd.c, d: odd.d, why: odd.why }));
await A.evaluate(()=>{G.S.mode='world';G.render();});
// the referee's count of readiness is the one that holds: spent elsewhere, the page's next attack is refused
const drained = await A.evaluate(async npc => { const api = await window.claude.use('referee'); for (let i = 0; i < 20; i++) { const r = await api.battle({ d: npc, c: 0, p: 0.05 }); if (!r.ok) return r.why; } return 'never'; }, war.npc);
// the attacks above spend the page's own readiness too, and its Attack button waits for a point: give the page one, as a
// page out of step with the referee would count, so that its attack goes to the referee and is refused there
await A.evaluate(() => { if (G.readiness(G.S.nation, Date.now()).r >= 1) return; const n = G.clone(G.S.nation); n.ready = 1; n.readyAt = Date.now(); G.S.nation = n; G.saveLocal(n); });
const tg = await pick();
msg = tg ? await fight(tg.cell) : '';
check('with the referee’s readiness spent, an attack is refused and the page shows none left', drained === 'ready' && /not ready/.test(msg || '') && await A.evaluate(() => G.readiness(G.S.nation, Date.now()).r === 0), `${drained}: ${msg}`);
// A goes back to the nation it was, for what follows
await until(async () => { const n = await localNation(A); return n && !n._dirty && await text(A, '.ed-sync') === 'Synced'; }, 15000);
await A.evaluate(n => { n._rev = G.S.nation._rev; n.updatedAt = Date.now(); G.S.nation = n; G.saveLocal(n); G.S.warMsg = ''; G.S.mapTarget = null; G.commit(G.clone(n)); }, war.keep);
await nav(A, 'nation');

/* ── 7d. fair play ──────────────────────────────────────────────────────── */
// a save that grows a nation tenfold since its last brings nobody: the server keeps it at the most the rules allow since then
// (functions/civic.js, heldPop; refused until 31 Dec 2026), and the record says the same
const popOfB = async () => { const f = (await restGet('nations/' + uidB)).body.fields; return { pop: Number(f.pop.doubleValue ?? f.pop.integerValue), ts: Date.parse(f.ts.timestampValue), rev: +f.rev.integerValue, rec: JSON.parse(fieldsText(f)).pop }; };
const beforeForged = await popOfB();
const forged = await B.evaluate(async uid => { const db = await window.claude.use('db'); const r = (await db.doc('nations/' + uid).get()).data(); r.pop = r.pop * 10; r.updatedAt = Date.now();
  try { await db.doc('nations/' + uid).set(r); return 'saved'; } catch (e) { return (e && e.code) || String(e); } }, uidB);
const afterForged = await popOfB(), forgedDays = (afterForged.ts - beforeForged.ts) / 864e5, forgedMost = beforeForged.pop * Math.pow(1.35, forgedDays) + 3 * forgedDays + 0.001;
check('a save that grows a nation tenfold since its last is held to what the rules allow, in the record too', forged === 'saved' && afterForged.rev > beforeForged.rev && afterForged.pop <= forgedMost
  && afterForged.pop < beforeForged.pop * 1.5 && afterForged.rec === afterForged.pop, JSON.stringify({ forged, beforeForged, afterForged, forgedMost }));
// a record written past the game: every game holds it to its save's figures, and the admin portal lists it
const cheatRec = JSON.parse(fieldsText((await restGet('nations/' + uidB)).body.fields));
Object.assign(cheatRec, { name: 'Cheatonia', pop: 900, popAt: Date.now(), founded: Date.now() - 2 * 864e5, updatedAt: Date.now(), stock: { food: 60, timber: 9999, iron: 25, oil: 10, goods: 40 } });
for (const k of ['loc', 'claims', 'conq', 'cities', 'alli', 'allyOf', 'wars', 'peace', 'asm', 'dm', 'pp']) delete cheatRec[k];
cheatRec.conq = [{ c: 5, t: Date.now() - 60000 }, { c: 6, t: Date.now() - 30000, d: sealed.d, s: sealed.s, s2: sealed.s2 }];  // no seal, and another's
await ownerDoc('nations/cheat-1', { method: 'PATCH', body: JSON.stringify({ fields: { v: { integerValue: '1' }, j: { stringValue: JSON.stringify(cheatRec) }, reg: { stringValue: 'meridian' }, name: { stringValue: 'Cheatonia' },
  updatedAt: { integerValue: String(cheatRec.updatedAt) }, ts: { timestampValue: new Date().toISOString() }, pop: { doubleValue: 10 }, army: { doubleValue: 1 }, cl: { integerValue: '0' } } }) });
await nav(A, 'region');
check('every game holds a forged record to its save’s figures: 10 million people, not 900', await until(async () => A.$$eval('.tbl tr', rs => rs.some(r => /Cheatonia/.test(r.textContent) && /(^|[^\d.])10\.\d million/.test(r.textContent) && !/900 million/.test(r.textContent))), 15000));
await A.evaluate(() => { location.hash = '#admin-sus'; });
check('the admin portal lists it as suspicious, with the reasons', await until(async () => { const t = await text(A, '.sus-list'); return /Cheatonia/.test(t) && /claims 900 million people; its save declared 10\.0 million/.test(t)
  && /One of its conquests carries no seal from the referee/.test(t) && /One of its conquests carries a seal the referee did not make/.test(t); }, 15000), await text(A, '.sus-list'));
await A.screenshot({ path: path.join(OUT, 'admin-suspicious.png'), fullPage: true });
await A.click('.sus-list [data-act="sus-hide"][data-id="cheat-1"]');
check('Hide asks first, and hides nothing yet', await until(async () => /Hide Cheatonia from the other players\?/.test(await text(A, '.sus-list'))) && (await sleep(600), (await restGet('mod/cheat-1')).status === 404));
await A.click('.sus-list [data-act="sus-hide-yes"][data-id="cheat-1"]');
check('and Hide hides it from the other players', await until(async () => { const r = await restGet('mod/cheat-1'); return r.status === 200 && r.body.fields.hidden.booleanValue === true; }));
await ownerDoc('nations/cheat-1', { method: 'DELETE' }); await ownerDoc('mod/cheat-1', { method: 'DELETE' });
await A.evaluate(() => { location.hash = '#nation'; }); await sleep(300);

await B.evaluate(async()=>{await firebase.auth().currentUser.unlink('password');await firebase.auth().currentUser.reload();window.dispatchEvent(new Event('edictum:linked'));});
check('the unlinked fixture returns to Guest eligibility',await until(()=>B.evaluate(()=>G.S.civic?.account.kind==='guest')));
/* ── 8. Google sign-in (Auth emulator) ──────────────────────────────────── */
// the ledger of ambitions offers it, with what it pays; the button opens the account dialog
await nav(B, 'help');
check('a guest’s ledger of ambitions offers linking to Google, for 10 land credits', /Keep your nation on every device[\s\S]*\+10 land/.test(await text(B, '#help-tut [data-k="google"]')),JSON.stringify(await B.evaluate(()=>({name:G.S.nation?.name,onb:G.S.nation?.onb,glk:G.S.nation?.glk,google:G.S.google,account:G.S.civic?.account,view:G.S.view,steps:[...document.querySelectorAll('.stp')].map(e=>e.textContent.trim().slice(0,160))}))));
await B.evaluate(() => { const b = document.querySelector('[data-act="help-tg"][data-k="tut"]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }); // How to play folds its sections (2026-11-20)
await B.click('#help-tut [data-k="google"] [data-act="acct-open"]');
check('its button opens the account dialog', !!(await until(() => B.$('dialog.ed-dlg[open] [data-ed="google"]'))));
await B.keyboard.press('Escape');
// a. A guest with a nation links Google: same uid
const glA0 = await localNation(A);
await openAccount(A);
await googlePopup(A, '[data-ed="google"]', 'alice@example.com');
check('linking keeps the guest’s uid', await until(async () => (await ready(A)) === uidA));
check('the control shows the Google account', await until(async () => /alice@example\.com/.test(await text(A, '.ed-acct-b'))));
check('the dialog says the nation is kept with the account', /Linked/.test(await text(A, '.ed-msg')));
await A.keyboard.press('Escape');
const glA1 = await until(async () => { const n = await localNation(A); return n && n.glk === 1 ? n : null; }, 10000);
/* the step's own gift, net of a new achievement rank in the same save (15 iron and 15 goods, the game's RANK_GIFT, as
   rankGift below): an achievement paid by whichever save comes next can land in the linking save. Pride of the Region
   (mus-yr1, 25 points) comes with the first save in which A leads the region's museums, where every nation scores a
   handful of points and a tie goes by player id, so the save it lands in changes from run to run; on CI it once
   brought a rank, and 20 iron and 20 goods instead of 5 */
const glRanks = glA1 ? await A.evaluate(([a, b]) => Math.max(0, G.RK.achRankOf(b).i - G.RK.achRankOf(a).i), [glA0, glA1]) : 0;
const glGain = r => glA1.stock[r] - glA0.stock[r] - (r === 'iron' || r === 'goods' ? 15 * glRanks : 0);
check('linking completes the first step, once, with 5 iron, 5 timber and 5 goods', !!glA1 && ['iron', 'timber', 'goods'].every(r => glGain(r) > 4.9 && glGain(r) < 6),
  JSON.stringify(glA1 && { before: glA0.stock, after: glA1.stock, ranks: glRanks, achievements: Object.keys(glA1.ach || {}).filter(k => !(glA0.ach || {})[k]) }));
check('and says so, with its 10 land credits', await until(async () => /kept with your linked sign-in\. \+10 land credits/.test(await toasts(A)), 40000)); // behind the battles' toasts

// b. a new device signs in to that account from the founding screen
const E = await player('E');
const uidE0 = await open(E);
check('the founding screen has a sign-in control', /Sign in/.test(await text(E, '.found-head .ed-acct-b')));
check('the founding screen has no nation sync indicator', !(await E.isVisible('.ed-sync')));
await openAccount(E);
await Promise.all([E.waitForNavigation({ timeout: 15000 }), googlePopup(E, '[data-ed="google"]', 'alice@example.com')]);
const uidE = await ready(E);
check('the second device is now A’s account', uidE === uidA && uidE0 !== uidA);
check('and plays A’s nation', await until(async () => (await sideName(E)) === 'Aldoria'));
// On another device, a completed Google step must not re-enter the ordinary tutorial reward loop.
await E.evaluate(() => {
  window.googleStepToasts=[];
  new MutationObserver(()=>{for(const el of document.querySelectorAll('.toast'))if(/Step done: Keep your nation on every device/.test(el.textContent))window.googleStepToasts.push(el.textContent);}).observe(document.body,{childList:true,subtree:true,characterData:true});
  for(let i=0;i<3;i++)window.G.commit(window.G.clone(window.G.S.nation));
});
await sleep(7500);
check('the second device keeps the paid Google reward after repeated saves', (await localNation(E)).glk === 1);
check('repeated saves do not show the ordinary Google step toast again', await E.evaluate(() => window.googleStepToasts.length === 0));

// c. a guest with a nation switches to an account that has one: the guest nation is dissolved
const F = await player('F');
const uidF0 = await open(F);
await found(F, 'Fenwick');
await until(() => nationDoc(uidF0));
await openAccount(F);
await googlePopup(F, '[data-ed="google"]', 'alice@example.com');
await F.waitForSelector('[data-ed="switch"]');
check('switching asks first', /Switch to that Google account/.test(await text(F, '#ed-dlg-h')));
await Promise.all([F.waitForNavigation({ timeout: 15000 }), F.click('[data-ed="switch"]')]);
check('after switching, F plays A’s nation', (await ready(F)) === uidA && await until(async () => (await sideName(F)) === 'Aldoria'));
check('the guest nation left the region, summary and all', (await restGet('nations/' + uidF0)).status === 404 && (await restGet('nationx/' + uidF0)).status === 404 && (await restGet('summaries/' + uidF0)).status === 404);

// d. a guest with a nation switches to an account without one: the nation moves into it
const G = await player('G');
await open(G);
await openAccount(G);
await googlePopup(G, '[data-ed="google"]', 'bob@example.com'); // bob: an account with no nation
const uidBob = await until(async () => { const t = await text(G, '.ed-acct-b'); return /bob@example/.test(t) ? ready(G) : null; });
await G.ctx.close();
const H = await player('H');
const uidH0 = await open(H);
await found(H, 'Hollin');
await until(() => nationDoc(uidH0));
await openAccount(H);
await googlePopup(H, '[data-ed="google"]', 'bob@example.com');
await H.waitForSelector('[data-ed="switch"]');
await Promise.all([H.waitForNavigation({ timeout: 15000 }), H.click('[data-ed="switch"]')]);
check('H is now bob’s account', (await ready(H)) === uidBob);
check('Hollin moved into bob’s account', await until(async () => (await sideName(H)) === 'Hollin') && await until(async () => ((await nationDoc(uidBob)) || {}).name === 'Hollin', 10000));
check('and left its guest account', (await restGet('nations/' + uidH0)).status === 404);

// e. signing out: a fresh guest, the nation stays with the account
check('a Google account has a Sign out button under the account control', await E.isVisible('.side-foot .ed-out'));
check('the sync indicator sits directly above Sign out', await E.locator('.ed-out').evaluate(el => el.previousElementSibling.classList.contains('ed-sync') && !el.previousElementSibling.hidden && el.previousElementSibling.getBoundingClientRect().bottom <= el.getBoundingClientRect().top));
for (const scheme of ['light', 'dark']) {
  await E.emulateMedia({ colorScheme: scheme });
  await E.hover('.side-foot .ed-out');
  for(let attempt=0;;attempt++)try{
    await E.locator('.side-foot').screenshot({ path: path.join(OUT, `signout-button-${scheme}.png`) });break;
  }catch(e){if(attempt>=2||!/not attached|detached/i.test(e.message))throw e;await sleep(100);}
}
await E.emulateMedia({ colorScheme: 'light' });
check('a Guest Nation also has a Sign out button', !!(await B.$('.side-foot .ed-acct')) && await B.isVisible('.ed-out'));
await openAccount(E);
await E.click('[data-ed="signout"]');
check('signing out from the account dialog asks first', /Sign out\?/.test(await text(E, '#ed-dlg-h')));
await E.click('[data-ed="back"]');
check('and Cancel there goes back to the account', /Your linked account/.test(await text(E, '#ed-dlg-h')));
await E.keyboard.press('Escape');
await E.click('.side-foot .ed-out');
await E.waitForSelector('dialog.ed-dlg[open]');
check('the Sign out button asks first too', /Sign out\?/.test(await text(E, '#ed-dlg-h')));
await E.click('[data-ed="close"]');
check('and its Cancel simply closes the dialog', await until(async () => !(await E.$('dialog.ed-dlg[open]'))));
await E.click('.side-foot .ed-out');
await E.waitForSelector('[data-ed="signout-yes"]');
await E.screenshot({ path: path.join(OUT, 'signout-dialog-1280.png') });
await Promise.all([E.waitForNavigation({ timeout: 15000 }), E.click('[data-ed="signout-yes"]')]);
const uidE2 = await ready(E);
check('after signing out, the browser is a new guest', uidE2 && uidE2 !== uidA);
check('on the founding screen, with no nation in this browser', !!(await E.$('#d-name')) && !(await localNation(E)));
check('the account’s nation is still in the region', ((await nationDoc(uidA)) || {}).name === 'Aldoria');

/* ── 9. a full region sends newcomers on ───────────────────────────────── */
// with room for one active nation per region, Meridian (Aldoria, Borvia...) and the Frostmarch (Frostia)
// are full: a newcomer who has not chosen goes to the fullest region with room, here the next in the list
const Z = await player('Z', { cap: 1 });
await open(Z);
const zRegion = await until(async () => { const t = await text(Z, '.hm-qf-reg'); return t && !/Meridian Reach/.test(t) ? t : ''; }, 15000);
check('a newcomer facing a full region is moved to one with room', !!zRegion && !/Frostmarch/.test(zRegion), zRegion);
await ready(Z);
await Z.click('[data-act="hm-browse"][data-v="card"]');
check('the full regions are marked in the region list', await until(async () => /Frostmarch Full/.test(await text(Z, '.hm-br'))));
await Z.evaluate(() => localStorage.setItem('statehood.region', 'meridian'));
await Z.reload(); await ready(Z);
await until(async () => /is full/.test(await text(Z, '.hm-qf .hm-warn')));
await Z.fill('#d-name', 'Latecomer'); await Z.click('#found-btn', { force: true }); // marked aria-disabled: a click still says why
check('founding in a full region is refused, with the reason', await until(async () => /Meridian Reach is full/.test(await text(Z, 'form .err'))) && !(await Z.$('.layout')));
await Z.ctx.close();

/* ── 10. switching region while founding keeps what was filled in ─────── */
const K = await player('K');
const uidK = await open(K);
await K.click('[data-act="hm-custom"]'); await K.waitForSelector('#found-form');
await K.fill('#d-name', 'Keepsake');
await K.fill('#d-motto', 'Nothing Lost');
await K.click('#q0-2');
await K.click('[data-act="found-browse"]');
await K.waitForSelector('.fr-grid [data-act="found-region"][data-id="driftlands"]');
check('the region box has a map browser with every region', (await K.$$('.fr-grid .wr-card')).length === 39);
await Promise.all([K.waitForNavigation(), K.click('.fr-grid [data-act="found-region"][data-id="driftlands"]')]);
await ready(K);
await K.waitForSelector('#found-form');
check('choosing a region in the browser switches to it, and the charter opens again', (await K.evaluate(() => localStorage.getItem('statehood.region'))) === 'driftlands' && !/Meridian Reach/.test(await text(K, '.fr-now')));
check('the name, motto and answers come along', (await K.inputValue('#d-name')) === 'Keepsake' && (await K.inputValue('#d-motto')) === 'Nothing Lost' && (await K.getAttribute('#q0-2', 'aria-checked')) === 'true');
await K.reload(); await ready(K);
check('a reload keeps the draft too', (await K.inputValue('#d-name')) === 'Keepsake');
await K.click('[data-act="hm-custom"]'); await K.waitForSelector('#found-form');
await K.click('.fr-more summary');
await Promise.all([K.waitForNavigation(), K.click('.fr-list [data-act="found-region"][data-id="frostmarch"]')]);
await ready(K); await K.waitForSelector('#found-form');
check('the region list at the top keeps it as well', (await K.inputValue('#d-name')) === 'Keepsake' && (await K.evaluate(() => localStorage.getItem('statehood.region'))) === 'frostmarch');
await found(K, 'Keepsake');
check('the nation is founded in the chosen region, with its motto', await until(async () => { const d = await nationDoc(uidK); return d && d.reg === 'frostmarch' && d.rec.motto === 'Nothing Lost'; }));
check('and the draft is cleared once founded', (await K.evaluate(() => sessionStorage.getItem('statehood.draft'))) === null);
await K.ctx.close();

/* ── 10b. full-screen maps ──────────────────────────────────────────────── */
const FS = await player('FS', { recovery: true }); // its recovery dialog would take the Escape key below
await open(FS);
const fills = () => FS.evaluate(() => { const w = document.querySelector('.map-wrap.is-full'); if (!w) return false; const r = w.getBoundingClientRect(); return r.width >= innerWidth - 1 && r.height >= innerHeight - 1 && document.documentElement.classList.contains('map-full-open'); });
await found(FS, 'Fullview', { newPlayer: true });
await FS.waitForSelector('#ed-recovery-code', { timeout: 25000 }); await FS.click('[data-ed="recovery-saved"]');
await FS.click('.fd-map [data-act="map-fs"]');
check('the first edict’s map has a Full screen button that fills the window', await until(fills));
check('its bar says to tap a pin or any free hex for the capital', /will stand: tap a pin or any free hex/.test(await text(FS, '.map-fs-bar')), await text(FS, '.map-fs-bar'));
await FS.keyboard.press('Escape');
check('Esc leaves full screen', await until(async () => !(await FS.$('.map-wrap.is-full')) && !(await FS.evaluate(() => document.documentElement.classList.contains('map-full-open')))));
await FS.click('[data-act="answer"][data-id="fd-settle"][data-o="0"]'); await FS.waitForSelector('.result'); await establish(FS); await nav(FS, 'nation');
/* the capital goes up once the region is known (landWait, bounded): if the map never comes, say what the page was waiting for */
if (!(await until(() => FS.$('.map-fs-mini'), 30000))) console.log('mini map missing', JSON.stringify(await FS.evaluate(() => ({ mode: G.S.mode, loc: G.S.nation.loc, wait: G.LAND().landWait(), q: G.LAND().landQ(), msg: G.S.mapMsg, world: Object.keys(G.S.world || {}).length, start: window.__edictum && { state: window.__edictum.state, off: window.__edictum.off, why: window.__edictum.why } }))));
await FS.click('.map-fs-mini');
check('a nation page’s territory map opens full screen, as a map you can move and zoom', await until(async () => !!(await FS.$('.map-wrap.is-full canvas[data-map="visit"]')) && !!(await FS.$('.map-wrap.is-full [data-act="map-zoom"]')) && await fills()));
check('its bar names the nation', /Fullview/.test(await text(FS, '.map-fs-bar')));
await FS.click('.map-wrap.is-full [data-act="map-zoom"][data-d="1"]');
check('zooming in full screen keeps it open', await until(fills));
await FS.click('.map-wrap.is-full [data-act="map-fs-world"]');
check('Open in the world map goes there and leaves full screen', await until(async () => (await FS.evaluate(() => location.hash)) === '#map' && !(await FS.$('.map-wrap.is-full'))));
// the world map itself, with its panel floating over it
const fillsMain = () => FS.evaluate(() => { const w = document.querySelector('.map-wrap.is-full'); if (!w || !w.querySelector('canvas[data-map="main"]')) return false; const r = w.getBoundingClientRect(); return r.width >= innerWidth - 1 && r.height >= innerHeight - 1; });
await FS.click('.map-main [data-act="map-fs"]');
check('the world map’s Full screen button fills the window', await until(fillsMain));
check('its bar names the region and the date', /^Map of \S/.test(await text(FS, '.map-fs-bar .map-fs-t')) && /\d/.test(await text(FS, '.map-fs-bar .map-fs-loc')));
check('and the map’s panel floats over it, clear of the controls', await FS.evaluate(() => { const p = document.getElementById('map-panel'), c = document.querySelector('.map-wrap.is-full .map-ctrl'); if (!p || !c) return false; const a = p.getBoundingClientRect(), b = c.getBoundingClientRect(); return getComputedStyle(p).position === 'fixed' && a.width > 200 && a.right <= b.left; }));
await FS.waitForTimeout(400);
await FS.screenshot({ path: path.join(OUT, 'map-full-1280.png') });
await FS.click('.map-wrap.is-full [data-act="map-zoom"][data-d="1"]');
check('zooming the world map in full screen keeps it open', await until(fillsMain));
await FS.click('.map-fs-bar [data-act="map-fs-close"]');
check('Close leaves full screen, on the map page', await until(async () => !(await FS.$('.map-wrap.is-full')) && (await FS.evaluate(() => location.hash)) === '#map'));
await FS.ctx.close();

/* ── 10c. the front page ────────────────────────────────────────────────── */
// The page itself (build.py) opens with the front page's headline, as the game then draws it (front-page-e2e.mjs has the rest).
const raw = await (await fetch(BASE + '/')).text();
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const rawOf = re => { const m = raw.match(re); return m ? plain(m[1]) : null; };
const HP = await player('HP');
await open(HP);
await HP.waitForSelector('#hm-try');
const drawn = await HP.evaluate(() => ({ title: document.title, h1: document.querySelector('.hm-h1').textContent, sub: document.querySelector('.hm-sub').textContent, free: document.querySelector('.hm-show .hm-free').textContent }));
check('before the game’s script runs, the page shows the front page’s title, headline and words as the game draws them',
  rawOf(/<title>([^<]*)<\/title>/) === drawn.title && rawOf(/class="found hm home-static">[\s\S]*?<h1 class="display hm-h1">([^<]*)<\/h1>/) === drawn.h1
  && rawOf(/<p class="lede hm-sub">([^<]*)<\/p>/) === drawn.sub && rawOf(/<p class="hm-free">([^<]*)<\/p>/) === drawn.free && drawn.h1 === 'Every nation begins with a decision.',
  JSON.stringify(drawn).slice(0, 200));
check('it tells search engines what the game is', /"@type": "VideoGame"/.test(raw));
// a sample edict, worded for the nation being drafted, that changes nothing
await HP.fill('#d-name', 'Quillon');
const cur = await HP.evaluate(() => G.S.draft.currency);
check('the sample edict is worded for the nation being drafted, in its currency', await until(async () => /Quillon/.test(await text(HP, '#hm-try .form-code')) && new RegExp('counterfeit ' + cur + ' notes').test(await text(HP, '#hm-try'))), cur);
await HP.click('#hm-try [data-act="hm-try"][data-o="2"]');
check('answering it shows the decree and what it would change', await until(async () => /of Quillon, notes featuring a cat are accepted as legal tender/.test(await text(HP, '.hm-fx')) && /Weirdness/.test(await text(HP, '.hm-chg'))));
const try1 = await text(HP, '.hm-try-t');
await HP.click('[data-act="hm-next"]');
check('Try another edict brings a different one, unanswered', await until(async () => (await text(HP, '.hm-try-t')) !== try1 && !!(await HP.$('#hm-try [data-act="hm-try"]'))));
check('nothing chosen there founds or changes a nation', !(await localNation(HP)));
check('the founding card says where it founds', /Founding in Meridian Reach/.test(await text(HP, '.hm-qf-reg')));
await HP.click('#found-btn');
check('Quick Found founds the nation', await until(async () => !!(await HP.$('.layout')) && ((await localNation(HP)) || {}).name === 'Quillon'));
check('the title follows the game’s pages again', await until(async () => / · Edictum$/.test(await HP.title()) && (await HP.title()) !== drawn.title));
await HP.route(/\/assets\/game(-test)?\./, r => r.abort());
await HP.reload();
check('a returning player gets a loading screen for a failed download, not the front page', await HP.evaluate(() => document.documentElement.classList.contains('ed-back')) && await until(() => HP.isVisible('.boot')) && !(await HP.isVisible('.home-static')));
await HP.ctx.close();
// on a phone, in the charter: the preview makes way, and a bar at the foot keeps the Found button in reach
const HQ = await player('HQ', { vp: { width: 390, height: 844 } });
await open(HQ);
await HQ.click('[data-act="hm-custom"]'); await HQ.waitForSelector('#found-form');
await HQ.fill('#d-name', 'Barnstow'); await HQ.evaluate(() => document.activeElement.blur());
check('on a phone a bar at the foot shows the nation and its Found button', await until(async () => /Barnstow/.test(await text(HQ, '#found-bar')) && await HQ.isVisible('#found-now-bar')));
check('the preview card makes way for the form', !(await HQ.isVisible('.found-side')));
await HQ.focus('#d-motto');
check('the bar keeps out of the way while typing', await until(async () => !(await HQ.isVisible('#found-now-bar'))));
await HQ.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, document.body.scrollHeight); });
check('and while the charter’s own Found button is on screen', await until(async () => !(await HQ.isVisible('#found-now-bar'))));
await HQ.evaluate(() => window.scrollTo(0, 0));
await until(() => HQ.isVisible('#found-now-bar'));
await HQ.click('#found-now-bar');
check('the bar’s button founds the nation from the top of the page', await until(async () => ((await localNation(HQ)) || {}).name === 'Barnstow'));
await HQ.ctx.close();

/* ── 10d. national symbols open as the population grows ─────────────────── */
// browser-only, so the test can set the population in the browser's copy of the nation
const SY = await player('SY', { block: /\/assets\/firebase\.|\/vendor\/firebase\/|\/__\/firebase\//, inject: false });
await open(SY);
await found(SY, 'Symbolia');
const toCz = async () => { await czSection(SY, 'y'); await SY.waitForSelector('#cz-sym-form'); };
const setPop = async p => { await SY.evaluate(p => { const n = JSON.parse(localStorage.getItem('statehood.nation.v1')); n.pop = p; n.popAt = Date.now(); localStorage.setItem('statehood.nation.v1', JSON.stringify(n)); }, p); await SY.reload(); await SY.waitForSelector('.layout'); };
const saveSym = async () => { await SY.keyboard.press('Tab'); await sleep(300); }; // a symbol saves when its box is left
await toCz();
check('at 5 million people the holiday is open and the flower waits for 5.5 million', await SY.isEnabled('#cz-s-hol') && await SY.isDisabled('#cz-s-flower') && /Unlocks at 5\.5 million people/.test(await SY.getAttribute('#cz-s-flower', 'placeholder') || '') && await SY.isDisabled('#cz-s-nick'));
await SY.fill('#cz-s-hol', 'Founding Day'); await saveSym();
const sy0 = await localNation(SY);
check('saving the holiday unlocks nothing yet', ((sy0.cz || {}).sy || {}).hol === 'Founding Day' && !(sy0.syu || []).length && !!sy0.stock);
await setPop(7.2); await toCz();
check('at 7.2 million the flower, tree and bird are open, the instrument not yet', await SY.isEnabled('#cz-s-flower') && await SY.isEnabled('#cz-s-tree') && await SY.isEnabled('#cz-s-bird') && await SY.isDisabled('#cz-s-inst'));
await SY.fill('#cz-s-flower', 'Edelweiss'); await saveSym();
const sy1 = await until(async () => { const n = await localNation(SY); return n && (n.syu || []).length ? n : null; });
// the population jump can also finish a tutorial task in the same save (a city grown past its first blocks): its gift is not the College's
const tutGift = (a, b, r) => SY.evaluate(([a, b, r]) => { const t = x => (x && x.tut) || {}, was = new Set(t(a).lc || []), now = t(b).lc || [], ch = t(a).ch || '';
  return G.TUTL.lists.reduce((sum, L) => sum + L.tasks.filter(s => !was.has(s.k) && now.includes(s.k)).reduce((x, s) => x + ((s.gift || {})[r] || 0), 0)
    + (!ch.includes(L.c) && (t(b).ch || '').includes(L.c) ? (L.bonus.gift[r] || 0) : 0), 0); }, [a, b, r]);
/* a new achievement rank brings iron and goods too (goods balance): left out, as the tutorial's gifts are */
const rankGift = (a, b, r) => SY.evaluate(([a, b, r]) => { if (r !== 'iron' && r !== 'goods') return 0; const k = x => x && x.ach ? G.RK.achRank(G.RK.achPoints(x)).i : 0; return 15 * Math.max(0, k(b) - k(a)); }, [a, b, r]);
const gain = async (a, b, r) => b.stock[r] - a.stock[r] - await tutGift(a, b, r) - await rankGift(a, b, r);
check('the next save grants the three, once, with 15 timber and 15 iron', !!sy1 && ['flower', 'tree', 'bird'].every(k => sy1.syu.includes(k)) && sy1.syu.length === 3 && Math.abs(await gain(sy0, sy1, 'timber') - 15) < 0.5 && Math.abs(await gain(sy0, sy1, 'iron') - 15) < 0.5 && ((sy1.cz || {}).sy || {}).flower === 'Edelweiss', JSON.stringify([sy0.stock, sy1 && sy1.stock, sy1 && sy1.syu]));
check('and says so', await until(async () => /Symbolia can now choose its national flower, tree, and bird\. The College of Arms sends 15 timber and 15 iron\./.test(await toasts(SY)), 15000));
await SY.click('.bell'); await SY.waitForSelector('.notif-pop');
check('the bell keeps the notice, from the College of Arms', /College of Arms/.test(await text(SY, '.notif-pop')) && /can now choose its national flower, tree, and bird/.test(await text(SY, '.notif-pop')));
await SY.click('.bell');
await SY.fill('#cz-s-tree', 'Silver birch'); await saveSym();
check('saving again gives nothing more', ((await localNation(SY)).syu || []).length === 3 && Math.abs(await gain(sy1, await localNation(SY), 'timber')) < 0.5);
await SY.locator('#cz-sec-y').screenshot({ path: path.join(OUT, 'symbols-unlocks.png') });
await setPop(25); await toCz(); await SY.fill('#cz-s-inst', 'Hurdy-gurdy'); await saveSym(); // symbols save when a box changes
const sy2 = await until(async () => { const n = await localNation(SY); return n && (n.syu || []).length === 6 ? n : null; });
check('at 25 million the instrument, colours and capital nickname follow', !!sy2 && Math.abs(await gain(sy1, sy2, 'iron') - 15) < 0.5);
await setPop(5.1); await toCz();
check('and a nation that shrinks keeps what it opened', await SY.isEnabled('#cz-s-flower') && await SY.isEnabled('#cz-s-nick'));
await SY.ctx.close();

/* ── 10e. the pace of edicts, and holiday mode ──────────────────────────── */
// browser-only, so the test can move the clocks in the browser's copy of the nation
const HM = await player('HM', { block: /\/assets\/firebase\.|\/vendor\/firebase\/|\/__\/firebase\//, inject: false });
await open(HM);
await found(HM, 'Restford');
const toSettings = async () => { await HM.evaluate(() => { location.hash = '#settings/edicts'; }); await HM.waitForSelector('#s-freq'); };
const edit = async f => { await HM.evaluate(src => { const n = JSON.parse(localStorage.getItem('statehood.nation.v1')); (0, eval)(src)(n, Date.now()); localStorage.setItem('statehood.nation.v1', JSON.stringify(n)); }, f.toString()); await HM.reload(); await HM.waitForSelector('.layout, #dorm-name'); };
const cards = async () => { await HM.evaluate(() => { location.hash = '#edicts'; }); await sleep(400); return (await HM.$$('.issue-card')).length; };
/* the desk is filled a moment after the page is drawn, later on a busy machine (CI, 22 Dec 2026): wait for that many, and see that no more follow */
const dealt = async n => !!(await until(async () => (await cards()) === n, 10000)) && (await cards()) === n;
await toSettings();
check('edicts come every 30 minutes, hour, 4, 8 or 12 hours, or once a day, 30 minutes for a new nation', JSON.stringify(await HM.$$eval('#s-freq option', o => o.map(x => x.textContent))) === JSON.stringify(['Every 30 minutes', 'Every hour', 'Every 4 hours', 'Every 8 hours', 'Every 12 hours', 'Once a day']) && (await HM.inputValue('#s-freq')) === '30');
await edit((n) => { n.freq = 2; });
await toSettings();
check('a nation saved at the old two minutes loads at thirty', (await HM.inputValue('#s-freq')) === '30');
// starting holiday mode from Settings, with a time and date
const back = await HM.evaluate(() => { const d = new Date(Date.now() + 3 * 864e5), p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; });
await HM.locator('#away-box').screenshot({ path: path.join(OUT, 'holiday-off.png') });
await HM.fill('#away-to', back); await HM.click('[data-act="away-start"]');
const hm1 = await until(async () => { const n = await localNation(HM); return n && n.away ? n : null; });
check('holiday mode starts, until the chosen time', !!hm1 && Math.abs(hm1.away.b - new Date(back).getTime()) < 60e3 && hm1.away.a <= Date.now());
check('Settings says until when, with a way to end it', /On holiday until/.test(await text(HM, '#away-box')) && !!(await HM.$('[data-act="away-end"]')));
await HM.locator('#away-box').screenshot({ path: path.join(OUT, 'holiday-on.png') });
await HM.evaluate(() => { location.hash = '#nation'; }); await sleep(300);
check('the nation page says so', /Holiday mode/.test(await HM.$$eval('.notice', ns => ns.map(x => x.textContent).join(' | '))));
check('and the Edicts page', (await cards(), /Holiday mode: no new edicts until/.test(await text(HM, '.vh'))));
// the edict clock: three hours away from an empty desk, ten minutes after the last edict
await edit((n, now) => { n.inbox = []; n.issueClock = now - 190 * 6e4; n.away = { a: now - 180 * 6e4, b: now + 3 * 864e5 }; });
check('while away no new edicts arrive', (await cards()) === 0);
await edit((n, now) => { n.inbox = []; n.issueClock = now - 190 * 6e4; n.away = { a: now - 180 * 6e4, b: now - 60 * 6e4 }; });
check('after a two-hour holiday only the edict time outside it counts: 70 minutes, two edicts', await dealt(2));
await edit((n, now) => { n.inbox = []; n.issueClock = now - 190 * 6e4; delete n.away; });
check('without a holiday the same three hours fill the desk', await dealt(5));
// ending early, and the month limit
await edit((n, now) => { n.away = { a: now - 60 * 6e4, b: now + 2 * 864e5 }; });
await toSettings(); await HM.click('[data-act="away-end"]');
check('holiday mode can end early', await until(async () => { const n = await localNation(HM); return n.away && Math.abs(n.away.b - Date.now()) < 60e3; }) && await until(async () => /Welcome back/.test(await toasts(HM)), 10000));
const far = await HM.evaluate(() => { const d = new Date(Date.now() + 40 * 864e5), p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; });
await HM.fill('#away-to', far); await HM.click('[data-act="away-start"]');
check('and lasts up to a month', await until(async () => /lasts up to a month/.test(await text(HM, '#away-box .err'))) && !((await localNation(HM)).away.b > Date.now() + 864e5));
// the inactivity clock: 60 days since the last save is dormant (50 is the limit), unless 27 of them were a holiday. The clock
// starts at FADE.epoch, 30 November 2026, so the test sets that back (read when edit() loads the page again); and the nation
// was founded well before its last save: one hardly played sleeps after 30 days, holiday or not, from 30 December 2026 on
await HM.ctx.addInitScript(() => { window.EDICTUM_FADE_EPOCH = Date.UTC(2026, 0, 1); });
await edit((n, now) => { n.founded = now - 120 * 864e5; n.updatedAt = now - 60 * 864e5; delete n.away; });
check('60 days without a save: the nation sleeps', !!(await HM.$('#dorm-name')));
await edit((n, now) => { n.founded = now - 120 * 864e5; n.updatedAt = now - 60 * 864e5; n.away = { a: now - 55 * 864e5, b: now - 28 * 864e5 }; });
check('but a 27-day holiday in that time keeps it awake', !(await HM.$('#dorm-name')) && !!(await HM.$('.layout')));
await HM.ctx.close();
// a nation on holiday: its summary counts the holiday (e), and the regions' counts follow it
const HW = await player('HW');
const uidHW = await open(HW);
await found(HW, 'Lakeshore');
// a nation founded now that leaves its capital to the founding edict, settling beside Lakeshore's claims later
const NS = await player('NS');
const uidNS = await open(NS);
await found(NS, 'Latecomer', { newPlayer: true });
// a claim is stamped with the server's time in the save that first carries it
const fv = v => Number(v && (v.integerValue ?? v.doubleValue));
await nav(HW, 'issues'); await until(() => HW.$('.issue-card')); await HW.click('.issue-card');
await HW.waitForSelector('.edict [data-act="answer"]'); await HW.click('.edict [data-act="answer"][data-o="0"]'); await HW.waitForSelector('.result');
await nav(HW, 'map'); // with its first hexes unclaimed, the map opens on the land card's picked block
const lcHW = await until(() => HW.$('#lc-coach [data-act="lc-block"]'), 10000); if (lcHW) await HW.click('#lc-coach [data-act="lc-block"]');
const clHW = await until(async () => { const n = await localNation(HW); return n && Array.isArray(n.claims) && n.claims.length ? n.claims : null; }, 10000);
const stHW = clHW && await until(async () => { const r = await restGet(`stamps/meridian/c${clHW[0].c}/${uidHW}`); return r.status === 200 ? r.body.fields : null; }, 15000);
check('a claim is stamped with the server’s time in the save that carries it', !!stHW && Math.abs(new Date(stHW.t.timestampValue).getTime() - clHW[0].t) < 60e3, JSON.stringify({ lc: !!lcHW, cl: clHW && clHW.length, st: stHW }));
const docHW = await until(async () => { const r = await restGet('nations/' + uidHW); const f = r.status === 200 && r.body.fields; return f && f.cl && fv(f.cl) >= 1 ? f : null; }, 15000);
check('its save carries the headline numbers the rules bound', !!docHW && fv(docHW.pop) > 4 && fv(docHW.army) > 0 && fv(docHW.cl) === clHW.length, JSON.stringify(docHW && { pop: docHW.pop, army: docHW.army, cl: docHW.cl }));
// a capital keeps 3 hexes from another nation's claims; one placed there all the same (a browser that had not yet
// seen them) leaves them be, for every player: they were made before it, though after its nation's founding
const cellsHW = clHW.map(e => e.c);
const nearHW = await until(() => NS.evaluate(([id, cs]) => {
  const T = G.territory(), i = T.byId[id]; if (i === undefined || !cs.every(c => T.owner[c] === i)) return null;
  for (const c of cs) for (const [y] of G.MD.ringCells(c, 2)) if (T.owner[y] === -1 && /land claimed by Lakeshore/.test(G.MD.pickProblem(y, T))) return y;
  return null;
}, [uidHW, cellsHW]), 15000);
check('a capital may not be placed within 2 hexes of another nation’s claims', nearHW != null);
if (nearHW != null) await NS.evaluate(c => { const n = G.clone(G.S.nation); n.loc = G.locOf(c); G.commit(n); G.PG.saveSoon(); G.render(); }, nearHW);
const heldBy = (p, n) => until(() => p.evaluate(([id, ns, cs]) => {
  const w = ns === G.S.uid ? G.S.nation : G.S.world[ns]; if (!w || !w.loc) return null;
  const T = G.territory(), i = T.byId[id]; return { held: cs.filter(c => T.owner[c] === i).length, capAt: w.capAt || 0 };
}, [uidHW, uidNS, cellsHW]), 15000).then(r => check(`${n}: claims made before a capital beside them stay their claimer’s`, r && r.held === cellsHW.length && r.capAt > Math.max(...clHW.map(e => e.t)), JSON.stringify(r)));
await heldBy(HW, 'for the claimer'); await heldBy(NS, 'for the late settler');
await NS.ctx.close();
await HW.evaluate(() => { location.hash = '#settings/edicts'; }); await HW.waitForSelector('#away-to');
const backHW = await HW.evaluate(() => { const d = new Date(Date.now() + 5 * 864e5), p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; });
await HW.fill('#away-to', backHW); await HW.click('[data-act="away-start"]');
const fnum = v => Number(v && (v.integerValue ?? v.doubleValue));
const sumHW = await until(async () => { const r = await restGet('summaries/' + uidHW); const f = r.status === 200 && r.body.fields; return f && f.e ? f : null; }, 15000);
check('a nation on holiday has a summary that counts the holiday', !!sumHW && Math.abs(fnum(sumHW.e) - new Date(backHW).getTime()) < 120e3, JSON.stringify(sumHW));
await HW.ctx.close();
// as if it were saved 260 days ago, 20 days before a holiday ended: asleep by its save, awake by the holiday
const nowHW = Date.now(), sinceHW = nowHW - 250 * 864e5;
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/summaries/${uidHW}?updateMask.fieldPaths=t&updateMask.fieldPaths=e`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { t: { integerValue: String(nowHW - 260 * 864e5) }, e: { integerValue: String(nowHW - 240 * 864e5) } } }) });
const cnt = w => B.evaluate(async w => (await window.claude.use('db')).count('summaries', w), w);
check('other regions count it as awake: saved before the cut-off, kept awake by its holiday', (await cnt([['reg', '==', 'meridian'], ['t', '<=', sinceHW], ['e', '>', sinceHW]])) === 1);

/* ── 10b. start-up truth and the listener registry (Operation Initium Maxima, ideas 8 and 10) ── */
// after the long session above: every listener named, none refused as a duplicate (src/shim.js, lstOpen)
const lsLong = await A.evaluate(() => window.__edictum.listeners());
check('a long session’s listeners are all named, and none was refused as a duplicate', lsLong.unnamed === 0 && lsLong.refused === 0 && lsLong.list.every(x => /^[a-z]+\.[a-z0-9-]+$/.test(x.name)),
  JSON.stringify({ live: lsLong.live, started: lsLong.started, refused: lsLong.refused, unnamed: lsLong.unnamed, names: lsLong.list.map(x => x.name) }));
await A.goto(BASE + '/#nation'); await A.reload(); await ready(A);
await until(async () => await text(A, '.ed-sync') === 'Synced', 20000);
const bootA = await A.evaluate(() => ({ boot: window.__edictum.boot, ms: window.__edictum.bootMs, dim: document.documentElement.classList.contains('ed-syncing'),
  keep: localStorage.getItem('edictum.navKeep'), ls: window.__edictum.listeners() }));
check('a reload paints from this browser’s copy, and the first read settles it: nothing is left dimmed', bootA.boot === 'ready' && bootA.ms > 0 && !bootA.dim, JSON.stringify({ boot: bootA.boot, ms: bootA.ms, dim: bootA.dim }));
check('the menu is kept for the next start', !!bootA.keep && JSON.parse(bootA.keep).g.length > 0);
check('after a reload too, every listener is named and none refused', bootA.ls.live >= 5 && bootA.ls.unnamed === 0 && bootA.ls.refused === 0, JSON.stringify({ live: bootA.ls.live, refused: bootA.ls.refused, names: bootA.ls.list.map(x => x.name) }));

/* ── 11. how it looks ───────────────────────────────────────────────────── */
for (const [vp, dark] of [[{ width: 1280, height: 900 }, false], [{ width: 390, height: 844 }, true]]) {
  const S = await player('S' + vp.width, { vp, dark });
  await open(S);
  await S.screenshot({ path: path.join(OUT, `found-${vp.width}.png`) });
  await found(S, vp.width > 600 ? 'Shotland' : 'Phoneland');  // names are unique per region
  const box = await S.$('.ed-acct');
  await box.scrollIntoViewIfNeeded();
  await S.screenshot({ path: path.join(OUT, `control-${vp.width}.png`) });
  await openAccount(S);
  await S.screenshot({ path: path.join(OUT, `dialog-${vp.width}.png`) });
  check(`no sideways scroll with the dialog open at ${vp.width}`, (await S.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await S.ctx.close();
}

console.log('elapsed', Math.round((Date.now() - t0) / 1000) + 's', 'screenshots and files in', OUT, errors.length ? '' : '');
await finish();
