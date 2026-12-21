// Neighbours (2026-11-29), on the emulators: a newcomer's welcome basket, filled by older nations of the region from
// the welcome line in the chat and from the Region page's Newcomers card (the parcel leaves the giver's stock and
// reaches the newcomer once, with a notice and a card to thank them); a newcomer's question to the region (marked,
// answered, the answer counted; one unanswered for 15 minutes goes up to the World chat, with a pointer for the
// ambassadors); and civic honours (the panel on the Achievements page, the civic table, the line on a nation's page and
// the wreath beside a name in the chat).
//   npm run test:neighbours
import { player, open, found, register, until, check, finish, text, restListAdmin, clearEmulators, sleep, nav, nationDoc, FS_HOST, PROJECT, OUT, chatTab } from './lib.mjs';
await clearEmulators();
const sysLi = `#rgc-list .rgc-l.rgc-sys:not(.gm-chat):not(.xm-chat)`;
const V = await player('veteran'), H = await player('helper'), N = await player('newcomer');
const uidV = await open(V); await found(V, 'Veterania');
const uidH = await open(H); await found(H, 'Helpford');
await register(V); await register(H);
/* both a week old, with stock to give */
for (const p of [V, H]) await p.evaluate(() => { const n = G.clone(G.S.nation); n.founded = Date.now() - 8 * 864e5; n.stock = { food: 300, timber: 300, iron: 300, oil: 300, goods: 300 }; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.PG.saveSoon(); G.render(); });
await until(async () => { const a = await nationDoc(uidV), b = await nationDoc(uidH); return a && b && a.rec.founded < Date.now() - 7 * 864e5 && b.rec.founded < Date.now() - 7 * 864e5; }, 20000);
const uidN = await open(N); await found(N, 'Neuland');
const reg = await N.evaluate(() => G.S.nation.reg);
check('the three nations share one region', (await V.evaluate(() => G.S.nation.reg)) === reg && (await H.evaluate(() => G.S.nation.reg)) === reg, reg);
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const lines = async (r = reg) => (await restListAdmin(`rchat/${r}/chat`)).map(d => ({ id: d.id, a: d.fields.a?.stringValue, x: d.fields.x?.stringValue, q: d.fields.q?.booleanValue === true, qn: Number(d.fields.qn?.integerValue || 0),
  qb: d.fields.qb?.mapValue?.fields?.a?.stringValue || '', up: Number(d.fields.up?.integerValue || 0), uw: d.fields.uw?.stringValue || '', tm: d.fields.tm?.booleanValue === true, qr: d.fields.qr?.mapValue?.fields?.id?.stringValue || '' }));
