// Quick commands in the chat (functions/regionchat.js, rcCardIn; the game's rgcCmd), on the emulators: /stock, /rank and
// /nation <name> post a card instead of words, in the region chat and the world chat; the server keeps only the card's
// fields and refuses a nation of another region in the region chat; /help and an unknown command say what there is and
// send nothing; a card reads the same for another nation of the region. A duel of Edict, Army, Gold from the + menu,
// taken up and played to the end by two nations, and a line pinned by staff above the chat (19 Dec 2026;
// 2026-12-19-chat-duel-pin.js, game/lazy/chatduel.js; the server's rules: test/civic.test.mjs).
//   npm run test:chat-commands
import { player, open, ready, found, register, until, check, finish, text, restListAdmin, clearEmulators, sleep, setClaims, OUT, chatTab } from './lib.mjs';
await clearEmulators();
const A = await player('writer'), B = await player('reader');
const uidA = await open(A); await found(A, 'Cardonia');
const uidB = await open(B); await found(B, 'Readmoor');
await register(A); await register(B);

const lines = async reg => (await restListAdmin(`rchat/${reg}/chat`)).map(d => ({ id: d.id, a: d.fields.a?.stringValue, x: d.fields.x?.stringValue, cd: d.fields.cd?.mapValue?.fields || null }));
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const say = async (p, x) => { await p.fill('#rgc-x', x); await p.press('#rgc-x', 'Enter'); };
const reg = await A.evaluate(() => G.S.nation.reg);
await openChat(A); await openChat(B);
/* wait for the welcome lines to settle */
await sleep(1500);

/* ── 1. /help and unknown commands ── */
const before = (await lines(reg)).length;
await say(A, '/help');
check('/help lists the commands and sends nothing', await until(async () => /Quick commands: \/stock.*\/rank.*\/nation <name>/.test(await text(A, '#rgc-dock'))), await text(A, '#rgc-foot'));
await say(A, '/dance');
check('an unknown command says so', await until(async () => /There is no command \/dance\./.test(await text(A, '#rgc-dock'))));
await sleep(1500);
check('neither went to the server', (await lines(reg)).length === before);
await A.fill('#rgc-x', '');

/* ── 2. /stock ── */
await say(A, '/stock');
const st = await until(async () => (await lines(reg)).find(l => l.x === '/stock' && l.cd), 15000);
const v = st?.cd?.v?.arrayValue?.values?.map(x => Number(x.doubleValue ?? x.integerValue)) || [];
check('/stock keeps a stock card with five amounts and five rates', st?.a === uidA && st.cd.k.stringValue === 'stock' && v.length === 5 && st.cd.r.arrayValue.values.length === 5, JSON.stringify(st));
const card = (p, id) => text(p, `#rgc-list .rgc-l[data-id="${id}"] .rgc-cd`);
check('the writer sees the card, food first', await until(async () => /Stockpile of Cardonia/.test(await card(A, st?.id)) && /Food/.test(await card(A, st?.id)) && /a day/.test(await card(A, st?.id))), await card(A, st?.id));
check('another nation of the region sees the same card', await until(async () => /Stockpile of Cardonia/.test(await card(B, st?.id)) && /Goods/.test(await card(B, st?.id)), 15000), await card(B, st?.id));

/* ── 3. /rank ── */
await sleep(1600); await say(A, '/rank');
const rk = await until(async () => (await lines(reg)).find(l => l.x === '/rank' && l.cd), 15000);
check('/rank keeps a rank card', rk?.cd?.k?.stringValue === 'rank' && 'i' in rk.cd && 'p' in rk.cd && 'n' in rk.cd, JSON.stringify(rk));
check('it shows the rank name, points and achievements', await until(async () => /Rank of Cardonia/.test(await card(B, rk?.id)) && /Points/.test(await card(B, rk?.id)) && /Achievements/.test(await card(B, rk?.id)), 15000), await card(B, rk?.id));

