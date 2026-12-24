// Par Pari chat (functions/regionchat.js, RC_PP; 20 Dec 2026, docs/par-pari.md › The Par Pari chat), on the emulators:
// the chat of Par Pari for every player of every region. Its tab, Par Pari, shows for everyone right after World and goes
// when a player turns it off in Settings › Chat (dmx.pp 0). A ranked match's result (written here as functions/parpari.js
// writes it, docs/par-pari.md › The result line) is drawn as a card with both nations, their flags, regions and groups,
// the score, the Seals, a laurel for a promotion, the cards in play and a link to the Par Pari page; players react to it
// and answer it, and the answer quotes Par Pari. A line written in one region reaches a nation of another, and never the
// world chat. The admin portal's Region chats lists it after the Spanish chat and marks a result.
// Settings › Notifications › Par Pari mutes Par Pari's notices or turns them off (dmx.ppn): the counts, the bell's
// report, no shout-out in the region chat, and the Par Pari page's gear opens the card.
//   npm run test:par-pari-chat
import { player, open, ready, found, register, until, check, finish, setClaims, text, restListAdmin, clearEmulators, sleep, nav, chatTab, OUT, FS_HOST, PROJECT, ownSave } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('valoria'), F = await player('north');
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Valoria');
const uidF = await open(F); await F.evaluate(() => localStorage.setItem('statehood.region', 'frostmarch')); await F.reload(); await ready(F);
await found(F, 'Svoboda');
await register(A); await register(B); await register(F);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
const regB = await B.evaluate(() => G.S.nation.reg), regF = await F.evaluate(() => G.S.nation.reg);
check('the two nations live in two regions', regF === 'frostmarch' && regB !== regF, regB + ' / ' + regF);

const lines = async ch => (await restListAdmin('rchat/' + ch + '/chat')).map(d => ({ id: d.id, a: d.fields.a?.stringValue, x: d.fields.x?.stringValue, rg: d.fields.rg?.stringValue,
  tm: d.fields.tm?.booleanValue, rv: d.fields.rv?.mapValue?.fields || {}, r: d.fields.r?.mapValue?.fields || null }));
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const closeChat = async p => { await p.evaluate(() => { const b = document.querySelector('#rgc-dock:not([hidden]) [data-rgc="close"]'); if (b) b.click(); }); await sleep(200); };
const tabs = p => p.evaluate(() => G.CHAT().flat);
const tabsNow = async p => { await openChat(p); const t = await tabs(p); await closeChat(p); return t; };
const shown = p => p.$$eval('#rgc-list .rgc-l:not(.pend) .rgc-x', l => l.map(x => x.textContent));
const chat = p => p.evaluate(() => { const c = G.CHAT(); return { ppOn: c.ppOn, pp: c.pp, ppNamed: c.ppNamed, count: c.count, tab: c.tab, news: c.news, ppn: window.EDICTUM_PROBE.ppNtf.ppNtf() }; });
/* a document written past the rules, as the server writes it (the Firestore emulator takes "Bearer owner" as an admin) */
const val = v => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v }
  : v instanceof Date ? { timestampValue: v.toISOString() } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : typeof v === 'object' ? { mapValue: { fields: fieldsOf(v) } } : { stringValue: String(v) };
const fieldsOf = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const put = (path, o) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: fieldsOf(o) }) }).then(r => r.status);

/* ── 1. the tab: on for everyone, in the World list after the World chat (21 Dec 2026, the owner), in porphyry ── */
check('a nation has the Par Pari chat after the World chat, before Happenings, with nothing chosen', await until(async () => JSON.stringify(await tabsNow(B)) === JSON.stringify(['region', 'world', 'pp', 'haps'])), JSON.stringify(await tabsNow(B)));
check('in the World list, not a category of its own', JSON.stringify(await B.evaluate(() => G.CHAT().cats)) === JSON.stringify([['region', ['region']], ['world', ['world', 'pp']], ['haps', ['haps']]]), JSON.stringify(await B.evaluate(() => G.CHAT().cats)));
check('so does a nation of another region', await until(async () => (await tabsNow(F)).includes('pp')));
check('nothing was written for it', await B.evaluate(() => G.S.nation.dmx?.pp === undefined));
await openChat(B);
await chatTab(B, 'pp');
check('chosen from the World list, the World tab says Par Pari, with its header and intro', await until(async () => /^World\s*Par Pari/.test(await text(B, '#rgc-cat-world')) && !(await B.$('#rgc-tabs > #rgc-tab-pp')) && (await text(B, '.rgc-ht .eyebrow')) === 'Par Pari chat'
  && /ranked match lands here/.test(await text(B, '.rgc-intro')) && /Be kind/.test(await text(B, '.rgc-intro'))), await text(B, '#rgc-dock'));
