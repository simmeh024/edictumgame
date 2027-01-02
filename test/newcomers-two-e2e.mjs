// Newcomers, ideas 6 to 10 (docs/newcomers.md), in the browser: a new nation says which language it reads best, its
// mentor writes in it, after three days it is asked whether the mentor helped, the mentor hands it over to another, and
// the desk says when it is usually around. test/newcomers-e2e.mjs has the welcome itself.
import { OUT, player, open, found, ready, register, setClaims, localNation, until, check, finish, text, clearEmulators, sleep, restListAdmin, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const DAY = 864e5, admin = (path, fields, mask = '') => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}${mask}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) }).then(r => r.status);
const int = v => ({ integerValue: String(Math.round(v)) }), str = v => ({ stringValue: v }), one = async (c, id) => (await restListAdmin(c)).find(d => d.id === id)?.fields, num = f => f ? Number(f.integerValue ?? f.doubleValue ?? 0) : 0;
const saved = p => until(async () => { const n = await localNation(p); return n?._rev > 0 && !n._dirty; }, 25000);
const M = await player('mentor'), H = await player('helper'), N = await player('newcomer');
await N.ctx.addInitScript(() => { window.EDICTUM_NWM = 1; });
const uidM = await open(M), uidH = await open(H); await Promise.all([found(M, 'Guidia'), found(H, 'Helperia')]); await Promise.all([saved(M), saved(H)]); await register(M); await register(H);
for (const [u, nm, reg] of [[uidM, 'Guidia', 'meridian'], [uidH, 'Helperia', 'saffron']]) await admin('mentors/' + u, { t: int(Date.now()), nm: str(nm), by: str('admin'), reg: str(reg) });
const desk = async (p, tab) => { await p.evaluate(() => { location.hash = '#mentors'; }); await until(async () => !!await p.$(`.mtr-tabs [data-v="${tab}"]`), 20000); await p.click(`.mtr-tabs [data-v="${tab}"]`); };
const fits = async (p, name) => { const was = p.viewportSize(); await p.setViewportSize({ width: 375, height: 800 }); await p.emulateMedia({ colorScheme: 'dark' }); await sleep(400); const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); await p.screenshot({ path: `${OUT}/${name}-phone-dark.png`, fullPage: true }); await p.emulateMedia({ colorScheme: 'light' }); await p.setViewportSize(was); await sleep(250); return w <= 1; };

/* ── the language its player reads best ── */
const uidN = await open(N); await found(N, 'Newland'); await saved(N); await N.evaluate(() => { location.hash = '#nation'; });
const codeShut = async () => { const b = await N.$('[data-ed="recovery-saved"]'); if (b) await b.click().catch(() => {}); }; await sleep(800); await codeShut();
check('a new nation is asked which language its player reads best', await until(async () => { await codeShut(); return /Which language do you read best\?/.test(await text(N, '.nwm-lang')); }, 15000), await text(N, '.nwm-lang')); await N.screenshot({ path: OUT + '/newcomers2-language.png' });
await N.click('.nwm-lang [data-v="es"]'); check('the answer is kept on the server, and the question goes', await until(async () => (await one('ambGreet', uidN))?.lg?.stringValue === 'es', 15000) && !await N.$('.nwm-lang'));
await desk(M, 'new'); const row = (p, id) => text(p, '#nwm-r-' + id);
check('the desk shows it', await until(async () => /Newland.*Reads Spanish/.test(await row(M, uidN)), 60000), await row(M, uidN));
await M.click(`#nwm-r-${uidN} [data-nwm="hold"]`); await until(async () => !!await M.$('#nwm-ed'), 15000);
check('and the form does, with an example in Spanish', /Newland reads Spanish best/.test(await text(M, '#nwm-ed')) && !!await M.$('[data-nwm="ex"][data-l="es"]'), await text(M, '#nwm-ed'));
await M.click('[data-nwm="ex"][data-l="es"]'); await M.fill('#nwm-p', 'Newland tiene una bandera preciosa.'); await M.screenshot({ path: OUT + '/newcomers2-write.png', fullPage: true }); await M.click('#nwm-ed [data-nwm="send"]');
check('the letter goes in Spanish, and that welcome is kept beside the English one', await until(async () => (await one('ambGreet', uidN))?.wrote?.booleanValue && /^Hola, \{name\}/.test((await one('mentorStats', uidM))?.wles?.stringValue || ''), 15000), await text(M, '#nwm-ed .err'));
check('the letter opens on its screen', await until(async () => { await codeShut(); return /Guidia wrote to you/.test(await text(N, '#nwm')) && /Hola, Newland/.test(await text(N, '.nwm-x')); }, 30000), await text(N, '#nwm')); await N.click('#nwm [data-nwm-me="close"]');
await until(async () => num((await one('ambGreet', uidN))?.sn) > 0, 10000);

