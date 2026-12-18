import { BASE, OUT, FS_HOST, PROJECT, player, open, ready, found, localNation, nationDoc, until, check, finish, setClaims, text, restGet, restListAdmin, clearEmulators, nav, openAccount, accountExists } from './lib.mjs';
const toasts = p => p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));
await clearEmulators();
const A = await player('admin'), B = await player('player');
// Live, Google's front end adds the address a request came from; the emulators have none, so this stands in for it.
await B.route('**/europe-west1/accounts', route => route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': '203.0.113.20' } }));
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Playerland');
await until(async () => { const n = await localNation(B); return n?._rev > 0 && !n._dirty; }, 15000);
const original = await nationDoc(uidB);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
const page = async view => { await A.click(`.adm-nav [data-v="${view}"]`); await until(async () => !await A.$('.adm-main [role="status"]')); };
await page('admin-players'); await A.fill('#admin-q', 'PLAYERLAND'); await A.click('#admin-search button[type="submit"], #admin-search button:not([type])');
check('search finds a nation regardless of capitalization', await until(async () => !await A.$('.adm-main [role="status"]') && /Playerland/.test(await text(A, '.adm-main .adm-ptbl')) && !/Adminland/.test(await text(A, '.adm-main .adm-ptbl'))));
await A.click(`[data-act="admin-inspect"][data-id="${uidB}"]`);
check('player details show the UID and independently confirmed save revision', await until(async () => { const d = await text(A, '.adm-detail'); return d.includes(uidB) && /Last confirmed save/.test(d) && /Server revision/.test(d) && !/No confirmed save/.test(d); }));
const detail = () => text(A, '.adm-detail');
// The player opens on a page of its own (5 Dec 2026): a tab must be open before its buttons can be pressed, and
// Back returns to where the player was opened from.
const ptab = async k => { await A.click(`.adp-tab[data-v="${k}"]`); await until(async () => await A.getAttribute(`.adp-tab[data-v="${k}"]`, 'aria-selected') === 'true'); };
const back = async () => { if (await A.$('[data-act="adp-back"]')) { await A.click('[data-act="adp-back"]'); await until(async () => !!await A.$('#admin-q')); } };
check('the player opens on a page of its own: Back to the results, six tabs, and no search form or list under it', /Back to the results/.test(await text(A, '.adp-back')) && await A.locator('.adp-tab').count() === 6 && !await A.$('.adm-ptbl') && !await A.$('#admin-q'));
check('its link names the player, and the tab once one is chosen', await A.evaluate(u => location.hash === '#admin-players/' + u, uidB));
check('player details show the account behind the nation: a guest, no linked sign-ins, and its last sign-in', /Account type\s*Guest/.test(await detail()) && /Linked sign-ins\s*None/.test(await detail()) && /Last sign-in\s*\d/.test(await detail()) && /Last token refresh/.test(await detail()));
check('and the IP address it last played from, recorded by the server', /IP address\s*203\.0\.113\.20 last seen .*kept 90 days/.test(await detail()), (await detail()).slice(-200));// Moderating a nation straight from its details, with no report: Hide asks for the reason its player is told.
await ptab('mod');
check('a tab is part of the link', await A.evaluate(u => location.hash === '#admin-players/' + u + '/mod', uidB));
await A.click(`[data-act="admin-mod"][data-a="hide"][data-id="${uidB}"]`);
check('hiding from the details asks for the reason first', await until(async () => /Hide Playerland from other players/.test(await text(A, '#admin-mod-ask'))) && await A.evaluate(() => document.activeElement?.id === 'admin-mod-reason'));
await A.click('[data-act="admin-mod-yes"]');
check('a moderation reason is required', await until(async () => /Write a reason first/.test(await detail())) && (await restGet('mod/' + uidB)).status === 404);
await A.fill('#admin-mod-reason', 'Offensive motto'); await A.click('[data-act="admin-mod-yes"]');
check('any nation can be hidden from its details', await until(async () => (await restGet('mod/' + uidB)).status === 200 && /Hidden: Offensive motto/.test(await detail()), 15000));
// Toasts take turns, and a new nation's achievements may be queued first.
check('its player is told why', await until(async () => /moderator has hidden Playerland from other players: Offensive motto/.test(await toasts(B)), 45000));
await A.click(`[data-act="admin-mod"][data-a="unhide"][data-id="${uidB}"]`);
check('Unhide in the details makes it visible again', await until(async () => (await restGet('mod/' + uidB)).status === 404 && !!await A.$(`[data-act="admin-mod"][data-a="hide"][data-id="${uidB}"]`), 15000));
await back();
check('Back returns to the results, the search kept', await until(async () => /Playerland/.test(await text(A, '.adm-main .adm-ptbl'))) && await A.inputValue('#admin-q') === 'PLAYERLAND' && await A.evaluate(() => location.hash === '#admin-players'));
await A.fill('#admin-q', uidB); await A.click('#admin-search button:not([type])');
check('an exact player ID can be searched', await until(async () => !await A.$('.adm-main [role="status"]') && /Playerland/.test(await text(A, '.adm-main .adm-ptbl'))));
await A.fill('#admin-q', 'no-such-player-zzzz'); await A.click('#admin-search button:not([type])');
check('search explains when there are no matches', await until(async () => /No matching players/.test(await text(A, '.adm-main'))));
await A.click('[data-act="admin-filter-clear"]');
check('Clear filters empties every column filter', await until(async () => await A.inputValue('#admin-q') === '' && /Playerland/.test(await text(A, '.adm-main .adm-ptbl'))));
await A.selectOption('#admin-act', 'online');
check('the activity column filters to players online now, each marked with the online icon', await until(async () => { const t = await text(A, '.adm-main .adm-ptbl'); return /Playerland/.test(t) && !!await A.$(`tr:has([data-id="${uidB}"]) .adm-on`) && await A.isChecked('#admin-onlyon'); }, 20000));
check('the count of players online is shown', /\d+ online now/.test(await text(A, '.adm-main')));
await A.selectOption('#admin-act', 'old30');
check('a nation active today is not quiet for 30 days', await until(async () => /No matching players/.test(await text(A, '.adm-main .adm-ptbl'))));
await A.selectOption('#admin-act', ''); await until(async () => /Playerland/.test(await text(A, '.adm-main .adm-ptbl')));
await A.selectOption('#admin-reg', 'frostmarch');
check('the region column filters by region', await until(async () => /No matching players/.test(await text(A, '.adm-main .adm-ptbl'))));
await A.click('[data-act="admin-filter-clear"]');
await until(async () => /Playerland/.test(await text(A, '.adm-main .adm-ptbl')));
await A.screenshot({ path: OUT + '/admin-player-search.png', fullPage: true });

await page('admin-health');
check('save health lists reporting sessions and actual server revisions', await until(async () => /Playerland/.test(await text(A, '.adm-main .tbl')) && /Server /.test(await text(A, '.adm-main .tbl')), 20000));
check('save health explains stale/offline reporting limits', /offline cannot send a live report/.test(await text(A, '.adm-main')) && /unseen for five minutes/.test(await text(A, '.adm-main')));
await A.screenshot({ path: OUT + '/admin-save-health.png', fullPage: true });

// A moderation snapshot can arrive after the action's response and its summary recount. It must
// update an already open portal without needing another navigation, timer or manual refresh.
await page('admin-hidden');
const modURL=`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/mod/${uidB}`;
const hide=await fetch(modURL,{method:'PATCH',headers:{authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({fields:{hidden:{booleanValue:true},name:{stringValue:'Playerland'},t:{integerValue:String(Date.now())}}})});
if(!hide.ok)throw new Error('Could not create emulator moderation fixture');
check('an external moderation snapshot updates Hidden nations without a refresh',await until(async()=>!!await A.$(`[data-act="adm-unhide"][data-id="${uidB}"]`)));
await fetch(modURL,{method:'DELETE',headers:{authorization:'Bearer owner'}});
check('restoring visibility also updates the open portal immediately',await until(async()=>!await A.$(`[data-act="adm-unhide"][data-id="${uidB}"]`)));

await page('admin-regions');
await A.waitForSelector('[data-act="region-ask"][data-id="meridian"]');
await A.click('[data-act="region-ask"][data-id="meridian"]');
check('disabled-region status offers Maintenance and Coming soon', (await A.locator('#region-mode-meridian option').allTextContents()).join('|') === 'Maintenance|Coming soon');
await A.fill('#region-reason-meridian', 'Database maintenance test');
check('disabling a region explains that existing progress is retained', /Their nation records are kept/.test(await text(A, '.adm-ask')));
await A.click('[data-act="region-disable"][data-id="meridian"]');
check('admins can disable their own region and retain access to the console', await until(async () => !!await A.$('[data-act="region-enable"][data-id="meridian"]'), 20000));
const message = 'Current region is disabled and undergoing maintainance, check back soon.';
check('an already connected player receives the exact maintenance message', await until(async () => await text(B, '.maintenance .lede') === message));
const after = await nationDoc(uidB);
check('disabling the region preserves the server record and private nation data', after?.rec.name === 'Playerland' && after.rec.motto === original.rec.motto && JSON.stringify(after.rec.stock) === JSON.stringify(original.rec.stock));
const denied = await B.evaluate(async uid => { const db = await window.claude.use('db'), snap = await db.doc('nations/' + uid).get(); try { await db.doc('nations/' + uid).set(snap.data()); return 'saved'; } catch(e) { return e.code; } }, uidB);
check('the save adapter refuses a disabled-region write', denied === 'region_disabled');
await B.evaluate(() => localStorage.removeItem('statehood.nation.v1')); await B.reload(); await ready(B);
check('a returning sign-in without a local nation still receives maintenance', await until(async () => await text(B, '.maintenance .lede') === message, 15000));
const C = await player('new visitor'); await open(C);
await C.click('[data-act="hm-browse"][data-v="card"]');
check('the home region list greys out and disables the closed region', await until(async () => await C.evaluate(() => { const b = document.querySelector('.hm-br [data-act="hm-rc-to"][data-id="meridian"]'); return b?.getAttribute('aria-disabled') === 'true' && /Maintenance/.test(b.textContent); })));
check('the current disabled region cannot be founded, and the card says why', !!await C.$('#found-btn[aria-disabled="true"]') && /undergoing maintainance/.test(await text(C, '.hm-qf .hm-warn')));
await B.screenshot({ path: OUT + '/region-maintenance.png' });
await C.screenshot({ path: OUT + '/disabled-home-regions.png', fullPage: true });
await A.click('[data-act="region-ask"][data-id="meridian"]');
await A.selectOption('#region-mode-meridian', 'coming_soon');
await A.fill('#region-reason-meridian', 'Preparing to launch');
await A.screenshot({ path: OUT + '/admin-region-status-options.png', fullPage: true });
await A.click('[data-act="region-disable"][data-id="meridian"]');
const comingSoon = 'This region is coming soon. Please check back later.';
check('changing a closed region to Coming soon updates its player message', await until(async () => await text(B, '.maintenance .lede') === comingSoon));
check('the home list shows Coming soon and keeps the region disabled', await until(async () => await C.evaluate(() => { const b = document.querySelector('.hm-br [data-id="meridian"]'); return b.getAttribute('aria-disabled') === 'true' && /Coming soon/.test(b.textContent) && !/Maintenance/.test(b.textContent); })));
check('the region panel above the map says it is coming soon', await until(async () => /coming soon/i.test(await text(C, '.hm-rc .hm-warn'))));
await C.locator('.hm-qf').screenshot({ path: OUT + '/region-coming-soon-card.png' });
const blocked = await B.evaluate(async uid => { const db = await window.claude.use('db'), snap = await db.doc('nations/' + uid).get(); try { await db.doc('nations/' + uid).set(snap.data()); return null; } catch(e) { return { code: e.code, message: e.message }; } }, uidB);
check('Coming soon remains blocked and the adapter reports the matching message', blocked?.code === 'region_disabled' && blocked.message === comingSoon);
await B.reload(); await ready(B);
check('returning players also receive the Coming soon message', await until(async () => await text(B, '.maintenance .lede') === comingSoon));
await A.click('[data-act="region-ask"][data-id="meridian"]');
check('editing an unavailable region preserves its selected status', await A.inputValue('#region-mode-meridian') === 'coming_soon');
await A.selectOption('#region-mode-meridian', 'maintenance');
await A.click('[data-act="region-disable"][data-id="meridian"]');
check('switching back restores Maintenance without reopening the region', await until(async () => await text(B, '.maintenance .lede') === message && !!await A.$('[data-act="region-enable"][data-id="meridian"]')));
await A.click('[data-act="region-enable"][data-id="meridian"]');
check('reenabling restores the existing player automatically', await until(async () => !!await B.$('.layout') && (await localNation(B))?.name === 'Playerland', 15000));
check('reenabling makes the home region available again', await until(async () => !await C.$('.hm-br [data-id="meridian"][aria-disabled="true"]') && !await C.$('#found-btn[aria-disabled="true"]')));
await C.evaluate(() => G.render());
check('the home region list stays open through a background redraw', await until(async () => !!await C.$('#hm-browse-card .hm-br-b')));

await page('admin-audit'); await A.fill('#admin-audit-target', 'meridian'); await A.click('#admin-audit-filter button:not([type])');
check('the audit log records region changes, authenticated admin and reason', await until(async () => { const t = await text(A, '.adm-main .tbl'); return t.includes(uidA) && /region disabled/.test(t) && /region enabled/.test(t) && /Database maintenance test/.test(t) && /completed/.test(t); }));
check('the audit log distinguishes both disabled statuses', /Coming soon/.test(await text(A, '.adm-main .tbl')) && /Maintenance/.test(await text(A, '.adm-main .tbl')));
check('players cannot read the admin audit log', await B.evaluate(async () => { try { await (await window.claude.use('db')).collection('adminAudit').get(); return false; } catch(e) { return e.code === 'not_granted'; } }));
const events = await restListAdmin('adminAudit');
check('even an admin client cannot rewrite an audit event', await A.evaluate(async id => { try { await (await window.claude.use('db')).doc('adminAudit/' + id).set({ actor: 'forged' }); return false; } catch(e) { return e.code === 'not_granted'; } }, events[0].id));
await A.screenshot({ path: OUT + '/admin-audit-log.png', fullPage: true });

await page('admin-edicts');
const edictCount = async sel => Number((await text(A, sel)).replace(/\D/g, ''));
const total = await edictCount('.adm-kpi b');
check('All edicts lists every edict, grouped by category', total > 1800 && await A.locator('.adme-row').count() === total && await A.locator('.adme-cat').count() === 10);
const perCategory = await A.$$eval('[data-act="adme-cat"]:not([data-v="all"]) .chip', cs => cs.reduce((s, c) => s + Number(c.textContent.replace(/\D/g, '')), 0));
check('the category counts add up to the whole catalog', perCategory === total && await edictCount('[data-act="adme-cat"][data-v="all"] .chip') === total);
await A.click('[data-act="adme-cat"][data-v="tech"]');
check('a category shows only its own edicts', await A.locator('.adme-cat').count() === 1 && await A.locator('.adme-row').count() === await edictCount('[data-act="adme-cat"][data-v="tech"] .chip'));
await A.click('[data-act="adme-cat"][data-v="all"]');
await A.fill('#adme-q', 'Cheese Sovereignty');
const visible = () => A.$$eval('.adme-row:not([hidden])', rs => rs.map(r => r.dataset.id).sort().join(','));
check('search narrows the list without losing the typed text', await until(async () => await visible() === 'ter-cheese-1,ter-cheese-2') && await A.inputValue('#adme-q') === 'Cheese Sovereignty' && /2 of [\d,]+ edicts match/.test(await text(A, '#adme-count')));
await A.click('.adme-row[data-id="ter-cheese-1"] summary');
const body = () => text(A, '.adme-row[data-id="ter-cheese-1"] .adme-body');
check('an opened edict shows its question, options, effects and follow-up', await until(async () => /Front for Cheese Sovereignty/.test(await body())) && /Safety \+2/.test(await body()) && /Follow-up after 6 hours: Operation Blue Vein/.test(await body()) && /At random/.test(await body()));
await A.click('.adme-row[data-id="ter-cheese-1"] [data-act="adme-go"]');
const next = () => text(A, '.adme-row[data-id="ter-cheese-2"] .adme-body');
check('a follow-up link opens that edict and clears the search', await until(async () => /Only as a follow-up/.test(await next())) && /Arrives after\s*The Gorgonzola Plot/.test(await next()) && await A.inputValue('#adme-q') === '' && await A.locator('.adme-row:not([hidden])').count() === total);
check('placeholders are marked until names are filled in', /The Smell of \{N\}/.test(await text(A, '.adme-row[data-id="odd-national-scent"] summary')));
await A.check('#adme-fill');
check('names can be filled in as the admin’s own nation would see them', await until(async () => /The Smell of Adminland/.test(await text(A, '.adme-row[data-id="odd-national-scent"] summary'))) && /Only as a follow-up/.test(await next()));
await A.screenshot({ path: OUT + '/admin-all-edicts.png' });
await A.setViewportSize({ width: 390, height: 844 });
check('All edicts fits a phone without horizontal page overflow', await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await A.screenshot({ path: OUT + '/admin-all-edicts-phone.png' });
await A.click('[data-act="adm-menu-open"]');
check('all new tools are available in the phone drawer', await A.locator('.adm-nav [data-v="admin-players"]').isVisible() && await A.locator('.adm-nav [data-v="admin-health"]').isVisible() && await A.locator('.adm-nav [data-v="admin-audit"]').isVisible() && await A.locator('.adm-nav [data-v="admin-edicts"]').isVisible());
await A.click('.adm-nav [data-v="admin-audit"]');
check('the audit page fits a phone without horizontal page overflow', await until(async () => await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth)));
await A.click('[data-act="adm-menu-open"]');
await A.click('.adm-nav [data-v="admin-players"]');
check('player search fits a phone', await until(async () => await A.evaluate(() => document.documentElement.scrollWidth <= innerWidth)));
await A.screenshot({ path: OUT + '/admin-player-search-phone.png' });

// Deleting and banning any nation from its details: each is confirmed first, needs no report, and is audited.
await A.setViewportSize({ width: 1280, height: 900 });
const D = await player('deleted'); const uidD = await open(D); await found(D, 'Deleteland');
await until(async () => (await nationDoc(uidD))?.name === 'Deleteland', 15000);
const inspect = async uid => { await back(); await A.fill('#admin-q', uid); await A.click('#admin-search button:not([type])'); await until(async () => !!await A.$(`.tbl [data-act="admin-inspect"][data-id="${uid}"]`)); await A.click(`.tbl [data-act="admin-inspect"][data-id="${uid}"]`); await until(async () => (await detail()).includes(uid)); };

// A forced rename hides the nation until its player saves another name; staff notes stay with the admins.
const R = await player('renamed'); const uidR = await open(R); await found(R, 'Rudeland');
await until(async () => (await nationDoc(uidR))?.name === 'Rudeland', 15000);
await B.mouse.move(40, 40);/* a player who has been idle a while listens again (quiet tabs) */
check('before a forced rename other players see the nation', await until(async () => await B.evaluate(uid => G.S.world[uid]?.name, uidR) === 'Rudeland', 30000));
await inspect(uidR); await ptab('mod');
await A.click(`[data-act="admin-mod"][data-a="rename"][data-id="${uidR}"]`);
check('forcing a rename is confirmed first, and says the nation is hidden until then', await until(async () => /Ask the player of Rudeland for a new name\? Until they save one, the nation is hidden/.test(await text(A, '#admin-mod-ask'))));
await A.fill('#admin-mod-reason', 'Offensive name'); await A.click('[data-act="admin-mod-yes"]');
check('a forced rename hides the nation', await until(async () => (await restGet('mod/' + uidR)).body?.fields?.rename?.booleanValue === true && /Hidden until the player chooses a new name: Offensive name/.test(await detail()), 15000));
check('the console offers to undo it rather than to rename again', !await A.$(`[data-act="admin-mod"][data-a="rename"][data-id="${uidR}"]`) && /Unhide without a new name/.test(await detail()));
check('other players no longer see it', await until(async () => !await B.evaluate(uid => !!G.S.world[uid], uidR), 30000));
check('its player is asked for a new name, and told why', await until(async () => /Choose a new name for your nation/.test(await text(R, '.ren-due')) && /Offensive name/.test(await text(R, '.ren-due')), 45000));
await R.click('[data-act="go"][data-v="issues"]').catch(() => {});
check('the request stays at the top of every page', await until(async () => !!await R.$('.main .ren-due')));
await R.fill('#ren-name', ' rudéland '); await R.click('#ren-form button');
check('the same name in other capitals or accents is refused', await until(async () => /Choose a name other than the one the moderator asked you to change/.test(await text(R, '.ren-due'))) && await R.evaluate(() => document.activeElement?.id === 'ren-name') && (await restGet('mod/' + uidR)).status === 200);
check('and the reason ends its sentence', /rename Rudeland: Offensive name\. Until you do/.test(await text(R, '.ren-due')));
await R.screenshot({ path: OUT + '/player-forced-rename.png' });
await R.fill('#ren-name', 'Kindland'); await R.click('#ren-form button');
check('saving a new name shows the nation again', await until(async () => (await restGet('mod/' + uidR)).status === 404 && (await nationDoc(uidR))?.name === 'Kindland' && !await R.$('.ren-due'), 30000));
check('its player is told, and other players see the new name', await until(async () => /now called Kindland, and other players can see it again/.test(await toasts(R)) && await B.evaluate(uid => G.S.world[uid]?.name, uidR) === 'Kindland', 45000), await toasts(R));
await inspect(uidR);
check('the console shows the new name and no restriction', await until(async () => /Kindland/.test(await detail()) && /Moderation\s*No restrictions/.test(await detail())));
await ptab('staff');
await A.fill('#admin-note', 'Warned on 31 October about the name.\nBan if it happens again.');
await A.click(`[data-act="admin-note-save"][data-id="${uidR}"]`);
check('a staff note is added to the case file', await until(async () => /Note added/.test(await detail()) && (await restListAdmin('staffNotes')).some(n => n.id === uidR && /Ban if it happens again/.test(JSON.stringify(n.fields.entries)))));
check('and the box is empty again, ready for the next note', await until(async () => await A.inputValue('#admin-note') === ''));
await inspect(uidB); await inspect(uidR);
check('and shown again on inspecting the player, with who wrote it', await until(async () => /Ban if it happens again/.test(await detail()) && /·\s*you/.test(await detail())));
/* a second note stands beside the first rather than replacing it */
await ptab('staff');
await A.fill('#admin-note', 'Looked again on 1 November: nothing since.');
await A.click(`[data-act="admin-note-save"][data-id="${uidR}"]`);
check('a second note joins the first, newest first', await until(async () => {
  const d = await detail();
  return /Looked again on 1 November/.test(d) && /Warned on 31 October/.test(d)
    && d.indexOf('Looked again on 1 November') < d.indexOf('Warned on 31 October');
}));
/* the newest note is the first in the file; deleting it leaves the one before it */
const noteId = await A.evaluate(() => document.querySelector('.adm-notes [data-act="admin-note-drop"]')?.dataset.e || '');
await A.click(`[data-act="admin-note-drop"][data-e="${noteId}"]`);
check('deleting a note asks first', await until(async () => /gone for good/.test(await detail())));
await A.click(`[data-act="admin-note-drop-yes"][data-e="${noteId}"]`);
check('and one note can be deleted without touching the other', await until(async () => {
  const d = await detail();
  return /The note was deleted/.test(d) && !/Looked again on 1 November/.test(d) && /Warned on 31 October/.test(d);
}));
check('the player cannot read them', await R.evaluate(async uid => { try { await (await window.claude.use('db')).doc('staffNotes/' + uid).get(); return false; } catch (e) { return e.code === 'not_granted'; } }, uidR));
check('nor can an admin’s browser outside the console', await A.evaluate(async uid => { try { await (await window.claude.use('db')).doc('staffNotes/' + uid).get(); return false; } catch (e) { return e.code === 'not_granted'; } }, uidR));
await A.screenshot({ path: OUT + '/admin-player-notes.png', fullPage: true });
// Shop packs: an admin gives one for free from the player's page; the player's Shop calls it a gift from the Edictum team.
await inspect(uidB); await ptab('staff'); await A.click('[data-act="adp-give"][data-v="pack"]');
check('the Give panel offers the Shop packs, none of them theirs yet', await until(async () => (await A.locator('#admin-pack-p option').allTextContents()).includes('Mayan Pack') && /Nothing yet/.test(await text(A, '#admin-packs'))), await text(A, '#admin-packs'));
await A.selectOption('#admin-pack-p', 'mayapack'); await A.click(`[data-act="admin-pack"][data-v="on"][data-id="${uidB}"]`);
check('giving a pack asks for a reason first', await until(async () => /Write a reason first/.test(await detail())) && !(await restListAdmin('shopGrant')).some(d => d.id === uidB));
await A.fill('#admin-pack-why', 'Contest prize'); await A.click(`[data-act="admin-pack"][data-v="on"][data-id="${uidB}"]`);
check('a given pack is theirs, and the page says who gave it', await until(async () => /The Mayan Pack is theirs now/.test(await detail()) && /Mayan Pack · given by you.*Contest prize/.test(await text(A, '#admin-packs')), 20000), await text(A, '#admin-packs'));
check('and it is no longer offered to give', !(await A.locator('#admin-pack-p option').allTextContents()).includes('Mayan Pack'));
check('the player is told it is a gift from the Edictum team', await until(async () => /A gift from the Edictum team: the Mayan Pack/.test(await toasts(B)), 45000), await toasts(B));
check('and owns it', await B.evaluate(() => { const d = G.SHOP.SHOP.doc; return !!(d && d.owns && d.owns.mayapack && d.ag && d.ag.mayapack); }));
await A.screenshot({ path: OUT + '/admin-player-packs.png', fullPage: true });
// the Edictum Team writes them a letter, in Messages, for a pack given and for one taken back; never the reason
const teamLetters = () => B.evaluate(() => (G.LTR().dmThreads(Date.now()).get('office-team') || []).map(m => m.x).join(' | '));
check('the Edictum Team writes the player a letter about the gift', await until(async () => /We have given you the Mayan Pack, with our compliments/.test(await teamLetters()), 20000), await teamLetters());
check('unread until they open it', await B.evaluate(() => { const a = G.LTR().dmThreads(Date.now()).get('office-team') || [], s = (G.S.nation.seenDm || {})['office-team'] || 0; return a.some(m => m.t > s); }));
await A.fill('#admin-pack-why', 'Test over'); await A.click(`[data-act="admin-pack"][data-v="off"][data-p="mayapack"][data-id="${uidB}"]`);
check('Take back takes a given pack away, and says the player is told', await until(async () => /The Mayan Pack is taken back\. A letter from the Edictum Team tells them/.test(await detail()) && !/Mayan Pack/.test(await text(A, '#admin-packs')), 20000), await text(A, '#admin-packs'));
check('the player is told on screen and by a second letter', await until(async () => /The Edictum team has taken back the Mayan Pack/.test(await toasts(B)) && /We have taken back the Mayan Pack/.test(await teamLetters()), 45000), await toasts(B));
check('neither letter gives the admin’s reason', !/Contest prize|Test over/.test(await teamLetters()));
check('and the pack is theirs no more', await until(() => B.evaluate(() => { const d = G.SHOP.SHOP.doc; return !!d && !(d.owns && d.owns.mayapack); })));
// Land credits (24 Nov 2026): an admin grants some from the player's page; the player's game adds them once
const lc0 = await B.evaluate(() => G.S.nation.lcb || 0);
await A.click('[data-act="adp-give"][data-v="land"]');
await A.fill('#admin-lc-k', '3'); await A.click(`[data-act="admin-lc"][data-id="${uidB}"]`);
check('granting land credits asks for a reason first', await until(async () => /Write a reason first/.test(await detail())) && !(await restListAdmin('lcGrant')).some(d => d.id === uidB));
await A.fill('#admin-lc-why', 'Refund for land a bug freed'); await A.click(`[data-act="admin-lc"][data-id="${uidB}"]`);
check('the page says they are granted, and lists the grant', await until(async () => /3 land credits granted/.test(await detail()) && /3 on .*Refund for land a bug freed/.test(await detail()), 20000), await detail());
check('the player’s game adds them once, with a line in its record', await until(() => B.evaluate(lc0 => (G.S.nation.lcb || 0) === lc0 + 3 && (G.S.nation.log || []).some(l => l.k === 'lcgift' && l.a === '3' && /Refund/.test(l.fx)), lc0), 30000),
  await B.evaluate(() => ({ lcb: G.S.nation.lcb, log: (G.S.nation.log || []).slice(0, 2) })));
await B.evaluate(() => window.EDICTUM_PROBE.LCG().lcgApply());
check('and never twice', await B.evaluate(lc0 => (G.S.nation.lcb || 0) === lc0 + 3 && (G.S.nation.lcgd || []).length === 1, lc0));
check('the audit log keeps the grant and its reason', await until(async () => (await restListAdmin('adminAudit')).some(d => d.fields.action?.stringValue === 'land_credits_given' && d.fields.target?.stringValue === uidB && /3 land credits: Refund/.test(d.fields.reason?.stringValue || '')), 15000));
await nav(B, 'messages'); await B.click('.conv-list [data-id="office-team"]');
check('Messages shows the Edictum Team’s letters, as the team’s and not the region’s office', await until(async () => /The Edictum Team/.test(await text(B, '.thread-h')) && /The people who make Edictum/.test(await text(B, '.thread-h')) && /We have taken back the Mayan Pack/.test(await text(B, '.thread')) && /writes only to you/.test(await text(B, '.dm-note'))), await text(B, '.thread-h'));
await B.screenshot({ path: OUT + '/player-team-letters.png', fullPage: true });
// given again, for the Shop statistics below
await A.click('[data-act="adp-give"][data-v="pack"]');
await A.fill('#admin-pack-why', 'Contest prize'); await A.selectOption('#admin-pack-p', 'mayapack'); await A.click(`[data-act="admin-pack"][data-v="on"][data-id="${uidB}"]`);
await until(async () => /Mayan Pack · given by you/.test(await text(A, '#admin-packs')), 20000);
// Letters between players: the console lists who a player writes to, and opens one conversation only with a reason.
{ const lt = Date.now() - 600000, put = (by, to, t, x) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/letters/${by}~${to}~${t}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: { by: { stringValue: by }, to: { stringValue: to }, x: { stringValue: x }, t: { integerValue: String(t) }, ts: { timestampValue: new Date(t).toISOString() }, exp: { timestampValue: new Date(Date.now() + 365 * 86400000).toISOString() } } }) });
  await put(uidR, uidB, lt, 'Meet me at the border at dawn.'); await put(uidB, uidR, lt + 60000, 'Bring the timber.');
  await inspect(uidR); await ptab('nation');
  check('a player’s letters stay closed until an admin asks for them', /Show who this player writes to/.test(await detail()) && !/Meet me at the border/.test(await detail()));
  await A.click(`[data-act="admin-lt-list"][data-id="${uidR}"]`);
  check('the console lists who the player writes to, with counts', await until(async () => !!await A.$(`[data-act="admin-lt-pick"][data-id="${uidB}"]`)));
  await A.click(`[data-act="admin-lt-pick"][data-id="${uidB}"]`);
  check('a conversation opens only with a reason', await A.isDisabled('[data-act="admin-lt-read"]'));
  await A.fill('#admin-lt-why', 'Report about threats');
  await A.click('[data-act="admin-lt-read"]');
  check('the conversation shows both sides in order', await until(async () => /Meet me at the border at dawn\.[\s\S]*Bring the timber\./.test(await detail())));
  check('and the look is in the audit log with its reason', await until(async () => (await restListAdmin('adminAudit')).some(e => e.fields.action?.stringValue === 'letters_read' && e.fields.target?.stringValue === uidR && e.fields.reason?.stringValue === 'Report about threats'), 15000));
  await A.screenshot({ path: OUT + '/admin-player-letters.png', fullPage: true });
  await A.click('[data-act="admin-lt-back"]'); }
