// Supply Caches between players: on another player's nation page, Send Supply Cache packs up to 300 materials in any
// mix with a message; the materials leave the sender's stockpile, the server files the cache, and the other nation opens
// it on the Diplomacy page's Gifts tab: a crate whose contents go into its stockpile once, with the message. Only a Registered
// Nation (a linked sign-in) sends, and any nation, guests too, receives; three a day; a nation sends from a day after its founding; a cache the server
// refuses comes back. An opening whose answer is lost on the way back pays when it is opened again, or later with Collect.
import { BASE, player, open, found, until, check, finish, text, nav, restListAdmin, clearEmulators, sleep, register, OUT, dpTab } from './lib.mjs';
import path from 'node:path';
await clearEmulators();
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const stock = p => p.evaluate(() => { const n = G.S.nation, st = G.WH.stockNow(n, Date.now()); return Object.fromEntries(['food', 'timber', 'iron', 'oil', 'goods'].map(r => [r, Math.floor((st[r] || 0) + 1e-6)])); });
const visit = (p, id) => p.evaluate(id => { G.S.visit = id; G.S.view = 'visit'; G.render(); }, id);
const sees = (p, id) => until(() => p.evaluate(id => G.allNations().some(x => x.id === id), id), 30000);
const docs = async () => (await restListAdmin('supply')).map(d => ({ id: d.id, f: d.fields.f?.stringValue, to: d.fields.to?.stringValue, m: d.fields.m?.stringValue, q: Number(d.fields.q?.integerValue || 0), o: Number(d.fields.o?.integerValue || d.fields.o?.doubleValue || 0) }));
/* every notice shown, in order (they queue: a reward's can come first), as the notices suite records them */
const watch = p => p.ctx.addInitScript(() => { window.__toasts = []; addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = document.getElementById('toast'); if (t && !t.hidden) window.__toasts.push(t.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true })); });
/* a notice can wait behind several others (linking an account brings a handful of reward notices, each shown for seconds),
   so up to 90 seconds; it returns as soon as the notice shows */
const toastHas = (p, re) => until(() => p.evaluate(src => (window.__toasts || []).some(t => new RegExp(src).test(t)), re.source), 90000);
const why = (p, id) => p.evaluate(id => G.SC().scWhyNot(id, Date.now()), id);
/* the notice queue keeps the newest five, so a burst of reward notices (linking an account brings several) can push out
   one shown just before it: close each until none has shown for two seconds before a click whose notice is checked */
const quiet = async p => { for (let calm = 0, end = Date.now() + 90000; calm < 2 && Date.now() < end; await sleep(1000)) calm = await p.evaluate(() => { const t = document.getElementById('toast'), up = !!t && !t.hidden; if (up) t.querySelector('.toast-x')?.click(); return !up; }) ? calm + 1 : 0; };

const A = await player('sender'), B = await player('recipient');
await watch(A); await watch(B);
const uidA = await open(A); await found(A, 'Cachemark');
const uidB = await open(B); await found(B, 'Receivia');
check('the sender sees the recipient in its region', await sees(A, uidB));

// the nation page
await visit(A, uidB);
await A.waitForSelector('[data-act="sc-send-open"]');
check('a player’s nation page has a Send Supply Cache button', /^Send Supply Cache/.test(await text(A, `[data-act="sc-send-open"][data-id="${uidB}"]`)));
await visit(B, uidB).catch(() => {});
check('not on one’s own page, nor on a computer nation’s', await B.evaluate(() => !document.querySelector('[data-act="sc-send-open"]'))
  && await A.evaluate(() => { const npc = G.allNations().find(x => x.npc); G.S.visit = npc.id; G.render(); return !document.querySelector('[data-act="sc-send-open"]'); }));
