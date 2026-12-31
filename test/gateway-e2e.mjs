// The World Gateway (30 December 2026; docs/world-gateway.md) with two players in two regions, against the emulators: a flight
// is offered on the World Gateway page and paid for, the other region's player hears of it and accepts, both games work out
// what it brings, a line goes in the guest book, a trade is declined and its price comes back, and ending the flight reaches
// the other side. The region’s chat names the first nation to open a route to another region. Nobody but the server writes
// a link. The rules are in test/gateway-rules.test.mjs and gateway.test.mjs.
//   npm run test:gateway-e2e
import { player, open, ready, found, nav, text, until, check, finish, sleep, restList, restListAdmin, restPatch, nationDoc, clearEmulators, ownSave, OUT } from './lib.mjs';
import path from 'node:path';
await clearEmulators();

const gw = (p, f, a) => p.evaluate(([src, a]) => (0, eval)('(' + src + ')')(window.EDICTUM_PROBE.gateway(), window.G, a), [f.toString(), a]);
const ready2 = p => until(() => p.evaluate(() => !!(window.EDICTUM_PROBE.gateway && window.EDICTUM_PROBE.gateway().WG.ready && G.S.ownIn)), 45000);
/* the game looks every ten seconds; a test does not wait for it. A save on its way holds it back */
const tick = p => gw(p, W => W.wgTick());
const settled = async (p, f, ms = 40000) => until(async () => { await tick(p); return f(); }, ms, 700);
const stock = p => p.evaluate(() => { const s = G.WH.stockNow(G.S.nation, Date.now()); return Object.fromEntries(['food', 'timber', 'iron', 'oil', 'goods'].map(r => [r, Math.floor(s[r] || 0)])); });
const airport = (p, o) => p.evaluate(o => { const n = G.clone(G.S.nation), now = Date.now(), c = n.cities[0]; c.b = c.b.filter(b => b.k !== 'airport').concat({ k: 'airport', s: now - 9 * 864e5, d: now - 8 * 864e5, a: 1, ...o }); n.stock = { food: 400, timber: 400, iron: 400, oil: 400, goods: 400 }; n.stockAt = now; n._stockSet = true; G.commit(n); G.PG.saveSoon(); G.render(); }, o);
const links = () => restList('regionLinks'), mineOf = (p, k) => gw(p, (W, G, k) => W.wgMine(G.myId()).filter(V => V.k === k).map(V => ({ id: V.id, st: V.st, gb: V.gb, an: V.an, bn: V.bn })), k);
const page = async p => { await nav(p, 'gateway'); await p.waitForSelector('.wgp-tabs', { timeout: 20000 }); };
const card = (p, name) => p.locator('.wgp-card', { hasText: name });

const A = await player('ann'); const uidA = await open(A); await found(A, 'Annland');
const B = await player('bob'); const uidB = await open(B); await B.evaluate(() => localStorage.setItem('statehood.region', 'frostmarch')); await B.reload(); await ready(B); await found(B, 'Bobland');
check('two nations in two regions', await B.evaluate(() => G.S.nation.reg) === 'frostmarch' && await A.evaluate(() => G.S.nation.reg) === 'meridian');
await airport(A, { tr: 4, ln: 'grand' }); await airport(B, {}); check('both read the links of their region', await ready2(A) && await ready2(B));
check('the server has both Airports', await until(async () => (await Promise.all([uidA, uidB].map(u => nationDoc(u).catch(() => null)))).every(n => JSON.stringify(n || {}).includes('"airport"')), 45000));

