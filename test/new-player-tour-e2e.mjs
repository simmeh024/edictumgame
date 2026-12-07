// The first steps (game/edictum.html, "the first steps"; 6 December 2026, retention), through a real founding: the
// founding edict's guide, a capital settled on a hex the player chose on that edict's own map, the first pick with a
// goal, what each motion mainly moves and short speeches, the result page's marked changes, countdown and offers, the
// recovery code once the first edict is decided (src/shim.js recoveryWait), the tour and its achievement, the page left
// from (for the admins' funnel), and the server's notification of a new edict (functions/edict-push.js, which homeLive
// runs every five minutes; run here directly against the emulators). Run with the emulators: npm run test:new-player
import { createRequire } from 'node:module';
import { OUT, PROJECT, check, finish, until, player, open, found, nav, text, localNation, nationDoc, clearEmulators, restListAdmin } from './lib.mjs';
import { edictPushTick } from '../functions/edict-push.js';
import { edictArrivals } from '../functions/edict-arrivals.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
if (!PROJECT.startsWith('demo-')) throw Error('The new player tests require demo emulators');
initializeApp({ projectId: PROJECT });
const db = getFirestore(), MIN = 60000;
await clearEmulators();

const A = await player('new player', { guide: true, recovery: true, recoveryWait: true });
/* headless Chromium reports notifications as denied even when granted: this player's browser asks as a real one would */
await A.ctx.addInitScript(() => { try { Object.defineProperty(Notification, 'permission', { get: () => 'default' }); } catch (e) {} });
const uid = await open(A);
await A.addLocatorHandler(A.locator('#toast .reward-links a').first(), () => A.evaluate(() => document.querySelector('#toast')?.style.setProperty('visibility', 'hidden')));
await found(A, 'Wayfarers', { newPlayer: true });
const card = () => text(A, '#ntr-card:not([hidden])');
const NTR = () => A.evaluate(() => { const T = window.EDICTUM_PROBE.NTR(); return { g: T.ntrGet(G.S.nation), starters: T.NTR_STARTERS }; });

/* ── 1. the founding edict, guided ── */
check('founding opens the first edict with its guide', await until(async () => await A.evaluate(() => G.S.view === 'issues' && G.S.openIssue === 'fd-settle') && /Your first edict · 1 of 3/.test(await card())), await card());
check('the recovery code waits until an edict is decided', await A.locator('#ed-recovery-code').count() === 0);
check('the two edicts waiting on the desk are starters', await A.evaluate(st => { const L = G.S.nation.inbox.filter(x => x.id !== 'fd-settle'); return L.length === 2 && L.every(x => st.includes(x.id)); }, (await NTR()).starters), await A.evaluate(() => G.S.nation.inbox.map(x => x.id).join()));
check('the motions say what they mainly move', await A.locator('.edict .opt .ntr-chips').count() >= 2 && /Mainly/.test(await text(A, '.edict .opt .ntr-chips')));
await A.click('#ntr-next');
check('the second step points at the map', /Choose on the map/.test(await card()) && await A.locator('.fd-map[data-ntr-spot]').count() === 1, await card());
await A.click('#ntr-next');
check('the third at the motions', /Or hear the advisors out/.test(await card()) && /Got it/.test(await text(A, '#ntr-next')), await card());
await A.click('#ntr-next');
check('and Got it puts the guide away', await until(async () => await A.locator('#ntr-card:not([hidden])').count() === 0));

