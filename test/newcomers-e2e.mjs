// Newcomers (docs/newcomers.md), in the browser: a nation is founded while a mentor is on duty, the mentor hears of it,
// writes it a welcome with a gift box, and the letter opens on the new nation's screen. It answers, opens both halves of
// the box, reports and asks for another mentor. Then fair play, what the rules let each of them read, and the call for
// mentors in a region that has none.
import { OUT, player, open, ready, found, register, setClaims, localNation, nationDoc, until, check, finish, text, clearEmulators, sleep, restGet, restListAdmin, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const DAY = 864e5, admin = (path, fields, mask = '') => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}${mask}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) }).then(r => r.status);
const int = v => ({ integerValue: String(Math.round(v)) }), str = v => ({ stringValue: v }), one = async (c, id) => (await restListAdmin(c)).find(d => d.id === id)?.fields, num = f => f ? Number(f.integerValue ?? f.doubleValue ?? 0) : 0;
const saved = p => until(async () => { const n = await localNation(p); return n?._rev > 0 && !n._dirty; }, 25000);
const M = await player('mentor'), N = await player('newcomer'), X = await player('stranger');
await N.ctx.addInitScript(() => { window.EDICTUM_NWM = 1; });

const uidM = await open(M); await found(M, 'Guidia'); await saved(M); await register(M);
await admin('mentors/' + uidM, { t: int(Date.now()), nm: str('Guidia'), by: str('admin'), reg: str('meridian') });
check('the mentor has the desk', await until(() => M.evaluate(id => !!(G.S.mentors && G.S.mentors.has(id)), uidM), 15000));
await M.evaluate(() => { location.hash = '#mentors'; }); await until(async () => !!await M.$('.mtr-sw'), 15000); await M.click('.mtr-sw');
check('and is on duty', await until(async () => (await one('mentorDuty', uidM))?.on?.booleanValue === true, 15000));

/* ── a nation is founded ── */
const uidN = await open(N); await found(N, 'Newland'); await saved(N);
check('the mentor on duty hears of it in the bell', await until(async () => (await restListAdmin(`mentions/${uidM}/m`)).some(d => d.fields.ev?.stringValue === 'newcomer' && d.fields.hr?.stringValue === uidN && /^Newland has just been founded in /.test(d.fields.x?.stringValue)), 30000));
check('and how many were on duty is kept for the figures', await until(async () => num((await one('rcHello', uidN))?.du) === 1, 10000));
await M.click('.mtr-tabs [data-v="new"]');
const row = id => text(M, '#nwm-r-' + id);
check('the desk lists the new nation, with when it was founded and last online', await until(async () => /Newland .*founded .*online/.test(await row(uidN)), 20000), await text(M, '.mtr-body'));
check('and not the mentor’s own', !(await M.$('#nwm-r-' + uidM)));
await M.screenshot({ path: OUT + '/newcomers-list.png', fullPage: true });
await M.click(`#nwm-r-${uidN} [data-nwm="hold"]`);
check('writing keeps it for this mentor', await until(async () => !!await M.$('#nwm-ed') && num((await one('ambGreet', uidN))?.h?.mapValue?.fields?.until) > Date.now(), 15000), await text(M, '.mtr-body'));
check('the desk shows what it has done so far', /What Newland has done so far/.test(await text(M, '.nwm-ab')) && !!await M.$('.nwm-fl svg'), await text(M, '.nwm-ab'));
await M.click('[data-nwm="ex"][data-v="0"]'); await M.click('[data-nwm="send"]');
check('a welcome without a line of its own is not sent', /Add a line for this nation only/.test(await text(M, '.nwm-ed .err')));
await M.fill('#nwm-p', 'Newland is a fine name, and I like your flag.');
check('the letter as it reads has the name and the line in it', /^Hello Newland, and welcome to Edictum!\s*Newland is a fine name, and I like your flag\./.test(await text(M, '#nwm-pv')), await text(M, '#nwm-pv'));
await M.check('input[name="nwm-box"][value="b"]'); await M.$eval('#nwm-ed', e => e.scrollIntoView()); await M.screenshot({ path: OUT + '/newcomers-write.png', fullPage: true });
const wide = M.viewportSize(); await M.setViewportSize({ width: 375, height: 800 }); await M.emulateMedia({ colorScheme: 'dark' }); await sleep(400);
check('the form fits a phone', await M.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.getElementById('nwm-ed').getBoundingClientRect().right <= innerWidth), String(await M.evaluate(() => document.documentElement.scrollWidth)));
await M.$eval('#nwm-ed', e => e.scrollIntoView()); await M.screenshot({ path: OUT + '/newcomers-write-phone-dark.png' });
await M.emulateMedia({ colorScheme: 'light' }); await M.setViewportSize(wide); await sleep(300);
await M.click('[data-nwm="send"]');
check('the letter and its record are on the server', await until(async () => { const g = await one('ambGreet', uidN), L = await restListAdmin('letters'); return g?.bx?.stringValue === 'b' && g?.wrote?.booleanValue === true && L.some(d => d.fields.by?.stringValue === uidM && d.fields.to?.stringValue === uidN && /fine name/.test(d.fields.x?.stringValue)); }, 15000), await text(M, '.nwm-ed .err'));
check('the list says who welcomed it, and it is among the mentor’s newcomers', await until(async () => /You wrote/.test(await row(uidN)) && /My newcomers.*Newland/.test(await text(M, '.mtr-body')), 20000));
check('the mentor has a copy in Messages, and the welcome is kept for the next', await until(async () => (await localNation(M))?.dm?.some(m => m.w === uidN && /fine name/.test(m.x)) && /\{name\}/.test((await one('mentorStats', uidM))?.wl?.stringValue || ''), 15000));