check('an empty Par Pari chat says so and offers first lines of its own', await until(async () => /No matches yet/.test(await text(B, '#rgc-list')) && /Good luck this week/.test(await text(B, '#rgc-list .rgc-chips'))), await text(B, '#rgc-list'));
const dock = await B.evaluate(() => { const d = document.getElementById('rgc-dock'); return { ch: d.dataset.ch, c: getComputedStyle(d).getPropertyValue('--rgc-c').trim().toLowerCase() }; });
check('the drawer wears porphyry (light or dark)', dock.ch === 'pp' && ['#6a2c8e', '#c9a3f0'].includes(dock.c), JSON.stringify(dock));
check('the box asks for a line to the Par Pari chat', await B.getAttribute('#rgc-x', 'placeholder') === 'Write to the Par Pari chat…');

/* ── 2. a ranked match's result, drawn as a card ── */
/* played in the Legion: its five cards (functions/parpari-core.js, PP_THEMES) */
const LEGION = ['mil+', 'sci+', 'tax+', 'health+', 'safety-'];
const MID = 'A1b2C3d4E5f6G7h8I9J0', RID = ('pp' + MID).slice(0, 20), now = Date.now();
const st = await put('rchat/pp/chat/' + RID, { a: 'parpari', nm: 'Par Pari', x: `Valoria (${regB}) beat Svoboda (Frostmarch) 3–2 in Par Pari, in the Legion.`, t: now, th: 'legion', exp: new Date(now + 86400000), st: 'admin', tm: true, sys: 'pp',
  m: MID, w: 0, A: { u: uidB, nm: 'Valoria', rg: regB, g: 1, gn: 'Parchment I', d: 24, up: 1 }, B: { u: uidF, nm: 'Svoboda', rg: 'frostmarch', g: 0, gn: 'Paper III', d: -18 },
  c: LEGION.map((c, i) => ({ c, w: ['a', 'b', 'a', '', 'a'][i] })), sc: [3, 2], win: 'a' });
check('the result line is in the Par Pari chat', st === 200, String(st));
const card = `#rgc-list .ppc-res[data-id="${RID}"]`;
check('it shows as a card: both nations, their groups and Seals, the score, and the winner', await until(async () => { const t = await text(B, card);
  return /Valoria/.test(t) && /Svoboda/.test(t) && /Parchment I/.test(t) && /Paper III/.test(t) && /\+24/.test(t) && /−18/.test(t) && /Frostmarch/.test(t); }, 15000), await text(B, card));
check('the score reads 3–2 and Valoria is marked the winner', (await text(B, card + ' .ppc-sc')) === '3–2' && !!(await B.$(card + ' .ppc-side-a.win')) && !!(await B.$(card + ' .ppc-side-b.lost')));
check('a laurel for the promotion', /moves up to Parchment I/.test(await text(B, card + ' .ppc-up')) && !!(await B.$(card + ' .ppc-laurel')));
check('once the rules are in, the five cards in play, coloured by who took them', await until(async () => (await B.$$(card + ' .ppc-chip')).length === 5 && (await B.$$(card + ' .ppc-chip.ppc-w-a')).length === 3
  && (await B.$$(card + ' .ppc-chip.ppc-w-b')).length === 1, 15000), String((await B.$$(card + ' .ppc-chip')).length));
check('the theme in its header, and its cards by their themed names', (await text(B, card + ' .ppc-th')) === 'The Legion' && /Largest Legions/.test(await text(B, card + ' .ppc-chips')) && /Bandits on the Roads/.test(await text(B, card + ' .ppc-chips')), await text(B, card + ' .rgc-sh') + ' | ' + await text(B, card + ' .ppc-chips'));
check('it is the reader’s own result', !!(await B.$(card + '.me')));
await B.screenshot({ path: OUT + '/par-pari-chat-card.png' });