/* ── 4. /nation ── */
await sleep(1600); await say(A, '/nation read');
const na = await until(async () => (await lines(reg)).find(l => /^\/nation/.test(l.x || '') && l.cd), 15000);
check('/nation finds a nation of the region by the start of its name; the server names it', na?.cd?.k?.stringValue === 'nation' && na.cd.id.stringValue === uidB && na.cd.nm.stringValue === 'Readmoor', JSON.stringify(na));
check('the card shows its flag, people, cities, land and rank', await until(async () => { const c = await card(A, na?.id); return /Readmoor/.test(c) && /People/.test(c) && /Cities/.test(c) && /hexes/.test(c) && /Rank/.test(c); }), await card(A, na?.id));
check('the card links to the nation for another reader', !!(await A.$(`#rgc-list .rgc-l[data-id="${na?.id}"] .rgc-cd [data-act="visit"][data-id="${uidB}"]`)));
await sleep(1600); await say(A, '/nation Nowhereland');
check('an unknown nation is refused in the game', await until(async () => /No nation called “Nowhereland” in your region/.test(await text(A, '#rgc-dock'))));

/* ── 4b. /help <topic>: a card that opens that section of How to play (2026-11-20) ── */
await sleep(1600); await say(A, '/help war');
const hp = await until(async () => (await lines(reg)).find(l => /^\/help war/.test(l.x || '') && l.cd), 15000);
check('/help war keeps a help card naming the War section', hp?.cd?.k?.stringValue === 'help' && hp.cd.s.stringValue === 'war', JSON.stringify(hp));
check('another reader sees a link to the section', await until(async () => /How to play/.test(await card(B, hp?.id)) && !!(await B.$(`#rgc-list .rgc-l[data-id="${hp?.id}"] .rgc-cd [data-act="help-open"][data-k="war"]`)), 15000), await card(B, hp?.id));
await B.click(`#rgc-list .rgc-l[data-id="${hp?.id}"] .rgc-cd [data-act="help-open"]`);
check('the link opens How to play at War, unfolded', await until(() => B.evaluate(() => G.S.view === 'help' && !!document.getElementById('hb-war') && !document.getElementById('hb-war').hidden), 10000));
await sleep(1600); await say(A, '/help zqxwv');
check('a topic the guide does not have is refused in the game', await until(async () => /No part of How to play matches/.test(await text(A, '#rgc-dock'))));
await A.fill('#rgc-x', '');

/* ── 5. the server checks the card ── */
const civic = d => A.evaluate(async d => { try { const api = await window.claude.use('civic'), r = await api.request(d); return r && r.data && !('ok' in r) ? r.data : r; } catch (e) { return { err: e.details?.code || e.code || String(e) }; } }, d);
check('a card of an unknown kind is refused', (await civic({ op: 'rcPost', reg, x: '/x', cd: { k: 'treasure' } })).err === 'rc_card');
check('a nation that is not there is refused', (await civic({ op: 'rcPost', reg, x: '/nation x', cd: { k: 'nation', id: 'nobody123', pop: 1, ci: 1, hx: 1, i: 0 } })).err === 'rc_card');
await sleep(1600);
const extra = await civic({ op: 'rcPost', reg, x: '/rank', cd: { k: 'rank', i: 2, p: 50, n: 3, evil: '<b>' } });
const ex = await until(async () => (await lines(reg)).find(l => l.id === extra.id), 10000);
check('only the card’s own fields are kept', !!ex && !('evil' in ex.cd) && Number(ex.cd.p.integerValue) === 50, JSON.stringify(ex));

/* ── 6. the world chat ── */
await chatTab(A, 'world'); await sleep(1800);
await say(A, '/stock');
const ws = await until(async () => (await lines('world')).find(l => l.x === '/stock' && l.cd), 15000);
check('a card works in the world chat too', ws?.cd?.k?.stringValue === 'stock', JSON.stringify(ws) + ' ' + await text(A, '#rgc-dock'));