/* ── on the new nation's screen ── */
/* the recovery code's window comes first, as it does for a player: the letter waits for it */
const codeShut = async () => { const b = await N.$('[data-ed="recovery-saved"]'); if (b) await b.click().catch(() => {}); };
check('the letter opens by itself', await until(async () => { await codeShut(); return /Guidia wrote to you/.test(await text(N, '#nwm')) && /fine name, and I like your flag/.test(await text(N, '.nwm-x')); }, 30000), await text(N, '#nwm') || JSON.stringify(await N.evaluate(() => { const P = window.EDICTUM_PROBE.NWMP(), a = document.activeElement, b = document.querySelector('.m50-bg,dialog[open]'); return { me: P.NWM.me, due: P.nwmDue(), later: P.NWM.later, mine: !!P.nwmMine(), on: window.EDICTUM_NWM, hid: document.hidden, mode: G.S.mode, moving: !!G.S.moving, act: a && a.tagName + '#' + a.id, box: b && (b.id || b.className), L: Object.keys(G.MTR ? G.MTR.L : {}) }; })));
check('with a box to open and a field to write back', !!await N.$('#nwm .m50-box:not([disabled])') && !!await N.$('#nwm-re'));
await sleep(600); await N.screenshot({ path: OUT + '/newcomers-letter.png' });
await N.emulateMedia({ colorScheme: 'dark' }); await sleep(300); await N.screenshot({ path: OUT + '/newcomers-letter-dark.png' }); await N.emulateMedia({ colorScheme: 'light' });
const size = N.viewportSize(); await N.setViewportSize({ width: 375, height: 740 }); await sleep(300);
check('on a phone it fits the width', await N.evaluate(() => { const r = document.querySelector('#nwm .nwm').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.querySelector('#nwm').scrollWidth <= innerWidth; }));
await N.screenshot({ path: OUT + '/newcomers-letter-phone.png' }); await N.setViewportSize(size);
const stock = () => N.evaluate(() => { const s = G.stockNow ? G.stockNow(G.S.nation, Date.now()) : G.S.nation.stock; return [s.timber, s.iron]; });
const s0 = await stock(); await N.fill('#nwm-re', 'Thank you! Where do I find iron?'); await N.click('#nwm .m50-box');
check('the first half pays its timber and iron, once', await until(async () => (await localNation(N))?.nwb === 1, 15000) && await (async () => { const s1 = await stock(); return s1[0] - s0[0] > 14 && s1[0] - s0[0] < 17 && s1[1] - s0[1] > 14 && s1[1] - s0[1] < 17; })(), JSON.stringify([s0, await stock()]));
check('the answer being typed is still there', await N.inputValue('#nwm-re') === 'Thank you! Where do I find iron?');
check('the box says when the other half opens', /second half opens (today|tomorrow) at .*card pattern only a mentor can give/.test(await text(N, '.nwm-say')), await text(N, '.nwm-say')); await N.screenshot({ path: OUT + '/newcomers-opened.png' });
await N.click('#nwm button[type="submit"]');
check('the answer goes as a letter', await until(async () => /Your answer is on its way/.test(await text(N, '#nwm')) && (await restListAdmin('letters')).some(d => d.fields.by?.stringValue === uidN && d.fields.to?.stringValue === uidM), 30000), await text(N, '#nwm .err'));
await N.click('#nwm [data-nwm-me="close"]');
check('closed, the letter is marked read and does not open again', await until(async () => num((await one('ambGreet', uidN))?.sn) > 0, 10000) && await sleep(2600).then(async () => !await N.$('#nwm')));
await N.evaluate(() => { location.hash = '#nation'; });
check('the Nation page says who their mentor is', await until(async () => /Your mentor: Guidia/.test(await text(N, '.nwm-bar')), 10000), await text(N, '.nwm-bar'));
await N.$eval('.nwm-bar', e => e.scrollIntoView()); await N.screenshot({ path: OUT + '/newcomers-bar.png' });