await inspect(uidD); await ptab('mod');
await A.click(`[data-act="admin-mod"][data-a="remove"][data-id="${uidD}"]`);
check('deleting a nation asks to confirm first, and says what happens', await until(async () => /Delete Deleteland for good\? The nation and its posts are deleted/.test(await text(A, '#admin-mod-ask'))) && !!await nationDoc(uidD));
await A.click('[data-act="admin-mod-no"]');
check('cancelling leaves the nation as it was', !await A.$('#admin-mod-ask') && !!await nationDoc(uidD));
await A.click(`[data-act="admin-mod"][data-a="remove"][data-id="${uidD}"]`);
await A.fill('#admin-mod-reason', 'Impersonating staff'); await A.click('[data-act="admin-mod-yes"]');
check('Delete removes any nation and its records', await until(async () => !await nationDoc(uidD) && (await restGet('summaries/' + uidD)).status === 404 && /Nation deleted by a moderator: Impersonating staff/.test(await detail()), 15000));
check('the deleted nation leaves the search results', !await A.$(`.tbl [data-act="admin-inspect"][data-id="${uidD}"]`));
check('its player is told, and may found a new nation', await until(async () => !!await D.$('#d-name') && /moderator removed Deleteland: Impersonating staff/.test(await toasts(D)), 45000), await toasts(D));
await inspect(uidB); await ptab('mod');
await A.click(`[data-act="admin-mod"][data-a="ban"][data-id="${uidB}"]`);
check('banning asks to confirm first, and says what happens', await until(async () => /Ban the player of Playerland\?.*can no longer play/.test(await text(A, '#admin-mod-ask'))) && !(await restListAdmin('bans')).length);
await A.fill('#admin-mod-reason', 'Ban evasion'); await A.click('[data-act="admin-mod-yes"]');
check('Ban deletes any nation and bans its account', await until(async () => !await nationDoc(uidB) && (await restListAdmin('bans')).some(b => b.id === uidB) && /Banned: Ban evasion/.test(await detail()), 15000));
check('the banned player’s browser drops the nation, and they are told', await until(async () => !!await B.$('#d-name') && /moderator removed Playerland: Ban evasion/.test(await toasts(B)), 45000),
  `${await toasts(B)} | waiting: ${await B.evaluate(() => G.PT().toasts().join(' / ')).catch(() => '?')}`);