/* ── 3. a reaction and an answer, from another region ── */
await openChat(F); await chatTab(F, 'pp');
check('the result reaches the Frostmarch', await until(async () => !!(await F.$(card)), 15000));
await F.click(`.rgc-more[data-id="${RID}"]`); await F.click(`${card} [data-rgc="react"][data-k="hear"]`);
check('a reaction to it is kept by the server', await until(async () => (await lines('pp')).find(l => l.id === RID)?.rv?.[uidF]?.stringValue === 'hear', 15000));
await F.click(`.rgc-more[data-id="${RID}"]`); await F.click(`${card} [data-rgc="reply"]`);
check('answering it names Par Pari above the box', await until(async () => /Answering Par Pari/.test(await text(F, '#rgc-rebar'))), await text(F, '#rgc-rebar'));
await F.fill('#rgc-x', 'Well played, Valoria!'); await F.press('#rgc-x', 'Enter');
const ans = await until(async () => (await lines('pp')).find(l => /Well played/.test(l.x || '')), 15000);
check('the answer reaches the Par Pari chat from the Frostmarch, quoting Par Pari', !!ans && ans.rg === 'frostmarch' && ans.r?.nm?.stringValue === 'Par Pari' && ans.r?.pp?.booleanValue === true && !ans.r?.tm, JSON.stringify(ans));
check('and it is not in the world chat', !(await lines('world')).some(l => /Well played/.test(l.x || '')));
check('Valoria reads it, with the quote', await until(async () => (await shown(B)).includes('Well played, Valoria!'), 15000));
await closeChat(F);

/* ── 4. the way to the Par Pari page ── */
await B.click(`${card} [data-act="go"][data-v="parpari"]`);
check('Open Par Pari opens its page', await until(() => B.evaluate(() => [...document.querySelectorAll('h1')].some(h => /Par Pari/.test(h.textContent))), 15000), await text(B, 'h1'));
await closeChat(B);

/* ── 5. a player turns it off, and on again ── */
await nav(F, 'settings'); await F.click('#sg-tab-chat');
check('Settings › Chat has a Par Pari chat card, on with nothing chosen', await until(async () => !!(await F.$('#set-chat-pp')) && await F.isChecked('#set-chat-pp [data-rgc="set-pp"]')));
await F.uncheck('#set-chat-pp [data-rgc="set-pp"]');
check('turned off, it is kept with the nation (dmx.pp 0), and the tab goes', await until(async () => await F.evaluate(() => G.S.nation.dmx?.pp === 0) && !(await tabsNow(F)).includes('pp')));
check('and the chat no longer listens to it', await until(async () => !(await chat(F)).ppOn));
await F.check('#set-chat-pp [data-rgc="set-pp"]');
check('turned on, the choice is gone and the tab is back', await until(async () => await F.evaluate(() => G.S.nation.dmx?.pp === undefined) && (await tabsNow(F)).includes('pp')));

/* ── 5b. Par Pari's notices: muted, then off, then on again (Settings › Notifications › Par Pari, dmx.ppn;
   docs/par-pari.md › Notices). Valoria writes to Svoboda in the Par Pari chat, Par Pari tells a promotion there,
   and Svoboda's defence hand has a report in the bell ── */
const NOTE = ('ppnote' + MID).slice(0, 20), SHOUT = ('ppshout' + MID).slice(0, 20), t5 = Date.now();
check('a line to Svoboda in the Par Pari chat', await put('rchat/pp/chat/' + NOTE, { a: uidB, nm: 'Valoria', x: 'Good luck this week, Svoboda!', t: t5, rg: regB, exp: new Date(t5 + 86400000) }) === 200);
check('a promotion told in the Par Pari chat', await put('rchat/pp/chat/' + SHOUT, { a: 'parpari', nm: 'Par Pari', x: 'Svoboda (Frostmarch) moved up to Vellum.', t: t5, exp: new Date(t5 + 86400000), st: 'admin', tm: true, sys: 'pps', k: 'up' }) === 200);
/* and what the region's chat was told until 24 December 2026, whose lines are still with the server: the game leaves them out */
const OLDUP = ('ppsupsetw' + MID).slice(0, 20), OLDPR = ('ppsupa' + MID).slice(0, 20);
check('an old promotion’s line in the Frostmarch’s chat', await put('rchat/frostmarch/chat/' + OLDPR, { a: 'parpari', nm: 'Par Pari', x: 'Svoboda moved up to Parchment in Par Pari.', t: t5 - 2000, exp: new Date(t5 + 86400000), st: 'admin', tm: true, sys: 'pps', k: 'up' }) === 200);
check('an old upset’s line in the Frostmarch’s chat', await put('rchat/frostmarch/chat/' + OLDUP, { a: 'parpari', nm: 'Par Pari', x: 'An upset in Par Pari: Valoria (Meridian Reach) beat Svoboda (Frostmarch), 188 Seals above it, 2–1.', t: t5 - 1000, exp: new Date(t5 + 86400000), st: 'admin', tm: true, sys: 'pps', k: 'upset' }) === 200);
const ppAway = p => p.evaluate(() => { const P = window.EDICTUM_PROBE.parpari().PP_AWAY; P.ay = { n: 2, w: 1, l: 1, d: 0, s: 3, f: 0, t: Date.now() }; P.at = Date.now(); });
const ppBell = p => p.evaluate(() => G.RGNX().notifItems(Date.now()).ev.filter(x => x.k === 'parpari').map(x => !!x.read));
const counts = p => p.evaluate(() => { const c = G.CHAT(); return { pp: c.pp, ppNamed: c.ppNamed, region: c.region, count: c.count, shout: c.mix(c.RGC.list).some(m => m.sys === 'pps' || m.a === 'parpari'), told: c.RGPP.list.filter(m => m.sys === 'pps').map(m => m.x) }; });
await F.click('#sg-tab-notif');
check('Settings › Notifications has a Par Pari card, on, kept on all the player’s devices', await until(async () => !!(await F.$('#set-notif-pp')) && await F.getAttribute('#ntf-pp-on', 'aria-pressed') === 'true'
  && /All your devices/.test(await text(F, '#set-notif-pp .sg-ch'))), await text(F, '#set-notif-pp'));
