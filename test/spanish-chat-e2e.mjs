// Spanish chat (functions/regionchat.js, RC_ES; 19 Dec 2026), on the emulators: the French chat's twin for the nations
// that play in Spanish. Its tab, Español, shows by itself when the interface is in Spanish (Settings › Display ›
// Language) and for anyone who turns it on in Settings › Chat (dmx.rs), and goes when they turn it off. A line written
// in one region reaches a nation of another; it never shows in the world or French chat. The admin portal's Region
// chats lists it after the French chat, whatever the staff member's language, and writes in it as the Edictum team.
//   npm run test:spanish-chat
import { player, open, ready, found, register, until, check, finish, setClaims, text, restListAdmin, clearEmulators, sleep, nav, chatTab, OUT } from './lib.mjs';
await clearEmulators();
const A = await player('admin'), B = await player('espanol'), F = await player('north');
const uidA = await open(A); await found(A, 'Adminland');
const uidB = await open(B); await found(B, 'Castilia');
await open(F); await F.evaluate(() => localStorage.setItem('statehood.region', 'frostmarch')); await F.reload(); await ready(F);
await found(F, 'Frostia');
await register(A); await register(B); await register(F);
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
const regB = await B.evaluate(() => G.S.nation.reg), regF = await F.evaluate(() => G.S.nation.reg);
check('the two nations live in two regions', regF === 'frostmarch' && regB !== regF, regB + ' / ' + regF);

const lines = async ch => (await restListAdmin('rchat/' + ch + '/chat')).map(d => ({ id: d.id, a: d.fields.a?.stringValue, x: d.fields.x?.stringValue, rg: d.fields.rg?.stringValue, tm: d.fields.tm?.booleanValue }));
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const closeChat = async p => { await p.evaluate(() => { const b = document.querySelector('#rgc-dock:not([hidden]) [data-rgc="close"]'); if (b) b.click(); }); await sleep(200); };
/* the channels by their ids, in the order their categories show them; the Spanish chat sits in the World category */
const tabs = p => p.evaluate(() => G.CHAT().flat);
const tabsNow = async p => { await openChat(p); const t = await tabs(p); await closeChat(p); return t; };
const shown = p => p.$$eval('#rgc-list .rgc-l:not(.pend) .rgc-x', l => l.map(x => x.textContent));
const chat = p => p.evaluate(() => { const c = G.CHAT(); return { esOn: c.esOn, es: c.es, esNamed: c.esNamed, count: c.count, tab: c.tab, news: c.news }; });

/* ── 1. in English, no Español tab; in Spanish, it shows by itself ── */
check('a nation playing in English has no Español tab', JSON.stringify(await tabsNow(B)) === JSON.stringify(['region', 'world', 'pp', 'haps']), JSON.stringify(await tabsNow(B)));
await B.evaluate(() => localStorage.setItem('statehood.lang.v1', 'es')); await B.reload(); await ready(B);
check('with the game in Spanish, the Español chat shows after the World chat', await until(async () => JSON.stringify(await tabsNow(B)) === JSON.stringify(['region', 'world', 'es', 'pp', 'haps'])), JSON.stringify(await tabsNow(B)));
check('nothing was written for it: the tab follows the language', await B.evaluate(() => G.S.nation.dmx?.rs === undefined));
await openChat(B);
await chatTab(B, 'es');
check('the channel is named Español on the World tab, and its header and intro are in Spanish', await until(async () => /Español/.test(await text(B, '#rgc-cat-world')) && (await text(B, '.rgc-ht .eyebrow')) === 'Chat en español'
  && (await text(B, '#rgc-h')) === 'En español' && /Aquí conversan las naciones que juegan en español/.test(await text(B, '.rgc-intro'))), await text(B, '#rgc-dock'));
check('an empty Spanish chat says so, offers Spanish first lines, and the box asks for Spanish', await until(async () => /Todavía no hay líneas/.test(await text(B, '#rgc-list'))
  && /¡Hola desde/.test(await text(B, '#rgc-list .rgc-chips'))) && await B.getAttribute('#rgc-x', 'placeholder') === 'Escribe en español…', await text(B, '#rgc-list'));
check('the drawer wears the Spanish chat’s colour', await B.evaluate(() => document.getElementById('rgc-dock').dataset.ch === 'es' && getComputedStyle(document.getElementById('rgc-dock')).getPropertyValue('--rgc-c').trim() !== ''));
await B.screenshot({ path: OUT + '/spanish-chat-tab.png' });

/* ── 2. a line in Spanish reaches the server's Spanish chat, and only it ── */
await B.fill('#rgc-x', '¡Hola a todas las regiones! ¿Quién habla español?'); await B.press('#rgc-x', 'Enter');
check('it shows in the writer’s Español tab', await until(async () => (await shown(B)).includes('¡Hola a todas las regiones! ¿Quién habla español?')));
const e1 = await until(async () => (await lines('es')).find(l => /Quién habla español/.test(l.x || '')), 15000);
check('the server keeps it in the Spanish chat with its author and region', !!e1 && e1.a === uidB && e1.rg === regB, JSON.stringify(e1));
check('it is not in the world chat or the French chat', !(await lines('world')).some(l => /Quién habla/.test(l.x || '')) && !(await lines('fr')).some(l => /Quién habla/.test(l.x || '')));
await closeChat(B);