/* ── 2. the capital on a hex of the player's own choosing, from the edict's map ── */
const pick = await A.evaluate(async () => {
  const cv = document.querySelector('.fd-map canvas[data-map="found"]'); cv.scrollIntoView({ block: 'center' });
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const v = G.MD.viewOf('found', cv), s = G.MD.mapScale(cv, v), T = G.territory(), pins = G.S.fdSites.cells, W = cv.clientWidth, H = cv.clientHeight;
  const at = c => ({ x: W / 2 + (G.MAP.cx[c] - v.cx) * s, y: H / 2 + (G.MAP.cy[c] - v.cy) * s });
  let best = null;
  for (let c = 0; c < G.MAP.N; c++) {
    if (pins.includes(c) || G.MD.pickProblem(c, T)) continue;
    const p = at(c);
    if (p.x < 40 || p.y < 40 || p.x > W - 40 || p.y > H - 40 || pins.some(q => { const r = at(q); return Math.hypot(r.x - p.x, r.y - p.y) < 48; })) continue;
    const d = Math.hypot(p.x - W / 2, p.y - H / 2);
    if (!best || d < best.d) best = { c, d, ...p };
  }
  return best;
});
check('the founding map has a free hex away from the pins', !!pick, JSON.stringify(pick));
await A.locator('.fd-map canvas[data-map="found"]').click({ position: { x: pick.x, y: pick.y } });
check('tapping it makes it the player’s own choice, with Settle here', await until(async () => await A.evaluate(c => G.S.fdOwn === c, pick.c) && /Your own choice/.test(await text(A, '#fd-own'))), await text(A, '#fd-own') + ' fdOwn=' + await A.evaluate(() => G.S.fdOwn));
await A.screenshot({ path: OUT + '/new-player-own-site.png' });
await A.click('#fd-own [data-act="fd-own-go"]');
check('Settle here founds the capital on that hex and decides the edict', await until(() => A.evaluate(c => { const T = G.territory(), i = T.byId[G.myId()]; return i !== undefined && T.list[i].cap === c && !G.S.nation.inbox.some(x => x.id === 'fd-settle'); }, pick.c)));

/* ── 3. the first pick: a goal, and the edicts as cards ── */
check('the result offers the first real decision as cards, with goals', await until(async () => await A.locator('.ntr-pick .ntr-ecard').count() === 2 && await A.locator('.ntr-pick [data-act="ntr-goal"]').count() === 4));
check('and still no recovery code', await A.locator('#ed-recovery-code').count() === 0);
await A.click('[data-act="ntr-goal"][data-g="rich"]');
check('a goal is chosen and kept', await until(async () => (await NTR()).g.g === 'rich' && await A.locator('[data-act="ntr-goal"][data-g="rich"][aria-pressed="true"]').count() === 1));
await A.screenshot({ path: OUT + '/new-player-pick.png', fullPage: true });
const first = await A.getAttribute('.ntr-pick .ntr-ecard', 'data-id');
await A.click('.ntr-pick .ntr-ecard');
check('a card opens its edict, with the guide on how an edict works', await until(async () => await A.evaluate(id => G.S.openIssue === id && !G.S.result, first) && /How an edict works · 1 of 3/.test(await card())), await card());
check('the motion that suits the goal is marked, when one raises wealth or the economy', await A.evaluate(() => {
  const T = window.EDICTUM_PROBE.NTR(), is = T.ISSUE_BY_ID[G.S.openIssue], fit = T.ntrFit(is, T.NTR_GOALS[0]), li = [...document.querySelectorAll('.edict .opts > li, .edict li.opt')];
  return document.querySelectorAll('.edict li.ntr-fits').length === (fit >= 0 ? 1 : 0) && (fit < 0 || !!li[fit]?.classList.contains('ntr-fits'));
}));
const more = A.locator('.edict [data-act="ntr-more"]');
if (await more.count()) {
  await more.first().click();
  check('a long speech shows its first sentence, and Read more the rest', await A.locator('.edict .ntr-rest:not([hidden])').count() === 1);
} else check('the speeches are short enough to show whole', await A.locator('.edict .ntr-rest').count() === 0);
await A.keyboard.press('Escape');
check('Escape puts the guide away, and leaves the edict open', await until(async () => await A.locator('#ntr-card:not([hidden])').count() === 0) && await A.evaluate(id => G.S.openIssue === id && !G.S.result, first));