check('on, the line counts on the Par Pari tab and on the Chat button, and the promotion is in the Par Pari chat', await until(async () => { const c = await counts(F); return c.pp >= 1 && c.ppNamed >= 1 && c.told.includes('Svoboda (Frostmarch) moved up to Vellum.'); }, 15000), JSON.stringify(await counts(F)));
const on5 = await counts(F);
check('the region’s chat has nothing of Par Pari’s: the old lines are with the server, but not in it, nor counted', (await lines('frostmarch')).filter(l => l.id === OLDUP || l.id === OLDPR).length === 2 && !on5.shout
  && await F.evaluate(() => { const c = G.CHAT(); return c.RGC.list.length > 0 && !c.RGC.list.some(m => m.a === 'parpari' || /An upset|moved up/.test(m.x)); }), JSON.stringify(on5));
await ppAway(F);
check('and the defence hand’s report is new in the bell', JSON.stringify(await ppBell(F)) === '[false]', JSON.stringify(await ppBell(F)));
await F.click('#ntf-pp-mute');
check('muted, it is kept with the nation (dmx.ppn 1), and the card says what that does', await until(async () => await F.evaluate(() => G.S.nation.dmx?.ppn === 1) && await F.getAttribute('#ntf-pp-mute', 'aria-pressed') === 'true'
  && /nothing counts them/.test(await text(F, '#ntf-pp-h'))));
const mute5 = await counts(F);
check('muted, the Par Pari tab and the Chat button count none of its lines; the Region tab counts as it did', mute5.pp === 0 && mute5.ppNamed === 0 && mute5.region === on5.region && mute5.count === on5.count - on5.ppNamed, JSON.stringify([on5, mute5]));
check('but the promotion is still in the Par Pari chat, and the report in the bell, as read', mute5.told.length >= 1 && JSON.stringify(await ppBell(F)) === '[true]', JSON.stringify(await ppBell(F)));
await F.click('#ntf-pp-off');
check('off, it is kept as dmx.ppn 0', await until(async () => await F.evaluate(() => G.S.nation.dmx?.ppn === 0) && /tells you nothing/.test(await text(F, '#ntf-pp-h'))));
const off5 = await counts(F);
check('off, nothing counts, the Par Pari chat is as it was, and the bell has no report', off5.pp === 0 && off5.ppNamed === 0 && !off5.shout && off5.told.length === mute5.told.length && off5.region === mute5.region && JSON.stringify(await ppBell(F)) === '[]', JSON.stringify(off5));
/* the page's own save first: the choice was made a moment before this load, and a page that finds its newer save on the server
   sets a change made before then aside (CI, 23 Dec 2026: notices off again, so no line counted; 4 of 20 here) */
await F.reload(); await ready(F); await ownSave(F);
check('the choice outlives a reload', await until(() => F.evaluate(() => G.S.nation.dmx?.ppn === 0 && window.EDICTUM_PROBE.ppNtf.ppNtf() === 'off')));
await nav(F, 'parpari');
check('the Par Pari page has a gear to the card', await until(async () => !!(await F.$('.prp-head .sg-gear[data-to="#set-notif-pp"]')), 15000));
await F.click('.prp-head .sg-gear');
check('which opens it, showing Off', await until(async () => await F.isVisible('#set-notif-pp') && await F.getAttribute('#ntf-pp-off', 'aria-pressed') === 'true', 15000));
await F.click('#ntf-pp-on');
check('on again, the choice is gone and the counts are back', await until(async () => { const c = await counts(F); return await F.evaluate(() => G.S.nation.dmx?.ppn === undefined) && c.pp >= 1 && c.ppNamed >= 1 && c.told.length >= 1 && !c.shout; }, 15000), JSON.stringify(await counts(F)));
await F.screenshot({ path: OUT + '/par-pari-notices.png' });