await page('admin-bans');
await A.click(`.adm-rep [data-act="admin-inspect"][data-id="${uidB}"]`);
check('Banned players opens a player’s details', await until(async () => await A.evaluate(() => G.S.view) === 'admin-players' && (await detail()).includes(uidB) && /Account type\s*Guest/.test(await detail())));
check('and Back says it goes back there', /Back to Banned players/.test(await text(A, '.adp-back')));
await ptab('mod');
await A.click(`[data-act="admin-mod"][data-a="unban"][data-id="${uidB}"]`);
check('Unban in the details lifts the ban', await until(async () => !(await restListAdmin('bans')).some(b => b.id === uidB) && !!await A.$(`[data-act="admin-mod"][data-a="ban"][data-id="${uidB}"]`), 15000));
await A.screenshot({ path: OUT + '/admin-player-moderation.png', fullPage: true });
await page('admin-audit'); await A.fill('#admin-audit-target', uidD); await A.click('#admin-audit-filter button:not([type])');
check('the audit log records the deletion, the admin and the reason', await until(async () => { const t = await text(A, '.adm-main .tbl'); return t.includes(uidA) && /remove/.test(t) && /Impersonating staff/.test(t) && /completed/.test(t); }));
await A.fill('#admin-audit-target', uidB); await A.click('#admin-audit-filter button:not([type])');
const auditRows = () => A.$eval('.adm-main .tbl', el => el.innerText).catch(() => '');
check('and the ban, the unban and the hiding', await until(async () => { const t = await auditRows(); return /^ban\s/m.test(t) && /Ban evasion/.test(t) && /^unban\s/m.test(t) && /^hide\s/m.test(t) && /Offensive motto/.test(t); }), (await auditRows()).slice(0, 300));
await A.fill('#admin-audit-target', uidR); await A.click('#admin-audit-filter button:not([type])');
check('and the forced rename, the player’s new name and the notes, without their text', await until(async () => { const t = await auditRows(); return /^rename\s/m.test(t) && /Offensive name/.test(t) && /^renamed\s/m.test(t) && /Kindland/.test(t) && /it was Rudeland/.test(t) && /^note saved\s/m.test(t) && !/Warned on 31 October/.test(t); }), (await auditRows()).slice(0, 400));
// Statistics: how players use the game, for the whole world and then for one region, whose nations it lists
await page('admin-stats');
const stText = () => text(A, '.adm-main');
/* the page is in tabs: choose one and wait for its panel */
const stTab = async k => { await A.click(`[data-act="st-tab"][data-v="${k}"]`); await until(async () => !!await A.$(`#adst-p-${k}`)); };
check('Statistics counts the players and how they come back on its Overview', await until(async () => { const t = await stText(); return /active today/.test(t) && /Coming back/.test(t) && /When nations play/.test(t) && !!await A.$('#adst-t-overview[aria-selected="true"]'); }, 30000), (await stText()).slice(0, 400));
await stTab('players');
check('and the tutorial and sign-ins under Players', await until(async () => { const t = await stText(); return /Getting started/.test(t) && /Settle your capital/.test(t) && /Sign-ins/.test(t) && !/Coming back/.test(t); }), (await stText()).slice(0, 400));
await A.focus('#adst-t-players'); await A.keyboard.press('ArrowRight');
check('the arrow keys move between the tabs', await until(async () => await A.evaluate(() => document.activeElement?.id) === 'adst-t-content' && !!await A.$('#adst-p-content')));
await stTab('regions');
check('and every region under Regions', await until(async () => /Meridian Reach/.test(await text(A, '#adst-p-regions'))));
await stTab('overview');
check('a chart names the day and its count under the pointer', await (async () => { await A.hover('.adst-cols .adst-c:last-child'); return await until(async () => /^\d+ \w+: \d+ nations$/.test(await A.evaluate(() => { const t = document.getElementById('vtip'); return t && !t.hidden ? t.textContent : ''; }))); })());
await A.screenshot({ path: OUT + '/admin-stats.png', fullPage: true });
await stTab('content');
check('Statistics shows content use, regions and social, and operations', await until(async () => { const t = await stText(); return /Content use/.test(t) && /Edicts in force/.test(t) && /Achievement rarity/.test(t); }, 30000) && (await stTab('regions'), await until(async () => /Region fill and growth/.test(await stText())))
  && (await stTab('ops'), await until(async () => { const t = await stText(); return /Operations/.test(t) && /Pages visited/.test(t); })), (await stText()).slice(0, 400));