// a Guest Nation sends them too, but not on its first day, and the button says why
await visit(A, uidB); await quiet(A);
check('a young Guest Nation is told only that it must be a day old', await until(async () => /a day after its founding/.test(await why(A, uidB)), 20000), await why(A, uidB));
await A.click('[data-act="sc-send-open"]');
check('and the dialog stays shut', await toastHas(A, /a day after its founding/) && await A.evaluate(() => !document.getElementById('sc-dlg')));
// two days old to the server (its founding, as accountIdentity keeps it), and still a guest
await register(A, { old: true, guest: true });
check('two days old, the guest may send one', await until(async () => await why(A, uidB) === '', 20000) && await A.evaluate(() => G.S.civic.account.kind === 'guest'), await why(A, uidB));
await visit(A, uidB);
check('and the button has no lock', (await text(A, `[data-act="sc-send-open"][data-id="${uidB}"]`)) === 'Send Supply Cache');
await A.click('[data-act="sc-send-open"]');
await A.waitForSelector('#sc-dlg [role="dialog"]');
check('the dialog names the nation and the limits', /Send a Supply Cache to Receivia/.test(await text(A, '#scd-h')) && /Up to 300 materials in any mix/.test(await text(A, '#sc-dlg')) && /3 of 3 caches left today/.test(await text(A, '#sc-dlg')));
check('one field for each of the five resources, and the send button waits', (await A.$$('#sc-dlg .sc-in')).length === 5 && await A.$eval('#sc-send', b => b.disabled));
await A.fill('#sc-q-goods', '301');
check('over 300 the dialog says so and will not send', await until(async () => /over the limit of 300/.test(await text(A, '#sc-why'))) && await A.$eval('#sc-send', b => b.disabled));
await A.fill('#sc-q-goods', '');
const a0 = await stock(A), give = { goods: Math.min(40, a0.goods), iron: Math.min(15, a0.iron), food: Math.min(25, a0.food) };
for (const [k, v] of Object.entries(give)) await A.fill('#sc-q-' + k, String(v));
await A.fill('#sc-m', 'Welcome to the region, neighbour!');
const total = give.goods + give.iron + give.food;
check('the total adds up as it is typed', (await text(A, '#sc-tot')) === String(total) && (await text(A, '#sc-mc')).startsWith('33 /'));
await A.screenshot({ path: path.join(OUT, 'supply-dialog.png') });
/* the materials leave in the click itself (the commit comes before any wait): read the stockpile on either side of it, as a
   reward from elsewhere (a tutorial task, the desk) can land a few seconds later */
/* a save can also complete an achievement rank that was due, which pays 15 iron and 15 goods a rank (RANK_GIFT): read the
   rank on either side as well */
const rank = p => p.evaluate(() => { const n = G.S.nation; return G.RK.achRankOf(n, G.RK.achPoints(n)).i; });
/* a sender the computer nations have put in the Delegate's chair is paid its stipend in goods on its first save of the
   day (game/edictum.html, the Delegate's perks), which can be this one: read whether today's was paid on either side */
const stipend = p => p.evaluate(() => { const D = window.EDICTUM_PROBE.DLG(), n = G.S.nation; return { paid: (n.dlp || []).includes(D.dlDay(Date.now())), pay: D.dlPayNow() }; });
const aPre = await stock(A), r0 = await rank(A), s0 = await stipend(A);
await A.click('#sc-send');
const a1 = await stock(A), up = (await rank(A)) - r0, s1 = await stipend(A), stipendPaid = !s0.paid && s1.paid ? s0.pay : 0, gift = { iron: 15 * up, goods: 15 * up + stipendPaid };
{ const shut = await until(() => A.evaluate(() => !document.getElementById('sc-dlg')), 30000), said = shut && await toastHas(A, /on its way to Receivia|is packed/);
  check('sending closes the dialog and says it is on its way', shut && said, shut && said ? '' : JSON.stringify(await A.evaluate(() => ({ dialog: document.getElementById('sc-dlg') ? 'open' : 'closed', button: document.getElementById('sc-send')?.textContent, shown: window.__toasts || [] })))); }
check('the server files it, with the message', await until(async () => (await docs()).some(d => d.f === uidA && d.to === uidB && d.q === total && d.m === 'Welcome to the region, neighbour!'), 30000), JSON.stringify(await docs()));
check('the sender’s record marks it filed, without the message', await until(() => A.evaluate(() => (G.S.nation.scx || []).length === 1 && G.S.nation.scx[0].k === 1 && !JSON.stringify(G.S.nation.scx).includes('neighbour')), 20000));
check('the materials left the sender’s stockpile', Object.entries(give).every(([k, v]) => { const d = aPre[k] - a1[k] + (gift[k] || 0); return d >= v - 1 && d <= v + 1; }), JSON.stringify([aPre, a1, give, { ranksUp: up, stipend: stipendPaid }]));
check('Special Delivery is earned', await until(() => A.evaluate(() => !!(G.S.nation.ach && G.S.nation.ach['dip-sc1'])), 20000));