/* ── 5c. its place in the World list counts only what mentions the reader, and wears its star only then (21 Dec 2026,
   the owner: no mark on it unless someone is mentioned). Svoboda reads the Region chat (the drawer opens on the
   channel last read, Par Pari, which reads what waited there); then Valoria writes to her, and a line to no one comes ── */
const ppItem = '#rgc-cmenu #rgc-tab-pp';
const ppMenu = async p => { if (!(await p.$('#rgc-catc-world[aria-expanded="true"]'))) await p.click('#rgc-catc-world'); await p.waitForSelector(ppItem, { timeout: 5000 });
  const r = { star: !!(await p.$(ppItem + ' .ppc-tabk')), n: await text(p, ppItem + ' .rgc-tn') }; await p.keyboard.press('Escape'); return r; };
await openChat(F); await F.click('#rgc-tab-region');
await until(async () => (await chat(F)).tab === 'region' && (await chat(F)).pp === 0, 10000);
const NOTE2 = ('ppnote2' + MID).slice(0, 20), ANY = ('ppany' + MID).slice(0, 20), ANY2 = ('ppany2' + MID).slice(0, 20), t6 = Date.now();
check('a line to Svoboda and a line to no one in the Par Pari chat', await put('rchat/pp/chat/' + NOTE2, { a: uidB, nm: 'Valoria', x: 'Rematch tomorrow, Svoboda?', t: t6, rg: regB, exp: new Date(t6 + 86400000) }) === 200
  && await put('rchat/pp/chat/' + ANY, { a: uidB, nm: 'Valoria', x: 'Anyone up for a match tonight?', t: t6 + 1, rg: regB, exp: new Date(t6 + 86400000) }) === 200);
check('both lines wait, but the Par Pari chat counts only the one that mentions Svoboda', await until(async () => { const c = await chat(F); return c.pp >= 2 && c.ppNamed >= 1 && c.news.pp === c.ppNamed; }, 15000), JSON.stringify(await chat(F)));
const named6 = (await chat(F)).ppNamed, m6 = await ppMenu(F);
check('in the World list, Par Pari wears its star and that count', m6.star && m6.n === String(named6), JSON.stringify(m6));
await F.click('#rgc-catc-world'); await F.waitForSelector(ppItem, { timeout: 5000 });
await F.screenshot({ path: OUT + '/par-pari-world-list.png' });
await F.click(ppItem);
check('read, its star and its count are gone', await until(async () => (await chat(F)).tab === 'pp' && (await chat(F)).ppNamed === 0, 10000) && await (async () => { await F.click('#rgc-tab-region'); const m = await ppMenu(F); return !m.star && !m.n; })());
check('a new line that mentions no one', await put('rchat/pp/chat/' + ANY2, { a: uidB, nm: 'Valoria', x: 'Who else is still in Paper?', t: Date.now(), rg: regB, exp: new Date(Date.now() + 86400000) }) === 200);
check('brings no star and no count', await until(async () => (await chat(F)).pp >= 1, 15000) && await (async () => { const m = await ppMenu(F); return !m.star && !m.n && (await chat(F)).news.pp === 0; })(), JSON.stringify(await chat(F)));
await closeChat(F);

/* ── 6. staff read it in the admin portal ── */
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-chat"]');
check('Region chats lists the Par Pari chat after the Spanish chat', await until(async () => JSON.stringify((await A.$$eval('#acx-regs .acx-reg', l => l.map(b => b.dataset.v))).slice(0, 4)) === '["world","fr","es","pp"]'
  && /Ranked matches/.test(await text(A, '#acx-regs [data-v="pp"]')), 15000), JSON.stringify(await A.$$eval('#acx-regs .acx-reg', l => l.map(b => b.dataset.v))));
await A.click('#acx-regs [data-v="pp"]');
check('chosen, it shows the result marked as one, and the answer', await until(async () => /System · Par Pari result/.test(await text(A, '#acx-log')) && /Well played/.test(await text(A, '#acx-log')), 15000), await text(A, '#acx-log'));
await A.click('.adm-return'); await ready(A);

await finish();