// the National Research Programme: where nations stand on the way to the laboratory (functions/stats-research.js)
await stTab('research');
check('Research shows where nations stand on the way to the laboratory, counted on the server', await until(async () => { const t = await text(A, '#adst-p-research'); return /nations past 60 enacted edicts/.test(t) && /Where nations stand/.test(t) && /Not yet at 60 enacted edicts/.test(t) && /The journey/.test(t) && /On the way to the petition/.test(t); }, 30000), (await text(A, '#adst-p-research').catch(() => '')).slice(0, 300));
// what nations do: actions this week and day by day, play styles, buildings, the event log
await stTab('activity');
check('Activity shows what nations do: actions, play styles, buildings and the latest events', await until(async () => { const t = await stText(); return /buildings started this week/.test(t) && /Actions each day/.test(t) && /Play styles this week/.test(t) && /What they build/.test(t) && /Events this week/.test(t) && /Latest events/.test(t); }, 30000), (await stText()).slice(0, 600));
await A.click('[data-act="st-act"][data-v="claim"]');
check('choosing a kind of action draws its chart', await until(async () => await A.$eval('[data-act="st-act"][data-v="claim"]', b => b.getAttribute('aria-pressed')) === 'true' && /Hexes claimed/.test(await text(A, '#adst-p-activity .adst-fig h3'))));
await A.screenshot({ path: OUT + '/admin-stats-activity.png', fullPage: true });
await stTab('nations');
check('Nations lists every nation with its style and actions this week', await until(async () => { const t = await text(A, '#adst-p-nations'); return /Every nation/.test(t) && /Adminland/.test(t) && /Style this week/.test(t) && /Actions this week/.test(t); }, 30000));
await A.fill('#st-nq', 'zzz-no-such');
check('and finds a nation by name', await until(async () => /No nation matches/.test(await text(A, '#adst-p-nations'))) && await A.evaluate(() => document.activeElement?.id) === 'st-nq');
await A.fill('#st-nq', 'adminl');
await A.click(`.adst-ntbl [data-act="st-nat"][data-id="${uidA}"]`);
check('a nation opens in full: what it did, its cities and buildings, its life', await until(async () => { const t = await text(A, '#adst-nat'); return /Adminland/.test(t) && /What it did/.test(t) && /Cities and buildings/.test(t) && /Over its life/.test(t); }, 30000) && await A.evaluate(() => document.activeElement?.id) === 'adst-nat-h', await text(A, '#adst-nat').catch(() => ''));
await A.screenshot({ path: OUT + '/admin-stats-nation.png', fullPage: true });
await A.click('[data-act="st-nat-close"]');
check('and closes back to its name in the list', await until(async () => !await A.$('#adst-nat') && await A.evaluate(() => document.activeElement?.dataset?.act) === 'st-nat'));
await A.fill('#st-nq', '');
{
  const [dl] = await Promise.all([A.waitForEvent('download', { timeout: 120000 }), A.click('[data-act="st-export"]')]);
  const j = JSON.parse(await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8'));
  check('Export everything saves one JSON file with every region, every nation, the shop and a glossary', /^edictum-stats-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()) && j.glossary && j.world?.more && j.regions?.meridian && j.nations.some(x => x.name === 'Adminland') && j.shop && j.labels?.edicts?.conscription && !JSON.stringify(j).includes('@'), Object.keys(j).join(','));
}
await A.selectOption('#st-reg', 'meridian');
check('choosing a region lists its nations', await until(async () => { const t = await stText(); return /Nations in Meridian Reach/.test(t) && /Adminland/.test(t) && !/Choose a region to see/.test(t); }, 30000));
const wide = A.viewportSize(); await A.setViewportSize({ width: 390, height: 844 });
check('the page fits a phone without scrolling sideways', await until(async () => await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)));
await A.screenshot({ path: OUT + '/admin-stats-phone.png', fullPage: true }); await A.setViewportSize(wide);
await A.click(`.adst-sec [data-act="admin-inspect"][data-id="${uidA}"]`);
check('and a nation’s player is a click away', await until(async () => await A.evaluate(() => G.S.view) === 'admin-players' && (await detail()).includes(uidA)));
// Shop statistics: a purchase and a refund that Paddle reported, counted and named (Playerland was banned above, so the
// pack given to it is listed under its player ID)
const seed = (path, f) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: f }) });
const I = v => ({ integerValue: String(v) }), T = v => ({ stringValue: v });
await seed('shopTx/txn_e2ea', { uid: T(uidA), payer: T(uidA), product: T('founder'), status: T('completed'), ck: { booleanValue: true }, paid: I(Date.now() - 60000), cur: T('MXN'), total: I(20939) });
await seed('shopTx/txn_e2eb', { uid: T(uidA), payer: T(uidA), product: T('idpack'), status: T('completed'), ck: { booleanValue: true }, paid: I(Date.now() - 120000), cur: T('EUR'), total: I(299) });
await seed('shopAdj/adj_e2ea', { txn: T('txn_e2eb'), action: T('refund'), type: T('full'), status: T('approved') });
// the euro's rates as the ECB gave them, fetched just now, so the page converts without asking the bank: €1 = MX$20
await seed('shopMeta/ecb', { date: T('2026-11-11'), at: I(Date.now()), rates: { mapValue: { fields: { MXN: { doubleValue: 20 }, USD: { doubleValue: 1.25 } } } } });
await page('admin-shop');
const shText = () => text(A, '.adm-main');
check('Shop statistics counts the sales, the refund and the takings per currency', await until(async () => { const t = await shText(); return /purchases kept, of 2 paid/.test(t) && /MX\$209\.39|MXN\s?209\.39/.test(t) && /€2\.99/.test(t) && /Adminland/.test(t) && /Refunded/.test(t); }, 30000), (await shText()).slice(0, 600));
check('and shows every amount in euro and Mexican peso, at the ECB rate it names', await until(async () => { const t = await shText(); return /€1 = MX\$20\.00/.test(t) && /11 November 2026/.test(t)
  && /€10\.47 · MX\$209\.39/.test(t) && /€2\.99 · MX\$59\.80/.test(t) && /€9\.99\s*MX\$199\.80/.test(t) && /€2\.99\s*≈ MX\$59\.80/.test(t); }, 30000), (await shText()).slice(0, 900));