/* ── 7. a duel: Edict, Army, Gold, best of three ── */
await A.click('#rgc-tab-region'); await B.click('#rgc-tab-region'); await sleep(1800);
await A.fill('#rgc-x', '');
await A.click('#rgc-addb-rgc');
check('the + menu offers a duel', /Duel/.test(await text(A, '#rgc-addm-rgc [data-rgc="duel"]')), await text(A, '#rgc-addm-rgc'));
await A.click('#rgc-addm-rgc [data-rgc="duel"]');
const duels = async () => (await restListAdmin(`rchat/${reg}/chat`)).filter(d => d.fields.du).map(d => ({ id: d.id, a: d.fields.a?.stringValue, du: d.fields.du.mapValue.fields }));
const d1 = await until(async () => (await duels()).find(d => d.a === uidA), 15000);
check('Duel calls a duel on a line of its own, open to any nation', d1?.du?.s?.stringValue === 'open' && !d1.du.to, JSON.stringify(d1));
const duel = `#rgc-list .rgc-l[data-id="${d1?.id}"] .rgd`, pick = k => `${duel} [data-rgd="pick"][data-k="${k}"]`;
check('the challenger sees its card fetched and drawn, waiting, with a clock', await until(async () => /Waiting for a nation to take it up · \d+:\d\d/.test(await text(A, duel)), 15000), await text(A, duel));
check('another nation of the region is offered to take it up', await until(async () => !!(await B.$(duel + ' [data-rgd="join"]')), 15000), await text(B, duel));
await B.click(duel + ' [data-rgd="join"]');
check('taken up: both are asked to choose', await until(async () => /Round 1: choose/.test(await text(A, duel)) && /Round 1: choose/.test(await text(B, duel)), 15000), await text(A, duel) + ' | ' + await text(B, duel));
await A.click(pick('e'));
check('the challenger’s choice is shown to it alone', await until(async () => /You chose Edict\. Waiting for Readmoor/.test(await text(A, duel))), await text(A, duel));
const half = (await duels()).find(d => d.id === d1?.id)?.du;
check('the line says only who has chosen, never what', half?.pk?.stringValue === 'a' && !(half.r?.arrayValue?.values?.length) && !JSON.stringify(half).includes('"e"'), JSON.stringify(half));
await B.click(pick('a'));
check('round 1: an Edict commands an Army, for both readers', await until(async () => /Round 2: choose/.test(await text(A, duel)) && /Cardonia’s Edict commands Readmoor’s Army/.test(await text(B, duel)), 15000), await text(A, duel));
await A.click(pick('a'));
await until(async () => !!(await B.$(pick('g'))));
await B.click(pick('g'));
check('round 2: an Army seizes Gold; Cardonia wins 2–0, for both readers', await until(async () => /Cardonia wins 2–0/.test(await text(A, duel)) && /Cardonia wins 2–0/.test(await text(B, duel)), 15000), await text(B, duel));
const end = (await duels()).find(d => d.id === d1?.id)?.du;
check('the line keeps the result', end?.s?.stringValue === 'done' && end.w?.stringValue === 'a' && (end.r?.arrayValue?.values || []).map(v => v.stringValue).join() === 'ea,ag', JSON.stringify(end));
check('no buttons are left on a duel that is over', !(await A.$(duel + ' [data-rgd]')) && !(await B.$(duel + ' [data-rgd]')));
await A.screenshot({ path: OUT + '/chat-duel.png' });

/* ── 8. a pinned line: staff in any chat (a Delegate in its own region's: test/civic.test.mjs) ── */
check('a player is not offered to pin', await (async () => { await B.click(`#rgc-list .rgc-more[data-id="${st?.id}"]`); const has = !!(await B.$(`#rgc-list [data-rgc="pin"][data-id="${st?.id}"]`)); await B.keyboard.press('Escape'); return !has; })());
await setClaims(uidA, { mod: true }); await A.reload(); await ready(A); await openChat(A); await A.click('#rgc-tab-region');
await A.click(`#rgc-list .rgc-more[data-id="${st?.id}"]`);
await A.click(`#rgc-list [data-rgc="pin"][data-id="${st?.id}"]`);
check('a moderator pins a line from its menu; the other reader sees it above the lines', await until(async () => /Pinned by the Edictum team/.test(await text(B, '#rgc-pin')) && /Cardonia: \/stock/.test(await text(B, '#rgc-pin')), 15000), await text(B, '#rgc-pin'));
check('the player has no Unpin; the moderator has', !(await B.$('#rgc-pin [data-rgc="unpin"]')) && await until(async () => !!(await A.$('#rgc-pin [data-rgc="unpin"]'))));
await B.click('#rgc-pin [data-rgc="pin-go"]');
check('a tap on the bar goes to the line', await until(async () => !!(await B.$(`#rgc-list .rgc-l.flash[data-id="${st?.id}"]`)), 5000));
await B.screenshot({ path: OUT + '/chat-pin.png' });
await A.click('#rgc-pin [data-rgc="unpin"]');
check('Unpin takes it away for both', await until(async () => !(await B.isVisible('#rgc-pin')) && !(await A.isVisible('#rgc-pin')), 15000));

await finish();
