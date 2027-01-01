// Observing a nation with its player's permission (docs/observe.md): a mentor asks in Messages, the player allows it with
// the card under the letter, the mentor looks and can do nothing, and what the player did not open stays closed: letters,
// chats, settings, the army, the spies and every classified topic. The player stops it, and with the tick it all opens.
import { OUT, player, open, ready, found, nationDoc, localNation, until, check, finish, text, clearEmulators, nav, sleep, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const M = await player('mentor'), P = await player('player'), X = await player('stranger');
const uidM = await open(M); await found(M, 'Guidia');
const uidP = await open(P); await P.evaluate(() => localStorage.setItem('statehood.region', 'frostmarch')); await P.reload(); await ready(P); await found(P, 'Playeria');
const uidX = await open(X); await found(X, 'Strangia');
const saved = p => until(async () => { const n = await localNation(p); return n?._rev > 0 && !n._dirty; }, 25000);
check('three nations, the player’s in another region', await until(async () => (await nationDoc(uidP))?.reg === 'frostmarch', 15000) && await saved(M) && await saved(P) && await saved(X));
/* the player keeps their economy and their laws classified, and has a spy's file and an army of a known size */
await P.evaluate(() => { const n = G.clone(G.S.nation); n.vl = { c: ['eco', 'leg'] }; n.intel = [{ t: Date.now(), k: 'scout', tg: 'npc-vellmark', x: 'SECRET-REPORT' }]; G.commit(n); G.PG.saveSoon(); }); await sleep(1500);
check('the player’s record is saved with its secrets', await saved(P) && await until(async () => /"vl"/.test(JSON.stringify(await nationDoc(uidP))), 10000));
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/mentors/${uidM}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { t: { integerValue: String(Date.now()) }, nm: { stringValue: 'Guidia' }, by: { stringValue: 'admin' }, reg: { stringValue: 'meridian' } } }) });
await until(async () => await M.evaluate(id => !!(G.S.mentors && G.S.mentors.has(id)), uidM), 15000);