check('Shop statistics list the pack an admin gave, apart from the sales', await until(async () => { const t = await text(A, '#adsh-given'); return /1 pack to 1 player/.test(t) && t.includes(uidB.slice(0, 8)) && /Mayan Pack/.test(t) && /Contest prize/.test(t); }, 30000), await text(A, '#adsh-given'));
await A.screenshot({ path: OUT + '/admin-shop.png', fullPage: true });
await A.setViewportSize({ width: 390, height: 844 });
check('and fits a phone without scrolling sideways', await until(async () => await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)));
await A.screenshot({ path: OUT + '/admin-shop-phone.png', fullPage: true }); await A.setViewportSize(wide);
// Admin insights: the onboarding funnel and engagement on Statistics and Player search, the watchlist, the alerts and
// the Live feed
await page('admin-stats');
await stTab('content');
check('Statistics shows feature use over time under Content', await until(async () => /Feature use over time/.test(await stText()), 30000));
await stTab('players');
check('and the onboarding funnel, engagement and recruiting under Players', await until(async () => { const t = await stText(); return /Onboarding funnel/.test(t) && /Settled a capital/.test(t) && /Linked a sign-in/.test(t) && /The most engaged/.test(t) && /Recruiting/.test(t); }, 30000));
await A.click('.adin-fun tr.adin-all [data-act="st-fun"][data-s="0"]');
check('choosing a funnel cell lists who is stuck there', await until(async () => /stuck before “Settled a capital”/.test(await text(A, '#adin-stuck')) && /Inspect player|No one is stuck here/.test(await text(A, '#adin-stuck'))));
await A.screenshot({ path: OUT + '/admin-funnel.png', fullPage: true });
await page('admin-players');
check('Player search has an engagement column, filter and sort', await until(async () => /Engagement/.test(await text(A, '.adm-ptbl thead')) && !!await A.$('#admin-eng') && !!await A.$('#admin-sort')));
await A.fill('#admin-q', ''); await A.selectOption('#admin-sort', 'eng'); await until(async () => !await A.$('.adm-main [role="status"]'));
await A.click('[data-act="admin-extra-refresh"]');
check('and sorts by it, the scores written when Statistics was counted', await until(async () => !await A.$('.adm-main [role="status"]') && !!await A.$('.adm-ptbl .adin-eng') && /engagement scored/.test(await text(A, '.adm-main'))));
await A.selectOption('#admin-sort', '');
await inspect(uidR);
check('the player page shows the engagement score', /Engagement\s*\d+\s*of 100/.test(await detail()));
await ptab('mod');
await A.click(`[data-act="adin-watch"][data-v="add"][data-id="${uidR}"]`);
check('adding to the watchlist asks why first', await until(async () => /Write why you are watching/.test(await detail())));
await A.fill('#admin-watch-why', 'Renamed after a report');
await A.click(`[data-act="adin-watch"][data-v="add"][data-id="${uidR}"]`);
check('a player can be put on the watchlist from their page', await until(async () => /On the watchlist since/.test(await detail()) && /Renamed after a report/.test(await detail())));
await page('admin-watch');
check('the watchlist compares the player with when they were added, beside the alerts', await until(async () => { const t = await text(A, '.adm-main'); return /Kindland/.test(t) && /Renamed after a report/.test(t) && /Alerts/.test(t) && /alerts job/.test(t); }));
check('and the admin menu has Live feed and Watchlist & alerts', !!await A.$('.adm-nav [data-v="admin-feed"]') && !!await A.$('.adm-nav [data-v="admin-watch"]'));
await A.screenshot({ path: OUT + '/admin-watch.png', fullPage: true });
await page('admin-feed');
check('the Live feed lists foundings with their region, and players are a click away', await until(async () => { const t = await text(A, '.adm-main'); return /Kindland was founded in Meridian Reach|Adminland was founded in Meridian Reach/.test(t) && /playing now/.test(t); }, 20000));
await A.click('[data-act="af-group"][data-v="war"]');
check('the feed filters by kind', await until(async () => !await A.$('.adm-main [role="status"]') && await A.$eval('[data-act="af-group"][data-v="war"]', b => b.getAttribute('aria-pressed')) === 'true' && !/was founded/.test(await text(A, '.adm-main'))));
await A.click('[data-act="af-group"][data-v=""]');
await until(async () => /was founded/.test(await text(A, '.adm-main')));
await A.screenshot({ path: OUT + '/admin-feed.png', fullPage: true });
await A.setViewportSize({ width: 390, height: 844 });
check('the Live feed fits a phone without scrolling sideways', await until(async () => await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)));
await A.click('#adm-menu-toggle'); await A.click('.adm-nav [data-v="admin-watch"]');
check('and so does Watchlist & alerts', await until(async () => /Kindland/.test(await text(A, '.adm-main')) && await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)));
await A.screenshot({ path: OUT + '/admin-watch-phone.png', fullPage: true }); await A.setViewportSize(wide);