// the recipient
check('the cache reaches the recipient', await until(() => B.evaluate(() => G.SC().scWaiting(Date.now()).length === 1), 30000));
check('a notice says who sent it', await toastHas(B, /Cachemark sent you a Supply Cache of \d+ materials/));
check('the bell tells of it', await B.evaluate(() => G.NEWS.bell().ev.some(x => x.k === 'supply' && /Cachemark sent you a Supply Cache/.test(x.txt))));
await nav(B, 'diplomacy'); await dpTab(B, 'gifts');
await B.waitForSelector('#sc-sec');
check('the Gifts tab counts it and lists it first', /1 to open/.test(await text(B, '#dp-tab-gifts') + ' ' + await text(B, '#sc-h2')) && /Waiting to be opened/.test(await text(B, '#sc-sec')) && /and a message/.test(await text(B, '#sc-sec')));
check('the message stays sealed until it is opened', !/neighbour/.test(await text(B, '#sc-sec')));
check('a Guest Nation is told how to send one, and that it opens a day after its founding', /Send a Supply Cache from any player’s nation page: up to 300 materials in any mix, with a message, 3 a day\. Your nation can send them a day after its founding/.test((await text(B, '#sc-sec')).replace(/\s+/g, ' ')) && !(await B.$('#sc-sec [data-act="acct-open"]')), await text(B, '#sc-sec'));
const b0 = await stock(B);
await B.click('[data-act="sc-crate"]');
await B.waitForSelector('#sc-crate #scc-box');
check('a crate to open', /From Cachemark/.test(await text(B, '#scc-h')));
await B.click('#scc-box');
check('it opens', await until(() => B.evaluate(() => document.getElementById('sc-crate')?.classList.contains('open')), 20000));
check('with the contents and the message', /\+40|\+\d+/.test(await text(B, '#scc-items')) && /Welcome to the region, neighbour!/.test(await text(B, '#scc-note')) && /Cachemark/.test(await text(B, '#scc-note')));
await sleep(700);
await B.screenshot({ path: path.join(OUT, 'supply-crate.png') });
const b1 = await stock(B);
check('the contents go into the recipient’s stockpile', Object.entries(give).every(([k, v]) => b1[k] - b0[k] >= v - 1), JSON.stringify([b0, b1, give]));
check('the server marks it opened', await until(async () => (await docs()).some(d => d.to === uidB && d.o > 0), 15000));
check('Care Package is earned', await until(() => B.evaluate(() => !!(G.S.nation.ach && G.S.nation.ach['dip-scin1'])), 20000));
await B.click('#scc-ok');
check('it moves to Opened, with the message', await until(async () => /Opened/.test(await text(B, '#sc-sec')) && /neighbour/.test(await text(B, '#sc-sec')) && !/Waiting to be opened/.test(await text(B, '#sc-sec'))));

// opened twice pays once, also after a reload
const id = (await docs())[0].id;
await B.reload(); await B.waitForSelector('.layout'); await until(() => B.evaluate(() => !!(window.G && G.S.nation && G.SC().SC.inReady)), 20000);
const b2 = await stock(B);
const again = await B.evaluate(id => window.claude.use('civic').then(c => c.request({ op: 'scOpen', id })), id);
await B.evaluate(id => { G.SC().SC.crate = id; }, id);
check('a second opening is not the first, and pays nothing', again.first === false && await B.evaluate(() => G.SC().scWaiting(Date.now()).length === 0) && (await stock(B)).goods - b2.goods <= 1);

// the sender sees it opened
await nav(A, 'diplomacy'); await dpTab(A, 'gifts');
check('the sender’s Gifts tab shows it opened', await until(async () => /Sent/.test(await text(A, '#sc-sec')) && /opened/.test(await text(A, '#sc-sec')), 20000), await text(A, '#sc-sec'));

// three a day
const sendOne = async (r) => { await visit(A, uidB); await A.click('[data-act="sc-send-open"]'); await A.waitForSelector('#sc-dlg'); await A.fill('#sc-q-food', String(r)); await A.click('#sc-send'); await until(() => A.evaluate(() => !document.getElementById('sc-dlg')), 30000); };
await sendOne(1); await sendOne(2);
check('three caches filed today', await until(async () => (await docs()).filter(d => d.f === uidA).length === 3, 30000));
await visit(A, uidB); await quiet(A); await A.click('[data-act="sc-send-open"]');
check('a fourth is refused until the day ends', /You have sent 3 Supply Caches today/.test(await why(A, uidB)) && await toastHas(A, /You have sent 3 Supply Caches today/) && await A.evaluate(() => !document.getElementById('sc-dlg')));
check('Full Manifest is earned', await until(() => A.evaluate(() => !!(G.S.nation.ach && G.S.nation.ach['dip-scday'])), 20000));

// the answer to an opening lost on the way back (Zatra, 23 Nov 2026): the server marks the cache opened, but the page hears
// nothing. Opened again it pays, and one left shut waits under Not received yet with Collect.
check('the two caches reach the recipient', await until(() => B.evaluate(() => G.SC().scWaiting(Date.now()).length === 2), 30000));
const lose = () => B.evaluate(() => { window.__scDrop = 1; if (window.__scFetch) return; const f = window.__scFetch = window.fetch;
  window.fetch = async (u, o) => { const r = await f(u, o); if (window.__scDrop > 0 && /\/civic$/.test(String(u)) && /"op":"scOpen"/.test(String(o && o.body))) { window.__scDrop--; throw new TypeError('Failed to fetch'); } return r; }; });