/* ── did your mentor help? ── */
check('not asked in the first three days', /Your mentor: Guidia/.test(await text(N, '.nwm-bar')) && !await N.$('.nwm-help'));
const back = 4 * DAY + 36e5, g0 = await one('ambGreet', uidN), f0 = num(g0.f);
/* the nation and its letter, four days older: the founding time in its own game, its summary and the record together */
await N.evaluate(d => { G.S.nation.founded -= d; G.saveNation?.(); }, back); await admin('summaries/' + uidN, { f: int(f0 - back) }, '?updateMask.fieldPaths=f');
await admin('ambGreet/' + uidN, { t: int(num(g0.t) - back), sn: int(num(g0.t) - back + 6e4), f: int(f0 - back), until: int(num(g0.until) - back) }, '?updateMask.fieldPaths=t&updateMask.fieldPaths=sn&updateMask.fieldPaths=f&updateMask.fieldPaths=until');
check('after three days the bar asks whether the mentor helped', await until(async () => /Did Guidia help you\?/.test(await text(N, '.nwm-help')), 20000), await text(N, '.nwm-bar')); await N.$eval('.nwm-bar', e => e.scrollIntoView()); await N.screenshot({ path: OUT + '/newcomers2-thanks.png' }); check('which fits a phone', await fits(N, 'newcomers2-thanks'));
await N.click('[data-nwm-me="help-yes"]');
check('a yes thanks the mentor: counted, and in their bell', await until(async () => num((await one('mentorStats', uidM))?.thanks) === 1 && (await restListAdmin(`mentions/${uidM}/m`)).some(d => d.fields.ev?.stringValue === 'thanks' && /^Newland says you helped/.test(d.fields.x?.stringValue)), 15000), await text(N, '.nwm-help .err'));
check('and it is asked once', await until(async () => !await N.$('.nwm-help'), 10000));

/* ── handing it over ── */
await M.reload(); await ready(M); await desk(M, 'new'); check('the mentor sees the thanks', await until(async () => /My newcomers.*Newland.*Thanked you/.test(await text(M, '.mtr-body')), 60000), await text(M, '.mtr-body'));
await M.click(`[data-nwm="give"][data-id="${uidN}"]`); await M.selectOption('#nwm-gt', uidH); await M.fill('#nwm-gx', 'I am away for two weeks. It asked me about iron.'); await M.$eval('#nwm-give', e => e.scrollIntoView({ block: 'center' })); await M.screenshot({ path: OUT + '/newcomers2-give.png' });
await M.click('[data-nwm="give-yes"]'); check('the other mentor is asked', await until(async () => (await one('ambGreet', uidN))?.o?.mapValue?.fields?.to?.stringValue === uidH && /You asked Helperia to take over/.test(await text(M, '.mtr-body')), 20000), await text(M, '.mtr-body'));
await desk(H, 'new'); check('who finds it on top of their list, with the note', await until(async () => /Handed to you.*Newland.*Guidia asked.*It asked me about iron/.test(await text(H, '.mtr-body')), 60000), await text(H, '.mtr-body')); await H.screenshot({ path: OUT + '/newcomers2-handed.png', fullPage: true });
check('the nation still has its mentor', /Your mentor: Guidia/.test(await text(N, '.nwm-bar')));
await H.click(`[data-nwm="hold"][data-id="${uidN}"]`); await until(async () => !!await H.$('#nwm-ed'), 15000); check('the form shows what the mentor before wrote', /Guidia was its mentor before you.*Their letter/.test(await text(H, '#nwm-ed')), await text(H, '#nwm-ed'));
await H.click('[data-nwm="ex"][data-l="en"]'); await H.fill('#nwm-p', 'Guidia told me that you look for iron.'); await H.click('#nwm-ed [data-nwm="send"]');
check('its letter opens on the nation’s screen, and it is the mentor now', await until(async () => /Helperia wrote to you/.test(await text(N, '#nwm')), 30000) && await (async () => { await N.click('#nwm [data-nwm-me="close"]'); return until(async () => /Your mentor: Helperia/.test(await text(N, '.nwm-bar')), 8000); })(), await text(H, '#nwm-ed .err') + await text(N, '.nwm-bar'));
check('the mentor before hears that it is done', await until(async () => (await restListAdmin(`mentions/${uidM}/m`)).some(d => /^Helperia has written to Newland/.test(d.fields.x?.stringValue)), 10000));
await H.reload(); await ready(H); await desk(H, 'new'); await until(async () => !!await H.$(`[data-nwm="give"][data-id="${uidN}"]`), 60000); await H.click(`[data-nwm="give"][data-id="${uidN}"]`); await H.click('[data-nwm="give-yes"]');
check('put back on the list, the nation is told that another will write', await until(async () => /Your next mentor will write to you.*Helperia cannot be your mentor any longer/.test(await text(N, '.nwm-bar')), 20000), await text(N, '.nwm-bar')); await N.screenshot({ path: OUT + '/newcomers2-gave.png' });