// Recently dissolved: a nation dissolved from Settings is filed with a copy of its last save, and put back from the portal
const E = await player('dissolved'); const uidE = await open(E); await found(E, 'Mistakeland');
await until(async () => { const n = await localNation(E); return n?._rev > 0 && !n._dirty; }, 15000);
const savedE = await nationDoc(uidE);
await nav(E, 'settings'); await E.click('#sg-tab-account'); await E.click('[data-act="dissolve-ask"]');
await E.fill('#dz-type', 'Mistakeland'); await E.click('[data-act="dissolve-confirm"]');
check('dissolving from Settings files the nation with a copy before it goes', await until(async () => (await restGet('nations/' + uidE)).status === 404
  && (await restListAdmin('gone')).some(d => d.fields.uid?.stringValue === uidE && d.fields.how?.stringValue === 'dissolve' && d.fields.copy?.booleanValue === true), 15000));
await page('admin-gone');
check('Recently dissolved lists it, with how it went and that it can be restored', await until(async () => { const t = await text(A, '.adm-main'); return /Mistakeland/.test(t) && /Dissolved/.test(t) && /Can be restored/.test(t); }));
await A.click('tr:has(.agn-nm:text-is("Mistakeland")) [data-act="agn-ask"]');
check('Restore asks why first, for the audit log', await until(async () => await A.evaluate(() => document.activeElement?.id === 'agn-why')));
await A.fill('#agn-why', 'Dissolved by mistake'); await A.click('[data-act="agn-yes"]');
check('and puts the nation back as it was last saved', await until(async () => { const n = await nationDoc(uidE); return n?.rec?.name === 'Mistakeland' && n.rec.updatedAt === savedE.rec.updatedAt; }, 15000)
  && await until(async () => /Restored/.test(await text(A, 'tr:has(.agn-nm:text-is("Mistakeland"))'))), JSON.stringify(await nationDoc(uidE).catch(() => null))?.slice(0, 200));