/* ── the day after ── */
const early = await N.evaluate(async () => { const c = await window.claude.use('civic'); return c.request({ op: 'nwOpen', h: 2 }).then(() => 'opened', e => e.details?.code || e.code); });
check('the second half does not open the same day', early === 'nw_early', early);
/* (bt is the time of the letter the box came with: moved back alone, the letter itself stays younger than the nation) */
await admin('ambGreet/' + uidN, { bt: int(Date.now() - 21 * 36e5) }, '?updateMask.fieldPaths=bt');
check('the next day the second half is ready', await until(async () => /second half of your gift box is ready/.test(await text(N, '.nwm-bar')), 15000), await text(N, '.nwm-bar'));
await N.evaluate(() => { window.EDICTUM_PROBE.NWMP().NWM.later = false; }); check('and the letter opens again by itself for it', await until(async () => !!await N.$('#nwm .m50-box:not([disabled])'), 8000)); await N.click('#nwm .m50-box');
check('it brings the Lanterns card pattern', await until(async () => (await localNation(N))?.nwb === 3 && /Lanterns card pattern/.test(await text(N, '.nwm-say')), 15000), await text(N, '.nwm-say'));
check('which is theirs in Customise', await N.evaluate(() => window.EDICTUM_PROBE.NB().unlocksOf(G.S.nation).has('p-lantern')));
check('and public, as others must see the pattern', await until(async () => (await nationDoc(uidN))?.shared?.nwb === 3, 20000));
await N.click('#nwm [data-nwm-me="close"]');

/* ── who reads what ── */
const uidX = await open(X); await found(X, 'Strangia'); await saved(X);
const reads = await Promise.all([[N, uidN], [M, uidN], [X, uidN]].map(([p, id]) => p.evaluate(async id => { const db = await window.claude.use('db'); return db.doc('ambGreet/' + id).get().then(s => s.exists ? 'read' : 'none', e => 'refused'); }, id)));
check('the nation and its mentor read the record, a stranger does not', reads.join() === 'read,read,refused', reads.join());
check('and nobody writes it from a page', await N.evaluate(async id => { const db = await window.claude.use('db'); return db.doc('ambGreet/' + id).set({ bx: 's' }).then(() => 'wrote', () => 'refused'); }, uidN) === 'refused');
check('a player who is no mentor gets no list', await X.evaluate(async () => { const c = await window.claude.use('civic'); return c.request({ op: 'nwDesk' }).then(() => 'list', e => e.details?.code || e.code); }) === 'mt_mentor_only');

/* ── fair play ── */
await M.reload(); await ready(M); await until(() => M.evaluate(id => window.EDICTUM_PROBE.NWMP().nwmFairTo(id), uidN), 20000);
check('the mentor’s game knows this is their newcomer', await M.evaluate(id => window.EDICTUM_PROBE.NWMP().nwmFairTo(id), uidN));
const fair = await M.evaluate(async id => { const c = await window.claude.use('civic'); return c.request({ op: 'ldOffer', x: 'abcdefgh12', k: 'deal', to: id, ga: [1], gb: [], pa: {}, pb: { goods: 5 } }).then(() => 'sent', e => e.details?.code || e.code); }, uidN);
check('a land offer from the mentor is refused by the server', fair === 'nw_fair', fair);

/* ── the figures, and the newcomers who answered ── */
await M.evaluate(() => { location.hash = '#mentors'; }); await until(async () => !!await M.$('.mtr-tabs [data-v="new"]'), 15000); await M.click('.mtr-tabs [data-v="new"]');
check('the mentor sees that they wrote back, and the box', await until(async () => /My newcomers.*Newland.*Wrote back.*Box opened/.test(await text(M, '.mtr-body')), 70000), await text(M, '.mtr-body'));
await M.click('.mtr-tabs [data-v="stats"]');
check('the figures count the welcome', await until(async () => /Newcomers, the last 30 days.*Welcomed with a letter\s*1\s*1 of \d+ new nations/.test(await text(M, '.mtr-body')), 20000), await text(M, '.mtr-body')); await M.screenshot({ path: OUT + '/newcomers-figures.png', fullPage: true });

