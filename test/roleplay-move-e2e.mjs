// Moving into and out of the roleplay region, The Crownlands [RP] (docs/roleplay-region.md), the whole way: the window on the
// World page, the founding in the other region with what stays, half the land credits there, a warning read, the way back, a
// moderator moving a player out while they play, a ban from the region and its end, and a new player who founds there. What the
// server refuses is in test/roleplay-move.test.mjs too. RPM_SHOTS=<folder> keeps pictures.
import path from 'node:path';
import { FS_HOST, PROJECT, player, open, ready, found, localNation, until, check, finish, text, sleep, setClaims, clearEmulators } from './lib.mjs';
await clearEmulators();
const SHOTS = process.env.RPM_SHOTS || '', RP = 'storiedrealms';
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const at = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/`, H = { authorization: 'Bearer owner', 'content-type': 'application/json' };
const doc = async p => { const r = await fetch(at + p, { headers: H }); return r.status === 200 ? (await r.json()).fields || {} : null; };
const patch = async (p, fields, mask) => (await fetch(at + p + (mask ? '?' + mask.map(m => 'updateMask.fieldPaths=' + m).join('&') : ''), { method: 'PATCH', headers: H, body: JSON.stringify({ fields }) })).status;
const list = async p => { const r = await fetch(at + p + '?pageSize=100', { headers: H }); return r.status === 200 ? ((await r.json()).documents || []) : []; };
const saved = p => until(async () => { const n = await localNation(p); return n?._rev > 0 && !n._dirty; }, 60000);
const world = async (p, id) => { await p.evaluate(id => { G.S.wrSel = id; location.hash = '#world'; }, id); await until(async () => await p.evaluate(() => G.S.view === 'world'), 8000); await p.evaluate(id => { G.S.wrSel = id; G.render(); }, id); };
const act = p => text(p, '.wr-detail');
const honours = p => p.evaluate(() => { const { landEarned } = window.EDICTUM_PROBE.rpm(); return landEarned(G.S.nation) - landEarned({ ...G.S.nation, ach: {} }); });
/* any window that covers the page (the recovery code, a welcome) is closed first */
const clear = p => p.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) if (!/^rpm-/.test(d.id)) { try { d.close(); } catch (e) {} } });

const P = await player('player'), M = await player('mod'), A = await player('admin');
const uidP = await open(P); await found(P, 'Playeria');
const uidM = await open(M); await found(M, 'Modland');
const uidA = await open(A); await found(A, 'Adminia');
check('three nations', await saved(P) && await saved(M) && await saved(A));
/* honours to keep, and things to lose */
const ids = await P.evaluate(async () => {
  const { ACH_BY_ID, COL_BY_ID } = window.EDICTUM_PROBE.rpm(), pick = Object.values(ACH_BY_ID).filter(a => 'pxo'.includes(a.t) && !('lc' in a)).slice(0, 6).map(a => a.id), col = Object.keys(COL_BY_ID)[0], n = G.clone(G.S.nation);
  n.ach = { ...(n.ach || {}) }; for (const id of pick) n.ach[id] = Date.now(); n.coll = { ...(n.coll || {}), [col]: Date.now() }; n.colNm = 'The Long Gallery'; n.motto = 'Kept for good'; n.animal = 'heron'; n.stock = { ...(n.stock || {}), iron: 333 };
  G.commit(n); G.PG.saveSoon(); return { pick, col };
});
check('with honours on the record', await saved(P) && await P.evaluate(x => x.every(id => G.S.nation.ach[id]), ids.pick));
const full = await honours(P), land0 = await P.evaluate(() => G.S.nation.claims.length + (G.S.nation.cities || []).length);
check('which pay land credits', full > 20, String(full));

/* ── closed, then open ── */
await world(P, RP);
check('no move while the region is closed', await until(async () => /coming soon/i.test(await act(P)), 20000) && !(await P.$('[data-act="rpm-open"]')), await act(P));
await patch('regionStatus/' + RP, { enabled: { booleanValue: true }, mode: { stringValue: 'enabled' } });
check('open: the World page has its own move', await until(async () => !!(await P.$(`[data-act="rpm-open"][data-id="${RP}"]`)), 30000) && /starts again there, and keeps its achievements, museum and passport stamps/.test(await act(P)), await act(P));

/* one whole move, from the window to the nation saved in the other region */
const openWin = async (p, to) => { await world(p, to); await until(async () => !!(await p.$(`[data-act="rpm-open"][data-id="${to}"]`)), 20000); await clear(p); await p.evaluate(to => document.querySelector(`.wr-detail [data-act="rpm-open"][data-id="${to}"]`).click(), to); await p.waitForSelector('#rpm-d #rpm-nm, #rpm-d [data-act="rpm-close"]'); await sleep(1500); };
const atDoor = p => until(async () => /rpm-note/.test(await p.evaluate(() => document.querySelector('.rpm-note')?.className || '').catch(() => '')), 90000);
const arrive = async (p, nm) => { await clear(p); if (nm) await p.fill('#d-name', nm); await p.evaluate(() => document.getElementById('found-btn').click()); await p.waitForSelector('.layout', { timeout: 60000 }); return saved(p); };
const moveTo = async (p, to, nm) => { await openWin(p, to); if (await p.$('#rpm-tick')) await p.check('#rpm-tick'); await p.fill('#rpm-nm', nm); await p.click('#rpm-d [data-act="rpm-go"]'); return atDoor(p); };

await openWin(P, RP);
const win = await text(P, '#rpm-d'); await sleep(SHOTS ? 2500 : 0); await clear(P); await shot(P, 'window');
if (SHOTS) { await P.setViewportSize({ width: 390, height: 844 }); await P.emulateMedia({ colorScheme: 'dark' }); await sleep(400); await shot(P, 'window-phone-dark'); await P.setViewportSize({ width: 1280, height: 900 }); await P.emulateMedia({ colorScheme: 'light' }); }
check('the window says what starts again and what stays', /Starts again.*back to 5 million.*Research and the laboratory.*Stays.*achievements and the rank.*passport stamps.*unlocked in Customise/s.test(win), win);
check('and what the honours pay there', new RegExp(`pay ${full} land credits today. In The Crownlands \\[RP\\] they pay half`).test(win), win);
await P.click('#rpm-d [data-act="rpm-go"]'); check('not without the promise', /Tick the promise first/.test(await text(P, '#rpm-err')));
await P.check('#rpm-tick'); await P.fill('#rpm-nm', 'Something else'); await P.click('#rpm-d [data-act="rpm-go"]'); check('nor without the name', /as it is written above/.test(await text(P, '#rpm-err')) && !!(await doc('nations/' + uidP)));
await P.fill('#rpm-nm', 'playeria'); await P.click('#rpm-d [data-act="rpm-go"]');
check('the founding page opens in the region', await atDoor(P) && await P.evaluate(rp => G.S.nation === null && localStorage.getItem('statehood.region') === rp, RP), await P.evaluate(() => document.body.innerText.slice(0, 300)));
check('and says so, with the nation’s own name filled in', /Playeria is moving to The Crownlands \[RP\]/.test(await text(P, '.rpm-note')) && await P.$eval('#d-name', e => e.value) === 'Playeria', await text(P, '.rpm-note'));
await clear(P); await shot(P, 'founding');
check('the old nation is filed, and off the server', !(await doc('nations/' + uidP)) && !(await doc('nationx/' + uidP)) && (await list('gone')).some(d => d.fields.uid.stringValue === uidP && d.fields.how.stringValue === 'rp' && d.fields.copy.booleanValue));
await P.reload(); check('a page closed halfway goes on from there', await atDoor(P));
check('founded there, under a new name', await arrive(P, 'Crownia'));
const inRP = await P.evaluate(x => { const n = G.S.nation; return { reg: n.reg, name: n.name, pop: n.pop, motto: n.motto, animal: n.animal, ach: x.pick.every(id => n.ach[id]), col: !!n.coll[x.col], nm: n.colNm, iron: n.stock.iron, cities: n.cities ? n.cities.length : 0, h: n.rp && n.rp.h, seen: (n.regs || []).length }; }, ids);
check('a new nation, with what stays', inRP.reg === RP && inRP.name === 'Crownia' && inRP.pop < 6 && inRP.ach && inRP.col && inRP.nm === 'The Long Gallery' && inRP.motto === 'Kept for good' && inRP.animal === 'heron' && inRP.iron !== 333 && inRP.cities === 0 && inRP.h === 'meridian' && inRP.seen >= 2, JSON.stringify(inRP));
const half = await honours(P); check('its honours pay half', half <= full / 2 && half >= full / 2 - 2, `${half} of ${full}`);
check('the server knows where it lives, and the ticket is used', (await doc('rpMember/' + uidP)).in.booleanValue === true && 'used' in (await doc('rpTicket/' + uidP)) && !(await doc('mod/' + uidP)));
await P.reload(); await ready(P); check('it is still there after a reload', await until(async () => await P.evaluate(() => G.S.nation && G.S.nation.name === 'Crownia' && G.S.nation._rev > 0), 30000));
await P.evaluate(() => { location.hash = '#achievements'; }); check('the Achievements page says what they pay here', await until(async () => /pay half their land credits/.test(await text(P, '.rpm-half')), 15000)); await clear(P); await shot(P, 'achievements');

/* ── the staff ── */
await setClaims(uidM, { mod: true }); await M.reload(); await ready(M); await M.waitForSelector('.adm-pill', { timeout: 60000 });
await M.evaluate(() => { location.hash = '#admin-roleplay'; });
check('a moderator sees who lives in the region', await until(async () => /Crownia/.test(await text(M, '.adm-main')) && /Meridian/.test(await text(M, '.adm-main')), 90000), await text(M, '.adm-main'));
check('without the sign-ups, which are an admin’s', !(await M.$('[data-act="rpp-tab"]')));
const staff = async (p, a, why) => { await clear(p); await p.evaluate(([a, u]) => document.querySelector(`[data-act="rpp-act"][data-a="${a}"][data-id="${u}"]`).click(), [a, uidP]); await p.waitForSelector('#rpp-why'); await p.fill('#rpp-why', why); await p.evaluate(() => document.querySelector('[data-act="rpp-go"]').click()); };
await staff(M, 'warn', 'no'); check('a warning needs a reason', await until(async () => /at least five letters/.test(await text(M, '#rpp-err')), 5000)); await shot(M, 'staff');
await M.fill('#rpp-why', 'Please stay in character in the region chat.'); await M.evaluate(() => document.querySelector('[data-act="rpp-go"]').click());
check('the warning is on the page', await until(async () => /1 warning/.test(await text(M, '.adm-main')) && /not read yet/.test(await text(M, '.adm-main')), 30000), await text(M, '.adm-main'));
await P.reload(); await ready(P);
check('the player gets it in a window', await until(async () => { await clear(P); return /A word from the moderators.*Please stay in character/.test(await text(P, '#rpm-w')); }, 60000), await text(P, '#rpm-w')); await shot(P, 'warning');
await P.click('#rpm-w [data-act="rpm-read"]'); check('once', await until(async () => 'ws' in (await doc('rpMember/' + uidP)), 15000) && !(await P.$('#rpm-w')));

/* ── the way back, by the player ── */
await world(P, 'silentmoors'); check('back means the original region', await until(async () => /you can move back to your original region, Meridian/i.test(await act(P)), 20000) && !(await P.$('.wr-detail [data-act="rpm-open"]')), await act(P));
await openWin(P, 'meridian'); const back = await text(P, '#rpm-d'); await shot(P, 'window-back'); await P.click('#rpm-d [data-act="rpm-close"]');
check('its window asks no promise', !/I promise/.test(back) && /pay in full again/.test(back) && /again after 14 days/.test(back), back);
check('back in Meridian, founded again', await moveTo(P, 'meridian', 'Crownia') && /is moving back to/.test(await text(P, '.rpm-note')) && await arrive(P));
check('with its honours in full', await P.evaluate(() => G.S.nation.reg) === 'meridian' && await honours(P) === full && await P.evaluate(x => x.pick.every(id => G.S.nation.ach[id]) && G.S.nation.colNm === 'The Long Gallery', ids), String(await honours(P)));
await world(P, RP); await openWin(P, RP); check('and two weeks to wait before going in again', /You can move in again in 13 days|You can move in again in 14 days/.test(await text(P, '#rpm-d')), await text(P, '#rpm-d')); await P.click('#rpm-d [data-act="rpm-close"]');

/* ── moved out by a moderator, while the player has the page open ── */
await patch('rpMember/' + uidP, { left: { integerValue: '0' } }, ['left']);
check('in once more', await moveTo(P, RP, 'Crownia') && await arrive(P));
await M.evaluate(() => { location.hash = '#nation'; }); await sleep(500); await M.evaluate(() => { location.hash = '#admin-roleplay'; }); await until(async () => !!(await M.$(`[data-act="rpp-act"][data-a="out"][data-id="${uidP}"]`)), 60000);
await staff(M, 'out', 'Three warnings about football.');
check('the player’s open page lets go, and founds again at home', await atDoor(P) && /A moderator moved Crownia out of The Crownlands \[RP\].*Three warnings about football/.test(await text(P, '.rpm-note')) && await P.evaluate(() => localStorage.getItem('statehood.region')) === 'meridian', await text(P, '.rpm-note')); await clear(P); await shot(P, 'moved-out');
check('and plays on in Meridian', await arrive(P) && (await localNation(P)).reg === 'meridian' && (await doc('rpMember/' + uidP)).in.booleanValue === false);

/* ── banned from the region, by an admin, and let in again ── */
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A); await A.waitForSelector('.adm-pill', { timeout: 60000 });
const ask = (p, d) => p.evaluate(async d => { try { return await (await window.claude.use('admin')).request(d); } catch (e) { return { err: e.message }; } }, d);
const b = await ask(A, { op: 'rpAct', a: 'ban', uid: uidP, why: 'Not one for roleplay.' }); check('an admin closes the region to them', b && b.ok === true, JSON.stringify(b));
await openWin(P, RP); check('the window says so, and why', /closed The Crownlands \[RP\] to you: “Not one for roleplay\.”/.test(await text(P, '#rpm-d')) && !(await P.$('#rpm-d [data-act="rpm-go"]')), await text(P, '#rpm-d')); await P.click('#rpm-d [data-act="rpm-close"]');
await A.evaluate(() => { location.hash = '#admin-roleplay'; }); await until(async () => !!(await A.$('[data-act="rpp-tab"][data-k="in"]')), 60000); await A.evaluate(() => document.querySelector('[data-act="rpp-tab"][data-k="in"]').click());
check('the page lists the ban', await until(async () => /Not one for roleplay/.test(await text(A, '.adm-main')), 30000), await text(A, '.adm-main')); await clear(A); await shot(A, 'staff-ban');
await A.evaluate(() => document.querySelector('[data-act="rpp-unban"]').click()); check('and lifts it', await until(async () => !('ban' in (await doc('rpMember/' + uidP))), 30000));
check('every step is in the audit log', (await list('adminAudit')).map(d => d.fields.action.stringValue).filter(a => /^rp_/.test(a)).sort().join() === 'rp_ban,rp_out,rp_unban,rp_warn');
const no = await ask(M, { op: 'rpAct', a: 'ban', uid: uidA, why: 'A moderator and an admin' }); check('a moderator cannot do it to an admin', /cannot do that to an admin/.test(no && no.err || ''), JSON.stringify(no));

/* ── a new player joins there as they sign up (the owner, 2 January 2027) ── */
const N = await player('newcomer'), card = () => text(N, '.hm-qf'); const uidN = await open(N);
await N.waitForSelector('#found-btn'); await until(async () => !!(await N.$('[data-act="hm-browse"][data-v="card"]')), 20000); await N.evaluate(() => document.querySelector('[data-act="hm-browse"][data-v="card"]').click());
const row = `.hm-br-b[data-id="${RP}"]`; check('the region is on the list of the front page, for roleplay', await until(async () => /Roleplay/.test(await text(N, row)), 20000) && !(await N.$(row + '[aria-disabled="true"]')), await text(N, row));
check('and nobody is put there without choosing it', !/Crownlands/.test(await text(N, '.hm-qf-reg')) && !(await N.$('.rpm-join')), await text(N, '.hm-qf-reg'));
await N.evaluate(r => document.querySelector(r).click(), row); check('chosen, the card says what the region is, and what it pays', await until(async () => /region for roleplay only.*half their land credits/s.test(await text(N, '.hm-qf .rpm-join')), 15000), await card());
await N.fill('#d-name', 'Newcrown'); await N.evaluate(() => document.getElementById('found-btn').click()); check('no founding there without the promise', await until(async () => /Tick the promise first/.test(await card()), 10000) && await N.evaluate(() => !G.S.nation && document.activeElement?.id === 'rpm-join'), await card()); await shot(N, 'newcomer-card');
await N.setViewportSize({ width: 390, height: 844 }); check('the card fits a phone', await N.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)); await N.evaluate(() => document.querySelector('.rpm-join').scrollIntoView({ block: 'center' })); await shot(N, 'newcomer-phone'); await N.setViewportSize({ width: 1280, height: 800 });
await N.check('#rpm-join'); check('ticked, the complaint goes', await until(async () => !/Tick the promise first/.test(await card()), 5000)); await N.evaluate(() => document.getElementById('found-btn').click());
check('with it the nation is founded there', await until(async () => await N.evaluate(rp => !!window.G && G.S.nation?.reg === rp, RP).catch(() => false), 90000) && await saved(N)); const nd = await doc('nations/' + uidN), nm = await doc('rpMember/' + uidN);
check('the server has it, living there and never moved', nd?.reg.stringValue === RP && nm?.in.booleanValue === true && !!nm.f && !nm.at, JSON.stringify(nm));
const R = await ask(A, { op: 'rpList' }); check('the moderators see it, with no region it came from', R.rows?.some(r => r.uid === uidN && r.in && r.home === '' && r.at > 0), JSON.stringify(R.rows?.find(r => r.uid === uidN)));
await openWin(N, 'meridian'); check('and it may move to a region its player picks', /Move to Meridian/.test(await text(N, '#rpm-h')) && /Another region/.test(await text(N, '#rpm-d')), await text(N, '#rpm-d')); await N.evaluate(() => document.querySelector('#rpm-d [data-act="rpm-close"]').click());
/* the charter asks for the same */
const Q = await player('charter'); await open(Q); await Q.evaluate(rp => localStorage.setItem('statehood.region', rp), RP); await Q.reload(); await ready(Q); await Q.evaluate(() => { G.S.foundFull = true; G.render(); }); await Q.waitForSelector('#rpm-join'); await shot(Q, 'newcomer-charter'); await Q.fill('#d-name', 'Strayland'); await Q.evaluate(() => document.getElementById('found-btn').click());
check('so does the charter', await until(async () => /Tick the promise first/.test(await Q.evaluate(() => document.body.innerText)), 30000) && await Q.evaluate(() => !G.S.nation));
await finish();