/* ── when the desk is usually around ── */
await admin('mentorStats/' + uidM, { hrs: { mapValue: { fields: { d: int(0b001110000000000000000000), e: int(0b000011110000000000000000), z: str('Europe/Amsterdam'), t: int(Date.now()) } } } }, '?updateMask.fieldPaths=hrs');
await Promise.all(Array.from({ length: 90 }, (_, i) => { const h = [1, 2, 7, 8, 13, 16, 17, 18, 19, 19, 20, 20, 21, 22][i * 5 % 14], f = Math.floor(Date.now() / DAY) * DAY - (1 + i % 28) * DAY + h * 36e5 + i * 6e4; return admin('summaries/hour' + i, { reg: str('meridian'), name: str('Hour ' + i), pop: int(1000), t: int(Date.now()), f: int(f) }); }));
await H.evaluate(() => { location.hash = '#nation'; }); await desk(H, 'stats'); await until(async () => !!await H.$('#nwm-hrs'), 15000); for (const [k, h] of [['d', 18], ['d', 19], ['d', 20], ['d', 21], ['e', 9], ['e', 10], ['e', 11]]) await H.click(`[data-nwm="hr"][data-k="${k}"][data-h="${h}"]`);
check('the hours chosen are said in words', /Weekdays: 18:00–22:00\. Weekend: 09:00–12:00\./.test(await text(H, '#nwm-hrs-t')), await text(H, '#nwm-hrs-t')); await H.click('[data-nwm="hr-save"]');
check('and kept, one bit an hour', await until(async () => { const f = (await one('mentorStats', uidH))?.hrs?.mapValue?.fields; return num(f?.d) === (1 << 18 | 1 << 19 | 1 << 20 | 1 << 21) && num(f?.e) === (1 << 9 | 1 << 10 | 1 << 11); }, 15000), await text(H, '.mtr-body .err'));
check('the chart says when nobody is around, and how many nations are founded then', await until(async () => /Nobody is usually around on weekdays \([\d:–, and]+\) and at the weekend \([\d:–, and]+\)\. \d+% of new nations are founded in those hours\. *2 of the 2 on the desk/.test(await text(H, '.mtr-body')), 30000), (await text(H, '.mtr-body')).split('Who is around when')[1]);
check('every hour has its column, and the gaps are marked', await H.evaluate(() => document.querySelectorAll('.nwm-cvg .c').length === 48 && document.querySelectorAll('.nwm-cvg .gap').length > 0 && [...document.querySelectorAll('.nwm-cvg .gap b')].every(b => b.textContent === '0')));
await H.screenshot({ path: OUT + '/newcomers2-hours.png', fullPage: true }); check('the hours and the chart fit a phone', await fits(H, 'newcomers2-hours'));

/* ── the portal ── */
await setClaims(uidH, { admin: true }); await H.reload(); await ready(H); await H.evaluate(() => { location.hash = '#admin-mentors'; });
/* the first call to adminConsole in this suite: the emulator starts that function then, which takes most of a minute on a busy machine */
check('the portal’s Mentors page has the chart and each mentor’s hours', await until(async () => /Who is around when nations are founded/.test(await text(H, 'main')) && /Usually around/.test(await text(H, 'main')) && !!await H.$('.nwm-cvg'), 120000), await text(H, 'main')); await H.screenshot({ path: OUT + '/newcomers2-portal.png', fullPage: true });
await finish();