/* ── a flight ── */
await page(A); check('its own Gateway is told', /Your Grand Gateway in /.test(await text(A, '.wgp-way')), await text(A, '.wgp-way'));
await A.click('[data-wg="kind"][data-v="fly"]'); await A.selectOption('[data-wgf="rg"]', 'frostmarch'); check('the nations of the other region can be chosen', await until(() => A.evaluate(id => !!document.querySelector(`[data-wgf="to"] option[value="${id}"]`), uidB), 30000)); await A.selectOption('[data-wgf="to"]', uidB);
check('what the flight would bring is said before it is paid', await until(async () => /Brings [\d.]+ goods a day and Tourism \+3/.test(await text(A, '#wgp-form')), 20000), await text(A, '#wgp-form'));
const s0 = await stock(A); await A.click('[data-wg="start"]'); check('the offer reaches the server', await settled(A, async () => (await links()).length === 1), JSON.stringify(await gw(A, W => ({ msg: W.WG.msg, busy: W.WG.busy })))); const s1 = await stock(A); check('and is paid for: 120 goods and 60 oil', s0.goods - s1.goods >= 118 && s0.goods - s1.goods <= 122 && s0.oil - s1.oil >= 58, JSON.stringify([s0, s1]));
check('the page says that it waits', await until(async () => /Waiting for their answer/.test(await card(A, 'Bobland').first().textContent().catch(() => '')), 15000));
check('the other player hears of it', await until(async () => (await mineOf(B, 'fly')).length === 1, 15000)); check('its menu has the page now, without a click', await until(() => B.evaluate(() => !!document.querySelector('.nav [data-v="gateway"]')), 5000)); await page(B); check('and finds it on the page, with a number in the menu’s place of the tab', /1/.test(await text(B, '#wgp-t-links')) && /Annland/.test(await text(B, '.wgp-card.ask')), await text(B, '#wgp-p'));
await B.screenshot({ path: path.join(OUT, 'gateway-offer.png'), fullPage: true }); await B.click('.wgp-card.ask [data-wg="yes"]'); check('it stands for both once it is accepted', await until(async () => (await mineOf(A, 'fly'))[0]?.st === 'active' && (await mineOf(B, 'fly'))[0]?.st === 'active', 20000));
check('the asker is told, and its record lets go of the offer', await settled(A, () => A.evaluate(() => !(G.S.nation.gwq || []).length)));
check('both have a stamp of the other’s region', await settled(A, () => A.evaluate(() => !!(G.S.nation.psp || {}).frostmarch)) && await settled(B, () => B.evaluate(() => !!(G.S.nation.psp || {}).meridian)));
const fx = p => gw(p, W => { const F = W.wgOwnFx(); return F && { goods: F.goods, tour: F.tour, oil: F.oil }; }), fa = await fx(A), fb = await fx(B); check('it brings goods and Tourism to both, more to the one that flies, who burns the oil', fa && fb && fa.goods > fb.goods * 1.9 && fb.goods > 0 && fa.tour === 3 && fb.tour === 1 && fa.oil > 0 && fb.oil === 0, JSON.stringify([fa, fb]));
check('the two regions count one link', await until(() => gw(A, W => (W.WG.st.n || {})['frostmarch|meridian'] === 1), 10000));

/* ── the guest book ── */
await page(B); await card(B, 'Annland').first().locator('[data-wg="sign"]').click(); await B.fill('[data-wgf="line"]', 'Lovely coast. Your seagulls stole my sandwich.'); await B.click('[data-wg="signgo"]'); check('a line in the guest book reaches the other side', await until(async () => /seagulls/.test(JSON.stringify((await mineOf(A, 'fly'))[0]?.gb || {})), 15000));
await page(A); await A.click('#wgp-t-arrivals'); check('and stands in the arrivals hall, under who landed', /Bobland/.test(await text(A, '.wgp-board')) && /seagulls stole my sandwich/.test(await text(A, '.wgp-book')), await text(A, '#wgp-p')); await A.click('#wgp-t-links');