await E.reload(); await ready(E);
check('its player finds it again on their next visit', await until(async () => (await localNation(E))?.name === 'Mistakeland', 15000));
// deleted with its account (Settings › Delete my nation and account): a line naming it, with no copy, and nothing to restore
const G = await player('deleted'); const uidG = await open(G); await found(G, 'Farewellia');
await until(async () => { const n = await localNation(G); return n?._rev > 0 && !n._dirty; }, 15000);
await openAccount(G); await G.click('[data-ed="delete"]');
await Promise.all([G.waitForNavigation({ timeout: 20000 }), G.click('[data-ed="delete-yes"]')]);
const lineG = async () => (await restListAdmin('gone')).find(d => d.fields.uid?.stringValue === uidG);
check('deleting the nation and account files a line naming it, with no copy', await until(async () => { const d = await lineG(); return !(await accountExists(uidG))
  && d?.fields.how?.stringValue === 'delete' && d.fields.name?.stringValue === 'Farewellia' && d.fields.copy?.booleanValue === false && !d.fields.docs; }, 15000), JSON.stringify((await lineG())?.fields || null).slice(0, 300));
await A.click('[data-act="agn-reload"]');
const rowG = 'tr:has(.agn-nm:text-is("Farewellia"))';
check('Recently dissolved lists it as deleted with its account, with nothing to restore', await until(async () => { const t = await text(A, rowG).catch(() => ''); return /Deleted with its account/.test(t) && /Account deleted/.test(t); })
  && !await A.$(rowG + ' [data-act="agn-ask"]') && !await A.$(rowG + ' [data-act="admin-inspect"]'), (await text(A, rowG)) || (await text(A, '.adm-main')).slice(0, 400));