/* ── 3. a nation playing in English turns it on in Settings › Chat ── */
await nav(F, 'settings'); await F.click('#sg-tab-chat');
check('Settings › Chat has a Spanish chat card, off for a nation playing in English', await until(async () => !!(await F.$('#set-chat-es')) && !(await F.isChecked('#set-chat-es [data-rgc="set-es"]'))));
check('it says the tab shows by itself in Spanish', /shows by itself when the game is in Spanish/.test(await text(F, '#set-chat-es')));
await F.check('#set-chat-es [data-rgc="set-es"]');
check('turned on, it is kept with the nation (dmx.rs 1), and the French choice is untouched', await until(() => F.evaluate(() => G.S.nation.dmx?.rs === 1 && G.S.nation.dmx?.rf === undefined)));
check('and the Español tab shows, though the game is in English', await until(async () => (await tabsNow(F)).includes('es') && !(await tabsNow(F)).includes('fr')));
await openChat(F);
check('the channel counts the line from another region', await until(async () => (await chat(F)).news?.es === 1, 15000), JSON.stringify(await chat(F)));
await chatTab(F, 'es');
const li1 = `#rgc-list .rgc-l[data-id="${e1?.id}"]`;
check('the line reads there with the writer’s name and region; the box asks for Spanish in English', await until(async () => (await shown(F)).includes('¡Hola a todas las regiones! ¿Quién habla español?'))
  && (await text(F, li1 + ' .rgc-nm')) === 'Castilia' && (await text(F, li1 + ' .rgc-from')).length > 2
  && (await text(F, '.rgc-ht .eyebrow')) === 'Spanish chat' && await F.getAttribute('#rgc-x', 'placeholder') === 'Write in Spanish…', await text(F, li1));
check('looking at the channel clears its count', await until(async () => (await chat(F)).es === 0));
await sleep(4200);
await F.focus('#rgc-x'); await F.keyboard.type('@Cast');
check('@ offers the nations that wrote in the Spanish chat, of any region', await until(async () => /@Castilia/.test(await text(F, '#rgc-mn'))));
await F.keyboard.press('Enter'); await F.keyboard.type('¡yo, un poco!'); await F.keyboard.press('Enter');
const e2 = await until(async () => (await lines('es')).find(l => /yo, un poco/.test(l.x || '')), 15000);
check('its answer reaches the Spanish chat from the Frostmarch', !!e2 && e2.rg === 'frostmarch', JSON.stringify(e2));
check('and the nation named counts it on its Chat button', await until(async () => (await chat(B)).esNamed === 1, 15000), JSON.stringify(await chat(B)));
await closeChat(F);

/* ── 4. the Spanish player turns it off, and on again ── */
await nav(B, 'settings'); await B.click('#sg-tab-chat');
check('in Spanish, the card is on and says why, in Spanish', await until(async () => await B.isChecked('#set-chat-es [data-rgc="set-es"]') && /porque el juego está en español/.test(await text(B, '#set-chat-es')) && /Chat en español/.test(await text(B, '#set-chat-es'))), await text(B, '#set-chat-es'));
await B.uncheck('#set-chat-es [data-rgc="set-es"]');
check('turned off, the tab goes though the game is in Spanish (dmx.rs 0)', await until(async () => await B.evaluate(() => G.S.nation.dmx?.rs === 0) && !(await tabsNow(B)).includes('es')));
check('and its line no longer counts on the Chat button', await until(async () => { const c = await chat(B); return !c.esOn && c.esNamed === 0; }), JSON.stringify(await chat(B)));
await B.check('#set-chat-es [data-rgc="set-es"]');
check('turned on, it is back', await until(async () => (await tabsNow(B)).includes('es')));

/* ── 5. staff read it in the admin portal, whatever their language ── */
check('the admin plays in English, without the Español tab', !(await tabsNow(A)).includes('es'));
await A.click('.side-who .adm-pill'); await A.click('.adm-nav [data-v="admin-chat"]');
check('Region chats lists the world chat, the French chat, then the Spanish chat, first', await until(async () => JSON.stringify((await A.$$eval('#acx-regs .acx-reg', l => l.map(b => b.dataset.v))).slice(0, 3)) === '["world","fr","es"]'
  && /In Spanish/.test(await text(A, '#acx-regs [data-v="es"]')), 15000), JSON.stringify(await A.$$eval('#acx-regs .acx-reg', l => l.map(b => b.dataset.v))));
await A.click('#acx-regs [data-v="es"]');
check('chosen, it shows the Spanish chat’s lines with each writer’s region', await until(async () => /Quién habla español/.test(await text(A, '#acx-log')) && /Frostmarch/.test(await text(A, '#acx-log')), 15000), await text(A, '#acx-log'));
check('and the team writes to the Spanish chat', /Write to the Spanish chat as the Edictum team/.test(await text(A, '#acx-f')));
await A.fill('#acx-x', '¡Bienvenidos al chat en español!'); await A.press('#acx-x', 'Enter');
check('the team’s line reaches both regions’ Español tabs', await until(async () => { await openChat(B); await chatTab(B, 'es'); await openChat(F); await chatTab(F, 'es');
  return (await shown(B)).includes('¡Bienvenidos al chat en español!') && (await shown(F)).includes('¡Bienvenidos al chat en español!'); }, 20000));
check('the line went to the Spanish chat only', (await lines('es')).some(l => l.tm && /Bienvenidos/.test(l.x)) && !(await lines('world')).some(l => /Bienvenidos/.test(l.x || '')) && !(await lines('fr')).some(l => /Bienvenidos/.test(l.x || '')));
await A.click('.adm-return'); await ready(A);

await finish();