/* ── a trade, declined ── */
await A.click('[data-wg="kind"][data-v="deal"]'); await A.selectOption('[data-wgf="rg"]', 'frostmarch'); await until(() => A.evaluate(id => !!document.querySelector(`[data-wgf="to"] option[value="${id}"]`), uidB), 20000); await A.selectOption('[data-wgf="to"]', uidB); await until(() => A.evaluate(() => { const b = document.querySelector('[data-wg="start"]'); return b && !b.disabled; }), 15000); const t0 = await stock(A); await A.click('[data-wg="start"]');
check('a trade is offered', await settled(A, async () => (await mineOf(B, 'deal')).length === 1)); const t1 = await stock(A); await page(B); await B.locator('.wgp-card.ask [data-wg="no"]').first().click(); check('declined, all of its price comes back', await settled(A, async () => { const s = await stock(A); return t0.goods - t1.goods > 110 && s.goods >= t0.goods - 2 && s.oil >= t0.oil - 3 && !(await A.evaluate(() => (G.S.nation.gwq || []).length)); }), JSON.stringify([t0, t1, await stock(A)]));
check('and the offer is cleared away', await until(async () => (await links()).length === 1, 15000), (await links()).length);

/* ── the region is told who opened the first route to another region (docs/region-chat.md, rcRoute) ── */
const told = async reg => (await restListAdmin('rchat/' + reg + '/chat')).filter(d => d.fields.sys?.stringValue === 'rt').map(d => d.fields.x?.stringValue);
check('the region’s chat names the one that flew it first', await until(async () => { await A.evaluate(() => G.PG.saveSoon()); return (await told('meridian')).length === 1; }, 45000, 1500) && (await told('meridian'))[0] === 'Annland is the first nation in this region to open a route to Frostmarch.', JSON.stringify(await told('meridian')));
check('not in the region it flew to: that nation opened nothing', !(await told('frostmarch')).length, JSON.stringify(await told('frostmarch')));
await A.evaluate(() => { const n = G.clone(G.S.nation), now = Date.now(); n.air = (n.air || []).concat({ id: 'air-firstroute', k: 'far', a: n.cities[0].c, t: now, reg: n.reg, rg: 'wildwood', to: 'npc-x' }); G.commit(n); G.PG.saveSoon(); });
check('nor is a long-haul flight forgotten', await until(async () => (await told('meridian')).includes('Annland is the first nation in this region to open a route to the Wildwood.'), 45000, 1500), JSON.stringify(await told('meridian')));
await A.click('.rgc-btn'); await A.waitForSelector('#rgc-dock:not([hidden])'); const cards = () => A.$$eval('#rgc-list .rgc-cast', l => l.map(x => x.innerText.replace(/\s+/g, ' ')));
check('and both are drawn as cards from the system', await until(async () => (await cards()).filter(x => /System · Air routes/i.test(x) && /Annland is the first nation in this region to open a route to (Frostmarch|the Wildwood)\./.test(x)).length === 2, 15000), JSON.stringify(await cards()));
await A.screenshot({ path: path.join(OUT, 'first-route-chat.png') }); await A.click('#rgc-dock [data-rgc="close"]');

/* ── nobody but the server writes them ── */
const lid = (await links())[0].id, denied = async (doc, f) => await restPatch(doc, f) === 403;
check('a page cannot write a link or the state of the world', await denied('regionLinks/' + lid, { st: { stringValue: 'over' } }) && await denied('gatewayState/world', { w: { integerValue: '1' } }));
const inPage = await B.evaluate(async lid => { const r = {}; for (const [k, d] of [['link', 'regionLinks/' + lid], ['world', 'gatewayState/world']]) try { await G.S.db.doc(d).update({ st: 'over' }); r[k] = 'written'; } catch (e) { r[k] = 'refused'; } return r; }, lid).catch(e => String(e)); check('not with a player’s own sign-in either', inPage && inPage.link === 'refused' && inPage.world === 'refused', JSON.stringify(inPage));

/* ── the Great Map draws it ── */
await nav(A, 'world'); await A.click('.map-tabs [data-v="greatmap"]'); check('the Great Map draws the flight', await until(() => A.evaluate(id => window.EDICTUM_PROBE.greatmap().wmFlights(Date.now()).some(f => f.id === 'l:' + id && f.mine), lid), 20000));