/* ── a report, and another mentor ── */
await N.evaluate(() => { location.hash = '#nation'; }); await until(async () => !!await N.$('[data-nwm-me="report"]'), 10000); await N.click('[data-nwm-me="report"]'); await N.fill('#nwm-rx', 'They asked me for all my timber.'); await N.click('[data-nwm-me="ask-yes"]');
check('a report makes a ticket for the team', await until(async () => !!(await one('ambGreet', uidN))?.rp && !await N.$('#nwm-rx'), 15000), await text(N, '.nwm-ask .err'));
await N.click('[data-nwm-me="other"]'); await N.click('[data-nwm-me="ask-yes"]');
check('asking for another mentor is said on the Nation page', await until(async () => /You asked for another mentor/.test(await text(N, '.nwm-bar')), 15000), await text(N, '.nwm-bar'));
await M.click('.mtr-tabs [data-v="new"]');
check('and the desk lists it again, but not for the mentor they had', await until(async () => /Asks for another mentor/.test(await row(uidN)), 70000) && !await M.$(`#nwm-r-${uidN} [data-nwm="hold"]`), await row(uidN));

/* ── the call for mentors ── */
await register(X);
await X.evaluate(() => { location.hash = '#nation'; }); await sleep(400);
check('no call where a mentor lives', !await X.$('.nwm-call'));
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/mentors/${uidM}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
await Promise.all(Array.from({ length: 22 }, (_, i) => admin('summaries/fake' + i, { reg: str('meridian'), name: str('Fake ' + i), pop: int(1000), t: int(Date.now()), f: int(Date.now() - 36e5) })));
const age = () => X.evaluate(d => { G.S.nation.founded = Date.now() - 4 * d; try { localStorage.removeItem('edictum.nwm.call'); } catch (e) {} window.EDICTUM_PROBE.NWMP().NWM.call = null; G.render(); }, DAY);
await age(); check('without one, and with many new nations, the region asks for a mentor', await until(async () => { if (/is looking for a mentor.*\d+ nations were founded here/.test(await text(X, '.nwm-call'))) return true; await age(); await sleep(900); return false; }, 25000), JSON.stringify(await X.evaluate(() => [window.EDICTUM_PROBE.NWMP().NWM.call, window.EDICTUM_PROBE.NWMP().nwmCallMay()])));
await X.screenshot({ path: OUT + '/newcomers-call.png' }); await X.click('[data-nwm-me="call-yes"]');
check('and its button opens the application', await until(async () => !!await X.$('#mtr-apply') || /linked sign-in account/.test(await text(X, '.mtr')), 15000), await text(X, '.mtr'));

/* ── the portal has the same list, and another mentor takes over ── */
await setClaims(uidX, { admin: true }); await X.reload(); await ready(X); await X.evaluate(() => { location.hash = '#amb-welcome'; });
check('the portal’s Newcomers page lists the nation that asks for another mentor', await until(async () => /Asks for another mentor/.test(await text(X, '#nwm-r-' + uidN)) && /Newcomers/.test(await text(X, 'h1')), 30000), await text(X, 'main'));
await X.click(`#nwm-r-${uidN} [data-nwm="hold"]`); await until(async () => !!await X.$('#nwm-ed'), 15000);
check('no second box for a nation that had its own', /has had its gift box/.test(await text(X, '#nwm-ed')) && !!await X.$('input[name="nwm-box"][value="b"][disabled]'), await text(X, '#nwm-ed'));
await X.screenshot({ path: OUT + '/newcomers-portal.png', fullPage: true });
await X.click('[data-nwm="ex"][data-v="1"]'); await X.fill('#nwm-p', 'I heard you were looking for iron.'); await X.click('#nwm-ed [data-nwm="send"]');
check('its letter opens on the nation’s screen, and it is their mentor now', await until(async () => /Strangia wrote to you/.test(await text(N, '#nwm')) && /looking for iron/.test(await text(N, '.nwm-x')) && !!await N.$('#nwm-re'), 30000) && await (async () => { await N.click('#nwm [data-nwm-me="close"]'); return until(async () => /Your mentor: Strangia/.test(await text(N, '.nwm-bar')), 8000); })(), await text(X, '#nwm-ed .err') + await text(N, '.nwm-bar'));

/* ── a mentor who loses the role (functions/mentors.js, mtLeftDesk) ── */
await admin('ambGreet/' + uidN, { sw: int(Date.now()), left: { booleanValue: true } }, '?updateMask.fieldPaths=sw&updateMask.fieldPaths=left');
check('the Nation page says that its mentor has stopped', await until(async () => /Your mentor has stopped.*Strangia is no longer a mentor/.test(await text(N, '.nwm-bar')), 15000), await text(N, '.nwm-bar')); await N.screenshot({ path: OUT + '/newcomers-stopped.png' });
await X.evaluate(() => { location.hash = '#nation'; }); await sleep(300); await X.evaluate(() => { location.hash = '#amb-welcome'; });
check('and the list has it again, for anyone', await until(async () => /Its mentor has stopped/.test(await text(X, '#nwm-r-' + uidN)) && !!await X.$(`#nwm-r-${uidN} [data-nwm="hold"]`), 90000), await text(X, '#nwm-r-' + uidN));
await finish();