await A.screenshot({ path: OUT + '/admin-gone.png', fullPage: true });
// The portal's clock: an admin reads every portal time in a zone of their own (the owner in Mexico City on a computer
// set to Dutch time), kept on their account; the game's own pages keep the device's clock.
// staffPrefs past the rules (players, and so restGet, may not read it): the zone kept, or null when there is none
const prefTz = async uid => { const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/staffPrefs/${uid}`, { headers: { authorization: 'Bearer owner' } }); return r.status === 200 ? (await r.json()).fields?.tz?.stringValue ?? '' : null; };
check('players cannot read where staff keep their clock', (await restGet('staffPrefs/' + uidA)).status === 403);
const noonUTC = Date.UTC(2026, 0, 15, 12, 0), clock = () => A.evaluate(t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), noonUTC);
const deviceNoon = await A.evaluate(t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }), noonUTC);
check('the admin menu offers the time zone its times are shown in, the device\'s clock at first', await A.inputValue('#adm-tz') === '' && /Mexico City \(GMT−6\)/.test(await text(A, '#adm-tz')) && /The Netherlands \(GMT\+[12]\)/.test(await text(A, '#adm-tz')));
await A.selectOption('#adm-tz', 'America/Mexico_City');
check('choosing Mexico City keeps it on the admin\'s account', await until(async () => await prefTz(uidA) === 'America/Mexico_City'));
check('and every portal time follows it: noon UTC reads 06:00', await clock() === '06:00');
await A.screenshot({ path: OUT + '/admin-clock.png' });
check('times pinned to UTC keep theirs', await A.evaluate(t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }), noonUTC) === '12:00');
await A.click('[data-act="admin-close"]');
check('the game\'s own pages keep the device\'s clock', await until(async () => await clock() === deviceNoon));
await A.evaluate(() => localStorage.removeItem('edictum.admtz')); await A.reload(); await ready(A);
await A.click('.side-who .adm-pill');
check('on another device (nothing in the browser) the choice comes back from the account', await until(async () => await A.inputValue('#adm-tz').catch(() => '') === 'America/Mexico_City') && await clock() === '06:00');
// an admin sets a team member's from their Player page (here the admin's own, the one staff member there is)
await page('admin-players'); await A.fill('#admin-q', uidA); await A.click('#admin-search button:not([type])');
await until(async () => /Adminland/.test(await text(A, '.adm-main .adm-ptbl').catch(() => '')));
await A.click(`[data-act="admin-inspect"][data-id="${uidA}"]`);
check('a staff member\'s Player page shows their portal clock', await until(async () => await A.inputValue('#admin-tz').catch(() => '') === 'America/Mexico_City'));
await ptab('staff');
await A.selectOption('#admin-tz', 'Europe/Amsterdam');
check('and an admin can set it for them: The Netherlands', await until(async () => await prefTz(uidA) === 'Europe/Amsterdam' && /their portal now shows The Netherlands/.test(await text(A, '.adm-detail'))));
check('which their own portal follows at once: noon UTC reads 13:00 in January', await until(async () => await clock() === '13:00' && await A.inputValue('#adm-tz') === 'Europe/Amsterdam'));
await A.selectOption('#adm-tz', '');
check('the device\'s clock again clears the choice', await until(async () => await prefTz(uidA) === null && await clock() === deviceNoon));
await C.ctx.close(); await D.ctx.close(); await R.ctx.close(); await E.ctx.close(); await G.ctx.close();
await finish();