/* ── letters between the two regions (docs/letters.md) ── */
const writes = (p, x) => p.fill('#dm-text', x).then(() => p.click('#dm-form button[type="submit"]')), letters = () => restListAdmin('letters');
await nav(A, 'messages'); await A.click('#dm-to'); check('the box says how to find a nation of any region', /Type two letters or more to find a nation in any region/.test(await text(A, '#dm-pk-l')), await text(A, '#dm-pk-l')); await A.fill('#dm-to', 'bob');
check('a player of another region is found by the first letters, with its region', await until(async () => /In every region/.test(await text(A, '#dm-pk-l')) && /Bobland\s*Frostmarch/.test(await text(A, '#dm-pk-l')), 15000), await text(A, '#dm-pk-l'));
const dark = on => A.evaluate(on => { document.documentElement.dataset.theme = on ? 'dark' : 'light'; }, on); await dark(true); await A.screenshot({ path: path.join(OUT, 'letters-find-dark.png') }); await dark(false);
await A.locator('#dm-pk-l .dm-pk-o', { hasText: 'Bobland' }).click(); check('the conversation opens and names the region', /Bobland/.test(await text(A, '.thread-h')) && /Frostmarch/.test(await text(A, '.thread-h')), await text(A, '.thread-h')); await A.screenshot({ path: path.join(OUT, 'letters-far.png'), fullPage: true });
await writes(A, 'Greetings from the Meridian Reach.'); check('the letter is delivered', await until(async () => (await letters()).length === 1, 30000), (await letters()).length);
check('the other player is told who wrote', await until(() => B.evaluate(() => /A letter from Annland/.test(document.body.innerText)), 30000)); await page(B); await card(B, 'Annland').first().locator('[data-act="dm-open"]').click();
check('Write to them, on the link’s card, opens the conversation with the letter in it', await until(async () => /Greetings from the Meridian Reach/.test(await text(B, '.bubs')) && /Annland/.test(await text(B, '.thread-h')), 15000), await text(B, '.thread'));
await writes(B, 'And from the ice.'); check('and the answer comes back', await until(async () => /And from the ice/.test(await text(A, '.bubs')), 30000), await text(A, '.thread')); await dark(true); await A.screenshot({ path: path.join(OUT, 'letters-far-dark.png') }); await dark(false);
await A.evaluate(id => { sessionStorage.setItem('edictum.observe', 'frostmarch'); history.replaceState(null, '', '#visit/' + id); }, uidB); await A.reload(); await A.waitForSelector('.visit-acts [data-act="dm-open"]', { timeout: 45000 }); await A.click('.visit-acts [data-act="dm-open"]');
check('Send a message on its page in the other region goes home and opens the conversation', await until(async () => await A.evaluate(() => G.S.view === 'messages' && G.S.nation && G.S.nation.name === 'Annland') && /And from the ice/.test(await text(A, '.bubs')), 60000)); await until(() => ready2(A), 45000);

/* ── the end of it ── */
await page(B); await card(B, 'Annland').first().locator('[data-wg="askend"]').click(); await B.click('[data-wg="end"]'); check('either side ends it, and the other’s game hears of it and clears it away', await settled(A, async () => (await links()).length === 0), (await links()).length);
check('the Tourism goes with it, the stamp stays', await settled(A, () => A.evaluate(() => !G.S.nation.gwtr && !!G.S.nation.psp.frostmarch))); check('no link is counted any more', await until(() => gw(A, W => !((W.WG.st.n || {})['frostmarch|meridian'])), 10000));
await A.reload(); await ready(A); await ownSave(A); check('all of it is still so after a reload', await A.evaluate(() => !!G.S.nation.psp.frostmarch && !(G.S.nation.gwq || []).length));
await finish();