const paid = id => B.evaluate(id => G.SC().scPaid(G.S.nation).includes(id), id);
const opened = () => B.evaluate(() => (G.S.nation.tly || {}).sco || 0);
const [lost1, lost2] = await B.evaluate(() => G.SC().scWaiting(Date.now()).map(c => c.id));
await nav(B, 'diplomacy'); await dpTab(B, 'gifts'); await B.waitForSelector('#sc-sec');
const t0 = await opened();
await lose();
await B.click(`[data-act="sc-crate"][data-id="${lost1}"]`); await B.waitForSelector('#sc-crate #scc-box');
await B.click('#scc-box');
check('an answer lost: the crate says the server could not be reached, and stays shut', await until(async () => /could not be reached/.test(await text(B, '#scc-err')), 20000) && await B.evaluate(() => !document.getElementById('sc-crate').classList.contains('open')));
check('the server marked it opened all the same, and nothing was paid', await until(async () => (await docs()).some(d => d.id === lost1 && d.o > 0), 15000) && !(await paid(lost1)));
await B.click('#scc-box');
check('opened again, it opens', await until(() => B.evaluate(() => document.getElementById('sc-crate')?.classList.contains('open')), 20000));
check('and pays: a "+" for what went in, the cache listed as paid, counted once', /\+\d/.test(await text(B, '#scc-items')) && !/opened before/.test(await text(B, '#scc-note')) && await paid(lost1) && (await opened()) === t0 + 1, await text(B, '#sc-crate'));
await B.click('#scc-ok');
await lose();
await B.click(`[data-act="sc-crate"][data-id="${lost2}"]`); await B.waitForSelector('#sc-crate #scc-box');
await B.click('#scc-box');
check('a second lost answer', await until(async () => /could not be reached/.test(await text(B, '#scc-err')), 20000) && !(await paid(lost2)));
await B.click('#scc-later');
check('waits under Not received yet, with Collect', await until(async () => /Not received yet/.test(await text(B, '#sc-sec')) && /^Collect$/.test(await text(B, `#sc-sec [data-act="sc-crate"][data-id="${lost2}"]`).catch(() => '')), 20000), await text(B, '#sc-sec'));
check('a minute on, a notice says it did not arrive', await toastHas(B, /did not reach your stores when it was opened\. Collect them on the Gifts tab/));
check('and the bell and the tab count it', await B.evaluate(() => G.NEWS.bell().ev.some(x => x.k === 'supply' && /did not reach your stores/.test(x.txt))) && await until(async () => /\d/.test(await text(B, '#dp-tab-gifts')), 15000));
await B.click(`#sc-sec [data-act="sc-crate"][data-id="${lost2}"]`); await B.waitForSelector('#sc-crate #scc-box');
check('the crate says it did not reach the stores', /did not reach your stores/.test(await text(B, '#sc-crate')) && (await B.getAttribute('#scc-box', 'aria-label')) === 'Collect the cache');
await B.click('#scc-box');
check('Collect opens it and pays', await until(() => B.evaluate(() => document.getElementById('sc-crate')?.classList.contains('open')), 20000) && /\+\d/.test(await text(B, '#scc-items')) && await paid(lost2) && (await opened()) === t0 + 2);
await B.click('#scc-ok');
check('it moves to Opened', await until(async () => !/Not received yet/.test(await text(B, '#sc-sec')) && /Opened/.test(await text(B, '#sc-sec')), 20000));
check('once the save that lists it lands, the server no longer pays it', await until(async () => (await B.evaluate(id => window.claude.use('civic').then(c => c.request({ op: 'scOpen', id })), lost2)).pay === false, 30000));

// a cache the server refuses comes back (one packed for a nation not in the region)
const before = await stock(A);
await A.evaluate(() => { const n = G.clone(G.S.nation); n._sc = { id: 'zzzz0001', to: 'no-such-nation', r: { food: 5 } }; G.commit(n); });
const r = await A.evaluate(() => G.SC().scFile('zzzz0001', true));
check('the server refuses it, and its materials come back', r.startsWith('back:') && await A.evaluate(() => !(G.S.nation.scx || []).some(e => e.id === 'zzzz0001')) && (await stock(A)).food >= before.food - 1, r);

// a nation founded today waits a day
const C = await player('young');
await watch(C);
await open(C); await found(C, 'Youngland'); await register(C);
await until(() => C.evaluate(() => G.SC().linked()), 20000);
check('the young nation sees the recipient', await sees(C, uidB));
await visit(C, uidB); await quiet(C); await C.click('[data-act="sc-send-open"]');
check('a Registered Nation founded today may not send yet', /a day after its founding/.test(await why(C, uidB)) && await C.evaluate(() => !document.getElementById('sc-dlg')));
check('and is told to wait a day', await toastHas(C, /a day after its founding/) && await C.evaluate(() => !document.getElementById('sc-dlg')));

await finish();