const talk = async (p, id) => { await p.evaluate(id => { location.hash = '#nation'; }, id); await p.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'nt-go'; b.dataset.v = 'messages'; b.dataset.peer = id; b.dataset.dl = 'mt:' + id + ':look'; document.body.appendChild(b); b.click(); b.remove(); }, id); return until(async () => await p.evaluate(id => G.S.view === 'messages' && G.S.msgPeer === id && !!document.querySelector('.thread-h'), id), 10000); };
const look = async () => { const f = (await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/looks/${uidM}~${uidP}`, { headers: { authorization: 'Bearer owner' } }).then(r => r.json())).fields || {}; return { st: f.st?.stringValue, sec: f.sec?.booleanValue, last: +f.last?.integerValue || 0, until: +f.until?.integerValue || 0 }; };
check('the mentor’s conversation with the player opens', await talk(M, uidP));
check('and offers to ask', await until(async () => !!await M.$('[data-act="look-ask"]'), 15000));
await M.fill('#dm-text', 'half a letter'); await M.click('[data-act="look-ask"]'); await M.fill('#look-why', 'your food shortage'); await M.screenshot({ path: OUT + '/observe-ask.png' });
await M.click('#look-form button[type="submit"]');
check('the request is on the server, and the strip says it waits', await until(async () => (await look()).st === 'ask' && /have not answered yet/.test(await text(M, '.look-strip')), 15000), await text(M, '.look-strip'));
check('the mentor’s own draft is still there', await M.inputValue('#dm-text') === 'half a letter');
check('a stranger is offered nothing of the kind', await talk(X, uidP) && await sleep(1500).then(() => X.$('[data-act="look-ask"]')) === null);

await talk(P, uidM);
check('the player gets a letter with the card', await until(async () => /Guidia, an Edictum Mentor, asks to observe your nation/.test(await text(P, '.look-card')) && /your food shortage/.test(await text(P, '.bubs')), 25000), await text(P, '.look-card'));
check('which names what they keep classified', /classified \(economy, legislation\)/.test(await text(P, '.look-sec')), await text(P, '.look-sec'));
await P.screenshot({ path: OUT + '/observe-card.png' });
const size = P.viewportSize(); await P.setViewportSize({ width: 375, height: 780 }); await sleep(400);
check('on a phone the card and its three answers fit', await P.evaluate(() => { const c = document.querySelector('.look-card'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && [...c.querySelectorAll('button')].every(b => b.getBoundingClientRect().right <= r.right && b.getBoundingClientRect().height >= 32); }));
await P.screenshot({ path: OUT + '/observe-phone.png' }); await P.setViewportSize(size); await sleep(300);
await P.click('[data-act="look-answer"][data-v="0"]');
check('a no is a no', await until(async () => (await look()).st === 'no' && /You said no/.test(await text(P, '.look-card')), 15000));
check('and the mentor can ask again at once', await until(async () => !!await M.$('[data-act="look-ask"]'), 15000));
await M.click('[data-act="look-ask"]'); await M.click('#look-form button[type="submit"]');
check('the second letter has the card, the first says it is over', await until(async () => { const t = await P.$$eval('.look-card', e => e.map(x => x.textContent)); return t.length === 2 && /An earlier request/.test(t[0]) && /asks to observe/.test(t[1]); }, 30000));
await P.click('[data-act="look-answer"][data-v="1"]');
check('the player allows a day, without the secret parts', await until(async () => { const l = await look(); return l.st === 'yes' && l.sec !== true && Math.abs(l.until - Date.now() - 864e5) < 6e4; }, 15000));
check('their strip says so, and that nobody has looked yet', await until(async () => /Guidia may observe your nation until .* secret parts stay closed .* not looked yet/.test(await text(P, '.look-strip')), 10000), await text(P, '.look-strip'));

const enter = async () => { await until(async () => !!await M.$('[data-act="look-open"]'), 15000); await Promise.all([M.waitForEvent('load'), M.click('[data-act="look-open"]')]); await ready(M);
  return until(async () => /Observing Playeria/.test(await text(M, '.look-bar')) && await M.evaluate(id => G.S.uid === id && G.S.nation?.name === 'Playeria' && G.S.mode === 'readonly', uidP), 25000); };
check('the mentor’s page is the player’s nation, in its region, with a bar', await enter(), await text(M, '.look-bar'));
check('the bar says until when, and that the secrets stay closed', /Open to you until .*secret parts stay closed/.test(await text(M, '.look-bar')), await text(M, '.look-bar'));
await sleep(1500); await M.screenshot({ path: OUT + '/observe-look.png' });
check('no bell, no chat, no search, no staff door', await M.evaluate(() => !document.querySelector('.bell,.ux-search-button,.adm-pill,.rgc-btn,.sg-gear')));
const menu = await M.$$eval('.nav [data-v]', els => els.map(e => e.dataset.v));
check('the menu holds the open pages alone', menu.includes('cities') && menu.includes('map') && !['messages', 'settings', 'shop', 'customise', 'community', 'intel', 'war', 'issues', 'government', 'trade'].some(v => menu.includes(v)), menu.join(' '));
check('the letters and the spies’ work are not in the page', await M.evaluate(() => !G.S.nation.dm?.length && !G.S.nation.spy && !/SECRET-REPORT/.test(JSON.stringify(G.S.nation))));
const show = async v => { await M.evaluate(v => { location.hash = '#' + v; }, v); await until(async () => await M.evaluate(v => G.S.view === v, v), 4000); await sleep(350); return text(M, '.main'); };
const open1 = {}, shut = {};
for (const v of ['nation', 'map', 'cities', 'diplomacy', 'research', 'stats', 'census', 'region', 'museum', 'achievements', 'dispatch', 'assembly', 'games', 'help']) { const t = await show(v); open1[v] = !/stays closed|could not be drawn/.test(t) && t.length > 60; }
check('the pages a look opens draw', Object.values(open1).every(Boolean), JSON.stringify(open1));
for (const v of ['messages', 'settings', 'customise', 'shop', 'community', 'chronicle', 'gethelp', 'intel', 'war', 'issues', 'trade', 'government']) { const t = await show(v); shut[v] = /This page stays closed/.test(t); }
check('letters, chats, settings, purchases, the army, the spies and the classified topics stay closed', Object.values(shut).every(Boolean), JSON.stringify(shut));
await show('nation');
const home = await text(M, '.main');
check('the army and the economy are blacked out on the Nation page', await M.evaluate(() => [...document.querySelectorAll('.cls-row dt')].map(e => e.textContent).join()).then(t => /Army/.test(t) && /Economic output/.test(t)) && !/\d[\d,]* brigades?/.test(home), home.slice(0, 200));
await show('census'); check('the Census gives neither the army’s figure nor its rank', await M.evaluate(() => [...document.querySelectorAll('#cen-army .cen-r,#cen-gdp .cen-r')].map(e => e.textContent.trim()).join()) === 'Classified,Classified', await text(M, '#cen-army'));
const tries = await M.evaluate(async uid => { const db = await window.claude.use('db'), civic = await window.claude.use('civic'), code = p => p.then(() => 'sent', e => e.code);
  const n = structuredClone(G.S.nation); n.name = 'Hijacked'; G.commit(n);
  return [G.S.nation.name, await code(db.doc('nations/' + uid).set({ name: 'Overwritten', reg: 'frostmarch' })), await code(civic.request({ op: 'vote' })), await code(civic.request({ op: 'lookAnswer', by: 'x', ok: true, days: 7 })), await code(db.doc('nationp/' + uid).get())].join(','); }, uidP);
check('nothing can be done, and the player’s own half is refused by the rules', /^Playeria,read_only,read_only,read_only,(not_granted|permission)/.test(tries), tries);
check('the player sees that they looked', (await look()).last > 0 && await until(async () => /Last looked/.test(await text(P, '.look-strip')), 10000), await text(P, '.look-strip'));

await P.click('.look-strip [data-act="look-end"]');
check('the player stops it, and the mentor’s page closes by itself', await until(async () => /This nation is closed to you/.test(await text(M, '#app')) && /ended your permission/.test(await text(M, '#app')) && await M.evaluate(() => G.S.nation === null), 15000), (await text(M, '#app')).slice(0, 200));
await Promise.all([M.waitForEvent('load'), M.click('.pv-bar [data-act="pv-exit"]')]); await ready(M);
check('back at home, in the same conversation, with their own nation', await until(async () => await M.evaluate(id => G.S.nation?.name === 'Guidia' && G.S.view === 'messages' && G.S.msgPeer === id, uidP), 25000));
await until(async () => !!await M.$('[data-act="look-ask"]'), 15000); await M.click('[data-act="look-ask"]'); await M.click('#look-form button[type="submit"]');
await until(async () => !!await P.$('[data-look-sec]'), 30000); await P.check('[data-look-sec]'); await P.click('[data-act="look-answer"][data-v="7"]');
check('with the tick, a week and the secret parts', await until(async () => { const l = await look(); return l.st === 'yes' && l.sec === true && l.until - Date.now() > 6 * 864e5; }, 15000));
check('the mentor looks again', await enter());
const sec = {}; for (const v of ['intel', 'war', 'issues', 'trade', 'government']) { const t = await show(v); sec[v] = !/stays closed|could not be drawn/.test(t) && t.length > 60; }
check('now the army, the spies and the classified pages open', Object.values(sec).every(Boolean), JSON.stringify(sec));
check('but never the letters', /This page stays closed/.test(await show('messages')));
await show('census'); check('and the Census ranks the army again', /^#\d+ of/.test(await text(M, '#cen-army .cen-r')), await text(M, '#cen-army'));
await show('nation'); check('and the army is no longer blacked out', /\d[\d,]* brigades?/.test(await text(M, '.main')));

await X.evaluate(id => sessionStorage.setItem('edictum.pview', id + '|frostmarch|l'), uidP); await X.reload(); await ready(X);
check('a tab that helps itself is told no by the server, and shows nothing', await until(async () => /This nation is closed to you/.test(await text(X, '#app')) && await X.evaluate(() => G.S.nation === null), 20000), (await text(X, '#app')).slice(0, 160));
check('the player’s record is as they left it', (await nationDoc(uidP))?.name === 'Playeria');
await finish();