const sysText = (p, nm) => p.$$eval(sysLi, (l, nm) => (l.find(li => li.textContent.includes(nm + ' has been founded')) || {}).textContent || '', nm).catch(() => '');
const toasts = p => p.evaluate(() => [...document.querySelectorAll('.toast,#toast')].map(t => t.textContent).join(' | '));
const record = p => p.evaluate(() => { window.__toasts = []; new MutationObserver(() => { const t = document.getElementById('toast'); if (t && !t.hidden && !window.__toasts.includes(t.textContent)) window.__toasts.push(t.textContent); }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
const told = p => p.evaluate(() => (window.__toasts || []).join(' | '));
for (const p of [V, H, N]) await record(p);

/* ── 1. the welcome basket, from the chat ── */
await openChat(V);
const wlbBtn = `${sysLi} [data-rgc="wlb"][data-to="${uidN}"]`;
check('the newcomer’s welcome line offers an older nation Add to the welcome basket, beside Welcome', await until(async () => !!(await V.$(wlbBtn)) && !!(await V.$(`${sysLi} [data-rgc="welcome"][data-id="${uidN}"]`)), 30000), await text(V, '#rgc-list'));
await V.click(wlbBtn);
check('it opens a chooser in the line: four parcels and a note', await until(async () => (await V.$$('#rgc-list .wlb-k')).length === 4 && !!(await V.$('#rgc-list [data-wlbm]'))));
check('the button waits for a parcel to be chosen', await V.$eval('#rgc-list [data-wlb="go"]', b => b.disabled));
await V.click('#rgc-list .wlb-k[data-k="timber"]');
check('a parcel chosen is pressed', await until(() => V.$eval('#rgc-list .wlb-k[data-k="timber"]', b => b.getAttribute('aria-pressed') === 'true')));
await V.selectOption('#rgc-list [data-wlbm]', '1');
await V.locator(sysLi, { hasText: 'Neuland has been founded' }).screenshot({ path: OUT + '/neighbours-basket-chooser.png' });
const tBefore = await V.evaluate(() => G.S.nation.stock.timber);
await V.click('#rgc-list [data-wlb="go"]');
check('given: the parcel leaves the giver’s stock and goes in its record', await until(() => V.evaluate(([to, t0]) => { const n = G.S.nation, g = (n.wlg || []).find(g => g.to === to); return !!g && g.k === 'timber' && g.m === 1 && n.stock.timber <= t0 - 19.5; }, [uidN, tBefore])), JSON.stringify(await V.evaluate(() => G.S.nation.wlg)));
check('the giver is told', await until(async () => /Timber for the first houses is in Neuland’s welcome basket/.test(await told(V)), 45000), await told(V));
check('the chooser closes, and the button goes: one parcel a newcomer', await until(async () => !(await V.$('#rgc-list .wlb-k')) && !(await V.$(wlbBtn))));
check('the welcome line says what is in the basket', await until(async () => /In the welcome basket: timber from Veterania/.test(await sysText(V, 'Neuland'))), await sysText(V, 'Neuland'));
await V.locator(sysLi, { hasText: 'Neuland has been founded' }).screenshot({ path: OUT + '/neighbours-basket-line.png' });
check('the gift is saved with the record', await until(async () => ((await nationDoc(uidV))?.shared?.wlg || []).some(g => g.to === uidN && g.k === 'timber'), 20000));

/* ── 2. the newcomer takes it in ── */
check('the newcomer takes the parcel in, once, and is told', await until(() => N.evaluate(v => (G.S.nation.wlr || []).some(g => g.f === v && g.k === 'timber'), uidV), 120000), JSON.stringify(await N.evaluate(() => G.S.nation.wlr)));
check('with a notice naming the giver and the note', await until(async () => /Veterania put 20 timber in your welcome basket: “Ask us anything in the chat\.”/.test(await told(N)), 45000), await told(N)); // behind the founding's toasts
check('and noted in the log, for the bell', await N.evaluate(() => (G.S.nation.log || []).some(l => l.k === 'wlget')));
await nav(N, 'region');
check('the Region page shows the newcomer its basket, with a way to thank them', await until(async () => /Welcome basket/.test(await text(N, '.rgn-wlb')) && /Veterania/.test(await text(N, '.rgn-wlb')) && !!(await N.$('.rgn-wlb [data-act="wlb-thanks"]'))), await text(N, '.rgn-wlb'));
await N.locator('.rgn-wlb').screenshot({ path: OUT + '/neighbours-basket-card.png' });
await N.click('.rgn-wlb [data-act="wlb-thanks"]');
check('Thank them in the chat starts a line naming the givers', await until(async () => (await N.inputValue('#rgc-x').catch(() => '')) === 'Thank you for the welcome basket, @Veterania!'));
await N.fill('#rgc-x', '');

/* ── 3. the welcome basket, from the Region page ── */
await nav(H, 'region');
const rgnBtn = `.rgn-new [data-act="wlb-open"][data-id="${uidN}"]`;
check('the Newcomers card offers Add to the basket and counts the basket', await until(async () => !!(await H.$(rgnBtn)) && /basket 1 of 5/.test(await text(H, '.rgn-new')), 60000), await text(H, '.rgn-new'));
await H.click(rgnBtn);
check('the chooser opens under the newcomer', await until(async () => (await H.$$('.rgn-wlbp .wlb-k')).length === 4));
await H.click('.rgn-wlbp .wlb-k[data-k="oil"]');
await H.click('.rgn-wlbp [data-wlb="go"]');
check('given from the Region page', await until(() => H.evaluate(to => (G.S.nation.wlg || []).some(g => g.to === to && g.k === 'oil'), uidN)));
check('and the card says it is done', await until(async () => !(await H.$(rgnBtn)) && !(await H.$('.rgn-wlbp'))));
check('the newcomer takes the second parcel in too', await until(() => N.evaluate(h => (G.S.nation.wlr || []).some(g => g.f === h && g.k === 'oil'), uidH), 120000));

/* ── 4. a question to the region ── */
await openChat(N);
check('a newcomer sees Ask the region above the writing box', await until(async () => !!(await N.$('#rgc-nqa [data-rgc="qa"][aria-pressed="false"]'))));
await N.click('#rgc-nqa [data-rgc="qa"]');
check('pressed, the box asks for a question', await until(async () => (await N.getAttribute('#rgc-x', 'placeholder')) === 'Ask the region a question…' && !!(await N.$('#rgc-nqa [aria-pressed="true"]'))));
await N.fill('#rgc-x', 'How do I found a second city?'); await N.press('#rgc-x', 'Enter');
const q1 = await until(async () => (await lines()).find(l => l.a === uidN && l.x === 'How do I found a second city?' && l.q), 15000);
check('it goes out marked as a question', !!q1);
check('and the toggle lets go after one line', await until(async () => !!(await N.$('#rgc-nqa [aria-pressed="false"]'))));
await openChat(V);
const qLi = `#rgc-list .rgc-l.rgc-nq[data-id="${q1?.id}"]`;
check('the others see it stand out, with Answer on it', await until(async () => /A newcomer’s question/.test(await text(V, qLi)) && /Waiting for an answer/.test(await text(V, qLi)) && !!(await V.$(`${qLi} .rgc-nqb [data-rgc="reply"]`)), 20000), await text(V, '#rgc-list'));
check('a veteran sees no Ask the region', !(await V.$('#rgc-nqa')));
await V.locator(qLi).screenshot({ path: OUT + '/neighbours-question.png' });
await V.click(`${qLi} .rgc-nqb [data-rgc="reply"]`);
await V.fill('#rgc-x', 'Claim land next to your capital, then found a city there.'); await V.press('#rgc-x', 'Enter');
check('an answer counts on the question, the first to answer named', await until(async () => { const q = (await lines()).find(l => l.id === q1?.id); return q && q.qn === 1 && q.qb === uidV; }, 15000));
check('the asker sees it answered', await until(async () => /Answered by Veterania/.test(await text(N, `#rgc-list .rgc-l.rgc-nq[data-id="${q1?.id}"]`)), 20000));
check('the answer counts for the one who gave it', await until(() => V.evaluate(() => (G.S.nation.tly || {}).qans >= 1), 15000));

/* ── 5. a question no one answers goes up to the World chat ── */
/* a line every 1.5 seconds at most (functions/regionchat.js, RC_GAP) */
await sleep(1600);
await N.click('#rgc-nqa [data-rgc="qa"]');
await N.fill('#rgc-x', 'Is there a guide for war?'); await N.press('#rgc-x', 'Enter');
const q2 = await until(async () => (await lines()).find(l => l.a === uidN && l.x === 'Is there a guide for war?' && l.q), 15000);
check('a second question goes out', !!q2, JSON.stringify(await N.evaluate(() => window.EDICTUM_PROBE.NB().qaView())) + ' ' + await text(N, '#rgc-foot'));
await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/rchat/${reg}/chat/${q2?.id}?updateMask.fieldPaths=t`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { t: { integerValue: String(Date.now() - 16 * 60000) } } }) });
await until(() => N.evaluate(id => window.EDICTUM_PROBE.NB().qaView().list.some(m => m.id === id && Date.now() - m.t > 15 * 60000), q2?.id), 15000);
await N.evaluate(() => window.EDICTUM_PROBE.NB().qaTick());
const up = await until(async () => { const q = (await lines()).find(l => l.id === q2?.id); return q && q.up && q.uw ? q : null; }, 20000);
check('the asker’s game sends it up after 15 minutes without an answer', !!up, JSON.stringify(await N.evaluate(() => window.EDICTUM_PROBE.NB().qaView())));
const wl = up ? (await lines('world')).find(l => l.id === up.uw) : null;
check('a copy in the World chat, under the asker’s name, marked as a question from its region', !!wl && wl.a === uidN && wl.q && wl.qr === q2?.id, JSON.stringify(wl));
check('a pointer for the ambassadors', (await lines('amb')).some(l => l.a === uidN && l.tm && /has had no answer for 15 minutes/.test(l.x)));
check('the asker is told', await until(async () => /gone to the World chat as well/.test(await told(N)), 45000), await told(N));
check('its line in the region says so', await until(async () => /in the World chat too/.test(await text(N, `#rgc-list .rgc-l.rgc-nq[data-id="${q2?.id}"]`)), 15000));
await chatTab(V, 'world').catch(() => {});
check('in the World chat it stands out as a newcomer’s question from the region', await until(async () => /A newcomer’s question, from/.test(await text(V, `#rgc-list .rgc-l.rgc-nq[data-id="${up?.uw}"]`)), 20000), await text(V, '#rgc-list'));
await V.click('#rgc-tab-region').catch(() => {});

/* ── 6. civic honours ── */
await V.evaluate(() => document.querySelector('[data-rgc="close"]')?.click());
await nav(V, 'achievements');
check('the Achievements page has a Civic honours panel, with where the points come from', await until(async () => /Civic honours/.test(await text(V, '#ach-civic')) && /Welcome baskets filled/.test(await text(V, '#ach-civic')) && /Newcomers’ questions answered/.test(await text(V, '#ach-civic'))), await text(V, '#ach-civic'));
const pts = await V.evaluate(() => window.EDICTUM_PROBE.NB().chPoints(G.S.nation));
check('a basket and an answer: 9 civic points, a Resident still', pts === 9 && /Resident/.test(await text(V, '#ach-civic')), String(pts));
check('the civic table lists the region’s nations the others count on', /Civic table/.test(await text(V, '.ch-tsec')) && /Veterania/.test(await text(V, '.ch-tsec')), await text(V, '.ch-tsec'));
/* forty points make a Good Neighbour: a title, a notice, and the wreath beside its name in the chat */
await V.evaluate(() => { const n = G.clone(G.S.nation); n.tly = { ...(n.tly || {}), gft: 31 }; G.commit(n); G.render(); });
check('a new rank is told', await until(async () => /Civic honours: you are now a Good Neighbour/.test(await told(V)), 45000), await told(V));
check('and kept in the record for others to read', await until(async () => ((await nationDoc(uidV))?.shared?.chp || 0) >= 40, 20000));
check('it earns the title the Good Neighbour', await until(() => V.evaluate(() => window.EDICTUM_PROBE.NB().unlocksOf(G.S.nation).has('t-goodneighbour'))));
await V.locator('#ach-civic').screenshot({ path: OUT + '/neighbours-civic-panel.png' });
await openChat(V); await V.fill('#rgc-x', 'Happy to help anyone new.'); await V.press('#rgc-x', 'Enter');
await openChat(H);
/* a tab left alone for ten minutes lets go of the region's live records until the player is back (quiet tabs): the
   helper moves the mouse, as a player reading the chat would */
await H.bringToFront();
check('others see the wreath beside its name in the chat', await until(async () => { await H.mouse.move(200 + Math.random() * 300, 300 + Math.random() * 200); /* beside its name: on the line that heads its lines (one straight after another goes without the name) */
  return H.$$eval('#rgc-list .rgc-l', l => l.filter(x => x.querySelector('.rgc-lh .rgc-nm')?.textContent === 'Veterania').some(x => !!x.querySelector('.rgc-lh .ch-mk'))); }, 120000, 3000), JSON.stringify(await H.evaluate(v => window.EDICTUM_PROBE.NB().chOf(v), uidV)) + ' ' + (await H.$$eval('#rgc-list .rgc-l', l => l.filter(x => x.textContent.includes('Happy to help anyone new.')).map(x => x.outerHTML.slice(0, 900)).join(' || ')).catch(e => String(e))));
await nav(N, 'region');
await N.evaluate(v => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = v; document.body.appendChild(b); b.click(); b.remove(); }, uidV);
check('its page shows its civic honours', await until(async () => /Civic honours: Good Neighbour/.test(await text(N, '.ch-sum')), 20000), await text(N, '.ch-sum'));

await finish();