/* ── 4. the first decision: the result page teaches, and the recovery code comes ── */
/* not over one of the game's own dialogs (a ceremony, a letter: anything aria-modal) that is on screen at that moment */
await A.evaluate(() => { const d = document.createElement('div'); d.id = 'fake-cer'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;pointer-events:none'; document.body.appendChild(d); });
const rev0 = (await localNation(A))?._rev | 0;
await A.click('.edict [data-act="answer"][data-o="0"]');
await A.waitForSelector('.result');
check('the decision is saved', await until(async () => { const n = await localNation(A); return n && n._rev > rev0 && !n._dirty; }, 20000));
await new Promise(r => setTimeout(r, 6000));
check('while another dialog is on screen the recovery code waits', await A.locator('#ed-recovery-code').count() === 0);
await A.evaluate(() => document.getElementById('fake-cer')?.remove());
check('the recovery code comes once the first edict is decided', !!await A.waitForSelector('#ed-recovery-code', { timeout: 25000 }).catch(() => null));
await A.click('[data-ed="recovery-saved"]');
check('the biggest changes are marked, each with See it', await until(async () => { const k = await A.locator('.result .ntr-top').count(); return k >= 1 && k <= 3 && await A.locator('.result [data-act="ntr-see"]').count() === k; }));
check('the countdown to the next edict', /The next edict arrives in/.test(await text(A, '.ntr-wait')), await text(A, '.ntr-wait'));
check('the tour is offered', await A.locator('.ntr-offer [data-act="ntr-tour"][data-v="1"]').count() === 1);
{ const can = await A.evaluate(() => ({ sw: 'serviceWorker' in navigator, pm: 'PushManager' in window, nt: 'Notification' in window, perm: 'Notification' in window ? Notification.permission : '' }));
  check('and the edict notifications, on a device that can have them', await A.locator('.ntr-push [data-act="ntr-push"]').count() === 1, JSON.stringify(can)); }
await A.screenshot({ path: OUT + '/new-player-result.png', fullPage: true });
await A.click('.ntr-push [data-act="ntr-push-no"]');
check('No thanks puts the offer away for good', await until(async () => await A.locator('.ntr-push').count() === 0 && (await NTR()).g.po === 1));
const seeK = await A.getAttribute('.result [data-act="ntr-see"]', 'data-k');
await A.click('.result [data-act="ntr-see"]');
check('See it opens the census at that figure, lit', await until(() => A.evaluate(k => G.S.view === 'census' && !!document.querySelector('#cen-' + k + '[data-ntr-spot]'), seeK)), seeK);
/* the page drawn again (a save come back from the server, say) builds the figure anew: the mark is put back on it */
check('and it stays lit when the page is drawn again', await A.evaluate(k => { G.render(); G.render(); return !!document.querySelector('#cen-' + k + '[data-ntr-spot]'); }, seeK), seeK);

/* the server: new edicts told to this device for three days (accounts op letters, step edicts) */
await A.evaluate(async () => { const api = await window.claude.use('letters'); await api.push('edicts', { on: true }); });
const subs = await db.doc('pushSubs/' + uid).get(), DAY = 24 * 60 * MIN;
check('asking for edict notifications keeps them for three days', subs.exists && subs.get('ed') > Date.now() + 2.9 * DAY && subs.get('ed') < Date.now() + 3.1 * DAY, JSON.stringify(subs.data()));

/* ── 5. the tour ── */
await nav(A, 'issues');
await A.evaluate(() => window.EDICTUM_PROBE.NTR().ntrStart('tour', G.S.nation));
check('the tour starts at the desk', await until(async () => /A tour of Wayfarers · 1 of 5/.test(await card()) && /Your desk/.test(await card())), await card());
await A.click('#ntr-next');
check('then the census', await until(async () => /2 of 5/.test(await card()) && await A.evaluate(() => G.S.view === 'census')), await card());
await A.click('#ntr-next');
check('then the land, with claiming a hex to do', await until(async () => /3 of 5/.test(await card()) && /Claim one hex/.test(await card()) && await A.evaluate(() => G.S.view === 'map')), await card());
await A.click('#ntr-next');
check('then the first building', await until(async () => /4 of 5/.test(await card()) && await A.evaluate(() => G.S.view === 'cities')), await card());
await A.click('#ntr-next');
check('then the neighbours in the region chat', await until(async () => /5 of 5/.test(await card()) && /Finish the tour/.test(await text(A, '#ntr-next'))), await card());
await A.click('#ntr-next');
check('finishing it puts the card away', await until(async () => (await NTR()).g.td === 2 && await A.locator('#ntr-card:not([hidden])').count() === 0));
await A.evaluate(() => G.commit(G.clone(G.S.nation)));
check('its tally is written with the next save', await until(() => A.evaluate(() => (G.S.nation.tly || {}).ntour >= 1), 15000));
await A.evaluate(() => G.commit(G.clone(G.S.nation)));
check('and earns Shown Around, with the title “the Initiate”', await until(() => A.evaluate(() => !!(G.S.nation.ach || {}).ntour), 15000), await A.evaluate(() => JSON.stringify({ t: (G.S.nation.tly || {}).ntour, a: (G.S.nation.ach || {}).ntour })));

/* ── 6. the page left from, for the admins' funnel ── */
await nav(A, 'map');
await A.evaluate(() => window.dispatchEvent(new Event('pagehide')));
check('the page a new player leaves from is saved with the private half', await until(async () => (await nationDoc(uid))?.rec?.lpv === 'map', 20000), JSON.stringify((await nationDoc(uid))?.rec?.lpv));
check('everything is saved before the player goes', await until(async () => { const n = await localNation(A); return n && !n._dirty; }, 15000));
await A.ctx.close();
/* when the next edicts come, from the record as the player left it (test/edict-first.test.mjs checks these times
   against the game's own syncInbox) */
const rec = (await nationDoc(uid)).rec, due = edictArrivals(rec, 0, rec.issueClock + 2 * 24 * 60 * MIN);
check('the saved record has room for three more edicts', due.length >= 3, JSON.stringify({ due, clock: rec.issueClock, seq: rec.issueSeq, desk: rec.inbox?.length }));
const [t1, t2, t3] = due;

/* ── 7. the notification of a new edict, from the saved record ── */
await db.doc('presence/' + uid).set({ t: Date.now() - 60 * MIN }, { merge: true });
const outbox = async () => (await restListAdmin('pushOutbox')).filter(d => d.fields?.to?.stringValue === uid);
await db.doc('pushSubs/' + uid).set({ s: [{ e: 'https://push.example.test/sub/first', k: { p256dh: 'BAAA', auth: 'aaaa' }, at: Date.now() }] }, { merge: true });
let r = await edictPushTick(db, t1 - MIN);
check('no notification before the next edict is due', r.sent === 0 && (await outbox()).length === 0, JSON.stringify(r));
r = await edictPushTick(db, t1 + MIN);
const o1 = await outbox();
check('one when it arrives, naming the nation', r.sent === 1 && o1.length === 1 && /A new edict is on your desk/.test(JSON.stringify(o1[0].fields)) && /Wayfarers awaits your decision/.test(JSON.stringify(o1[0].fields)), JSON.stringify(r) + JSON.stringify(o1.map(d => d.fields?.payload)));
r = await edictPushTick(db, t1 + 2 * MIN);
check('and not again for the same edict', r.sent === 0 && (await outbox()).length === 1);
r = await edictPushTick(db, t2 + MIN);
check('the one after it gets its own', r.sent === 1 && (await outbox()).length === 2, JSON.stringify(r));
await db.doc('presence/' + uid).set({ t: t3 - MIN / 2 }, { merge: true });
r = await edictPushTick(db, t3 + MIN);
check('none while the player is in the game', r.sent === 0 && (await outbox()).length === 2);
await db.doc('pushSubs/' + uid).set({ ed: 0 }, { merge: true });
r = await edictPushTick(db, t3 + 5 * MIN);
check('and none once they are turned off', r.seen === 0 && (await outbox()).length === 2);

await finish();
