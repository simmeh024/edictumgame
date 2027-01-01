// Par Pari in the browser, against the emulators: the page under Abroad and at #parpari, the days before it opens (the
// first day's theme, its cards face down), then the four themes offered, face down until Find a match turns them over,
// a theme chosen and its five cards dealt with their themed names, each nation's own number and its place in its
// region, a defence kept in a theme, two cards picked and played, the match drawn to its end in its theme, and the
// match in both nations' lists, the tutorial's first practice game, the Card Studio: looked at from Paper, a design
// saved from Vellum and worn by the hand, the why of a match and the day's first win, the defences while away told in
// the bell, the boards (today's theme, the themes) and the record page with its themes, the ladder opened at Aland's row
// and a challenge of Bland from it, the day's revenge on Bland from the list, a friendly match against Bland from the
// ladder and one asked for on Bland's nation page, and the Season I crates: ready
// once reached, the Tessera and the Victor's opened and kept by the save, and the awards of the Porphyry ladder: the goods
// added once, the panel, the free pack chosen in the Shop. Par Pari's clock is moved by ppTest/clock
// (emulators only; functions/parpari.js, ppClockNow).
//   npm run test:parpari-e2e        PP_SHOTS=<folder> keeps a picture of the themes, the hand and the match
import { player, open, ready, ownSave, found, register, until, check, finish, text, nav, clearEmulators, sleep, setClaims, FS_HOST, PROJECT } from './lib.mjs';
import { PP, PP_UNIT, ppCard, ppSeason, ppGroupSeals, PP_THEME, PP_MIDS, ppThemeCards, ppThemeCard, ppThemeIn } from '../functions/parpari-core.js';
import { CATALOGUE } from '../functions/shop-core.js';
import { inflateRawSync } from 'node:zlib';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
initializeApp({ projectId: PROJECT });
const db = getFirestore();
await clearEmulators();
const doc = path => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
const clockTo = t => fetch(doc('ppTest/clock'), { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { skew: { integerValue: String(t - Date.now()) } } }) });
const H = 3600000;
const prp = p => p.evaluate(() => { const X = window.EDICTUM_PROBE.parpari(); return { st: X.PRP.st, err: X.PRP.err, msg: X.PRP.msg, busy: X.PRP.busy, pick: X.PRP.pick, match: X.PRP.match, show: X.PRP.show, tick: !!X.PRP.tick }; });
const page = async p => { await nav(p, 'parpari'); await until(async () => !!(await prp(p)).st || !!(await prp(p)).err, 20000); };
const fresh = async (p, go = true) => { await p.reload(); await ready(p); await p.waitForSelector('.layout'); await ownSave(p); if (go) await page(p); };
const shot = async (p, name) => { if (process.env.PP_SHOTS) await p.screenshot({ path: `${process.env.PP_SHOTS}/${name}.png`, fullPage: true }); };
/* the same page three ways: as it is, in the dark, and in the dark on a phone */
const looks = async (p, name) => { if (!process.env.PP_SHOTS) return; await shot(p, name); await p.emulateMedia({ colorScheme: 'dark' }); await sleep(300); await shot(p, name + '-dark');
  await p.setViewportSize({ width: 390, height: 844 }); await sleep(500); await shot(p, name + '-phone'); await p.setViewportSize({ width: 1280, height: 900 }); await p.emulateMedia({ colorScheme: 'light' }); await sleep(300); };
const cards = p => p.$$eval('.prp-hand .prp-card', l => l.map(el => ({ i: +el.dataset.i, t: el.querySelector('.prp-face .prp-t')?.textContent.trim() || '', st: el.querySelector('.prp-face .prt-st')?.textContent.trim() || '', v: el.querySelector('.prp-v')?.textContent.trim() || '', pl: el.querySelector('.prp-pl')?.textContent.trim() || '', on: el.getAttribute('aria-pressed') === 'true', dis: el.disabled })));
const dealt = p => until(async () => (await p.$$('.prp-hand:not(.prp-down) .prp-card')).length === PP.HAND, 10000);
/* the next match in theme k: Find a match (if the themes are still face down), then the theme; its five cards dealt */
async function choose(p, k) {
  if (await p.$('[data-prp="th-back"]')) await p.click('[data-prp="th-back"]');
  await until(async () => !!(await p.$('#prp-find')) || !!(await p.$('.prt-offer:not(.prt-down)')), 10000);
  if (await p.$('#prp-find')) await p.click('#prp-find');
  await until(async () => !!(await p.$(`.prt-tc[data-k="${k}"]:not([disabled])`)), 10000);
  await p.click(`.prt-tc[data-k="${k}"]`);
  return dealt(p);
}

/* a week before Par Pari opens */
await clockTo(PP.START - 24 * H);
const A = await player('a'), B = await player('b');
/* the pop-up of a rank-up comes when a match has moved a nation up (or its Seals are set below): closed whenever it is in
   the way of a press; its own checks, further down, look before they press anything */
for (const p of [A, B]) await p.addLocatorHandler(p.locator('#prc-dlg.pru-bg'), async () => { await p.keyboard.press('Escape'); });
const uids = [];
for (const [p, nm] of [[A, 'Aland'], [B, 'Bland']]) { uids.push(await open(p)); await found(p, nm); }
for (const p of [A, B]) await register(p, { old: true });
check('Par Pari sits under Abroad', /Par Pari/.test(await text(A, '.side .nav-grp[data-g="abroad"]')), await text(A, '.side .nav-grp[data-g="abroad"]'));
await page(A);
check('before it opens: the day it opens', await until(async () => /Par Pari opens on Monday 14 December 2026 at 00:00 UTC/.test(await text(A, '.prp-soon')), 15000), await text(A, '.prp-soon'));
check('and the first day’s theme, its cards face down, nothing to pick', await until(async () => (await A.$$('.prp-hand.prp-down .prp-card[disabled]')).length === PP.HAND, 10000) && !(await A.$('#prp-play'))
  && /The first theme of the day/.test(await text(A, '.prt-band')) && (await text(A, '.prt-band .prt-n')) === PP_THEME[(await prp(A)).st.day].n, await text(A, '.prt-band'));
await A.click('[data-prp="peek"]');
check('the first hand can be looked at', await until(async () => !(await A.$('.prp-hand.prp-down')) && (await cards(A)).every(c => !!c.t), 5000), JSON.stringify(await cards(A)));

/* Par Pari is open: now (register's "old" nations are two days old by the real clock, so the clock may not go back),
   two hours into the first week at the earliest; the preseason until 28 January 2027, a season after it. With less than
   an hour of the UTC day left it is the next day already: the boards below are built half an hour on, and built for
   tomorrow they are not today's to the page (CI, 24 Dec 2026, 23:47 and 23:57 UTC) */
const REAL = Date.now(), LEFT = PP.DAY - REAL % PP.DAY;
const T = Math.max(PP.START + 2 * H, LEFT < H ? REAL + LEFT + 60000 : REAL), K = ppSeason(T);
await clockTo(T);
await nav(A, 'nation');
await A.evaluate(() => { location.hash = '#parpari'; });
check('#parpari opens the page', await until(async () => await A.evaluate(() => G.S.view === 'parpari'), 15000), await A.evaluate(() => location.hash));
await until(async () => { const s = (await prp(A)).st; return !!s && s.open; }, 20000);
const st = (await prp(A)).st;
check(K ? 'the server says it is open, in season ' + K : 'the server says it is open, in the preseason', st.open === true && st.season === K && st.s1 === PP.S1, JSON.stringify({ open: st.open, season: st.season, s1: st.s1 }));
check(K ? 'the page says when the season ends' : 'the page says when Season I starts', (K ? /Season [IVXLC]+ ends on/ : /Season I starts on Thursday 28 January 2027/).test(await text(A, '.prp-season')), await text(A, '.prp-season'));
check('everyone starts in Paper III with 25 matches today', st.me && st.me.s === 0 && /Paper III/.test(await text(A, '.prp-me .prp-badge')) && /25 of 25 left/.test(await text(A, '.prp-kpis')), await text(A, '.prp-me'));
check('four themes are drawn, face down, with Find a match', await until(async () => (await A.$$('.prt-offer.prt-down .prt-tc[disabled]')).length === 4 && !!(await A.$('#prp-find')), 10000) && !(await A.$('.prp-hand')), await text(A, '.prp-week'));
check('the theme of the day and the Cup’s are named', (await text(A, '.prt-day')).includes('Theme of the day: ' + PP_THEME[st.day].n) && (await text(A, '.prt-day')).includes(PP_THEME[st.cup].n), await text(A, '.prt-day'));
check('the server offers four: the day’s first, then the home ground, the Lot’s and the middle way’s', Array.isArray(st.offer) && st.offer.length === 4 && st.offer[0].k === st.day && st.offer[0].why === 'day'
  && new Set(st.offer.map(o => o.k)).size === 4 && st.offer.slice(1, 3).every(o => o.why === 'home' || o.why === 'lot') && st.offer[2].why === 'lot' && st.offer[3].why === 'mid', JSON.stringify(st.offer));
check('five nations face down, before Find a match', (await A.$$('.prd-wait .prd-f.prp-down')).length === PP.DRAW && /Who you meet/.test(await text(A, '.prd-wait')), await text(A, '.prp-week'));
await A.click('#prp-find');
check('Find a match turns one of the five over: the nation met, its card before the theme', await until(async () => !!(await A.$('.prd-card .prd-nm')) && (await A.$$('.prd-fan .prd-f.prp-down')).length === PP.DRAW - 1, 15000)
  && /Win [+−]\d+/.test(await text(A, '.prd-card .prd-stk')) && !!(await A.$('.prd-card [data-prp="swap"]')), await text(A, '.prp-week'));
check('Find a match turns them over, in the server’s order', await until(async () => (await A.$$('.prt-offer:not(.prt-down) .prt-tc:not([disabled])')).length === 4, 10000)
  && (await A.$$eval('.prt-tc', l => l.map(e => e.dataset.k))).join() === st.offer.map(o => o.k).join(), await text(A, '.prt-offer'));
const faces = await A.$$eval('.prt-tc', l => l.map(e => ({ why: e.querySelector('.prt-why')?.textContent.trim(), n: e.querySelector('.prt-n')?.textContent.trim(), cn: e.querySelectorAll('.prt-cn span').length })));
check('each with why it was drawn, its name and its five cards', faces.every((f, i) => f.why && f.n === PP_THEME[st.offer[i].k].n && f.cn === PP.HAND) && faces[0].why === 'Theme of the day', JSON.stringify(faces));
await A.waitForTimeout(2000); /* the four turned over before the picture */
await shot(A, 'themes');
const TH = st.offer[0].k;
await A.click(`.prt-tc[data-k="${TH}"]`);
check('choosing a theme deals its five cards, under its band', await dealt(A) && (await text(A, '.prt-band .prt-n')) === PP_THEME[TH].n, await text(A, '.prt-band'));
/* offsetWidth, not the bounding box: a card still turning over in the deal is narrower on screen */
const art = await A.$$eval('.prp-hand .prp-card .prp-art', l => l.map(el => ({ h: el.offsetHeight, w: el.offsetWidth, m: !!el.querySelector('svg.prp-art-m g'), dir: (el.querySelector('.prp-dir') || {}).textContent })));
check('each face wears its painted window, the motif drawn and the direction on its foot', art.length === PP.HAND && art.every(a => a.m && a.h >= 50 && a.w >= 80 && /^(Higher|Lower|Middle) wins$/.test(a.dir || '')), JSON.stringify(art));
const hand = await cards(A);
/* the theme of the day changes at 00:00 UTC, and some themes hold a figure with a unit of its own (Deepest in Debt: 45.7%) */
const unit = i => PP_UNIT[ppCard(ppThemeCards(TH)[i]).s] || '';
check('each with its themed name, the stat in small print, the nation’s own number and its place in its region', hand.map(c => c.t).join() === ppThemeCards(TH).map(id => ppThemeCard(TH, id)).join()
  && hand.every((c, i) => /[▲▼]$/.test(c.st) && c.v.endsWith(unit(i)) && /^\d+\.\d$/.test(c.v.slice(0, c.v.length - unit(i).length)) && /^\d+(st|nd|rd|th) of \d+ in /.test(c.pl)), JSON.stringify(hand));
check('its defence in the theme was chosen for it', (await A.$$('.prp-card.def')).length === 2 && /chosen for you/.test(await text(A, '.prp-defnote')), await text(A, '.prp-acts'));
check('Play waits for two cards', await A.$eval('#prp-play', b => b.disabled));
await A.waitForTimeout(2600); /* the deal: every card turned over before the picture */
await shot(A, 'hand');

/* the tutorial: offered to a nation that has not played; three practice games against Ludus Magnus, nothing counted */
check('a new nation is offered the tutorial', /New to Par Pari\?/.test(await text(A, '.prp-tu-inv')), await text(A, '.prp-tu-inv'));
await A.click('.prp-tu-inv [data-prp="tu"]');
check('practice 1: the Magister marks the two strongest cards', await until(async () => (await A.$$('.prp-tu .prp-card.hint')).length === 2, 10000) && /Lay your strengths/.test(await text(A, '.prp-tu')), await text(A, '.prp-tu'));
for (const i of await A.$$eval('.prp-tu .prp-card.hint', l => l.map(el => el.dataset.i))) await A.click(`.prp-tu .prp-card[data-i="${i}"]`);
await A.click('#prp-tu-play');
if (await A.$('[data-prp="skip"]')) await A.click('[data-prp="skip"]');
check('the marked cards win the practice match, and nothing is counted', await until(async () => /Practice: no Seals/.test(await text(A, '#prp-match')), 15000)
  && /3\s*–\s*2/.test(await text(A, '#prp-match .prp-score')) && /Ludus Magnus/.test(await text(A, '#prp-match .prp-vs')) && /25 of 25 left/.test(await text(A, '.prp-kpis')), await text(A, '#prp-match'));
await shot(A, 'tutorial');
await A.click('[data-prp="tu-next"]');
check('practice 2 shows Ludus Magnus’s two cards', await until(async () => (await A.$$('.prp-tu .prp-card.their')).length === 2, 10000), await text(A, '.prp-tu'));
check('the tutorial remembers practice 1', /1 of 3/.test(await text(A, '.prp-tub')), await text(A, '.prp-tub'));
await A.click('.prp-tu-head [data-prp="tu-end"]');
check('leaving the tutorial goes back to the themes', await until(async () => !(await A.$('.prp-tu')) && (!!(await A.$('.prt-offer')) || (await A.$$('.prp-hand:not(.prp-down) .prp-card')).length === PP.HAND), 10000));

/* Bland keeps a defence of its own in the theme of the day: cards 1 and 3 */
await page(B);
await until(async () => !!(await B.$('.prt-defs')), 15000);
await B.click('.prt-defs [data-prp="defs"]');
check('its defence in every theme, the two strongest in each', await until(async () => (await B.$$('.prt-defs[open] .prt-dl li')).length === Object.keys(PP_THEME).length, 5000) && !/Chosen/.test(await text(B, '.prt-dl')), await text(B, '.prt-defs'));
await B.click(`.prt-dl [data-prp="def-th"][data-k="${st.day}"]`);
await dealt(B);
await B.click('.prp-card[data-i="1"]'); await B.click('.prp-card[data-i="3"]');
check('Defend with these, in the theme', new RegExp('^Defend ' + ppThemeIn(st.day)).test(await text(B, '.prp-say')), await text(B, '.prp-say'));
await B.click('#prp-defend');
check('Bland’s defence in the theme is kept', await until(async () => { const s = (await prp(B)).st; return !!(s && s.def && s.def.f && (s.def.f[st.day] || []).join() === '1,3'); }, 15000)
  && await until(async () => (await B.$eval(`.prt-dl [data-k="${st.day}"]`, b => b.closest('li').querySelector('.prt-dk').textContent).catch(() => '')) === 'Chosen', 5000), await text(B, '.prt-defs'));
await shot(B, 'defence');
await nav(B, 'nation');

/* Aland picks two in the theme of the day (a third tap moves the first pick on) and plays */
if ((await A.$$('.prp-hand:not(.prp-down) .prp-card')).length !== PP.HAND || (await text(A, '.prt-band .prt-n')) !== PP_THEME[TH].n) await choose(A, TH);
await A.click('.prp-card[data-i="0"]'); await A.click('.prp-card[data-i="2"]'); await A.click('.prp-card[data-i="4"]');
check('a third card replaces the first', JSON.stringify((await prp(A)).pick) === '[2,4]' && (await cards(A)).filter(c => c.on).map(c => c.i).join() === '2,4', JSON.stringify((await prp(A)).pick));
await A.click('.prp-card[data-i="2"]'); await A.click('.prp-card[data-i="0"]');
check('Play with the two picked', !(await A.$eval('#prp-play', b => b.disabled)) && new RegExp('^Play ' + ppThemeIn(TH) + ' against .+ with ').test(await text(A, '.prp-say')), await text(A, '.prp-say'));
await A.click('#prp-play');
check('the match is drawn', await until(async () => !!(await A.$('#prp-match .prp-vs')), 20000), (await prp(A)).msg);
const m = (await prp(A)).match;
check('the server’s match: Aland is A, with at least three cards, in the theme chosen', !!m && m.A && m.A.u === uids[0] && Array.isArray(m.c) && m.c.length >= 3 && m.th === TH, JSON.stringify(m && { A: m.A, B: m.B, n: m.c && m.c.length, th: m.th }));
check('the theme’s band over the match', (await text(A, '#prp-match .prt-mband')).includes(PP_THEME[TH].n), await text(A, '#prp-match .prt-mband'));
if (m.B && m.B.u === uids[1]) check('Bland’s defence in the theme plays: cards 1 and 3', m.c.filter(c => c.by === 'b').map(c => c.c).join() === [1, 3].map(i => ppThemeCards(TH)[i]).join(), JSON.stringify(m.c));
check('both nations are shown with a flag', (await A.$$('#prp-match .prp-side')).length === 2 && /Aland/.test(await text(A, '#prp-match .prp-side.me')), await text(A, '#prp-match .prp-vs'));
check('the cards turn one at a time', (await prp(A)).show < m.c.length || !(await prp(A)).tick, JSON.stringify({ show: (await prp(A)).show, of: m.c.length }));
if (await A.$('[data-prp="skip"]')) await A.click('[data-prp="skip"]');
check('to the end: the score, the Seals and the motto', await until(async () => /Par pari refertur/.test(await text(A, '#prp-match .prp-res')), 15000)
  && (await A.$$('#prp-match .prp-pc')).length === m.c.length && /Seals/.test(await text(A, '#prp-match .prp-res')), await text(A, '#prp-match'));
const score = await text(A, '#prp-match .prp-score');
check('the score is the cards each side took', score.replace(/\s/g, '') === `${m.c.filter(c => c.w === 'a').length}–${m.c.filter(c => c.w === 'b').length}`, score);
check('the result says the theme', (await text(A, '#prp-match .prp-res-h')).endsWith(ppThemeIn(TH)), await text(A, '#prp-match .prp-res-h'));
check('a seal on the winner’s side (or none, in a draw)', m.win ? !!(await A.$(`#prp-match .prp-side${m.win === 'a' ? '.me' : ':not(.me)'}.win .prp-seal`)) : !(await A.$('#prp-match .prp-side.win')));
check('why it ended so: the card that decided it, or level after every card', m.win ? /decided it|won it/.test(await text(A, '#prp-match .prb-why')) : /nobody took the match/.test(await text(A, '#prp-match .prb-why')), await text(A, '#prp-match .prp-res'));
check('the day’s first win, if it won', m.win === 'a' ? /First win of the day: \+10 Seals/.test(await text(A, '#prp-match .prb-fwon')) && m.A.fw === 1 : !(await A.$('#prp-match .prb-fwon')), JSON.stringify({ win: m.win, fw: m.A.fw }));
check('and what it put in the Pot, with its picture, if it won', m.win === 'a' ? /\+2 in the Pot, 2 Seals wait there/.test(await text(A, '#prp-match .prp-pot-r')) && !!(await A.$('#prp-match .prp-pot-i[data-step="1"]')) && !!(await A.$('#prp-match [data-prp="cash"]')) : !(await A.$('#prp-match .prp-pot-r')), await text(A, '#prp-match .prp-res'));
await shot(A, 'match');
check('a ticket is used', await until(async () => /24 of 25 left/.test(await text(A, '.prp-kpis')), 10000), await text(A, '.prp-kpis'));
await A.click('[data-prp="close"]');
check('the match is in Aland’s list, with its theme', await until(async () => /You beat|beat you|You drew with/.test(await text(A, '.prp-ms li:first-child')), 15000)
  && (await text(A, '.prp-ms li:first-child .prt-mth')) === PP_THEME[TH].n, await text(A, '.prp-list'));
check('and the themes offered again, face down for the next draw, without the last one', await until(async () => (await A.$$('.prt-offer.prt-down .prt-tc')).length === 4 && !!(await A.$('#prp-find')), 10000) && !(await A.$(`.prt-tc[data-k="${TH}"]`)), await text(A, '.prt-offer'));
check('the last of them is one of the middle way (docs/par-pari.md › The middle)', PP_MIDS.includes((await prp(A)).st.offer[3].k) && /The middle way/.test(await text(A, '.prt-offer .prt-tc:last-child')), await text(A, '.prt-offer .prt-tc:last-child'));

/* if Bland was the nation met, its list says it defended, marked new until seen */
if (m.B && m.B.u === uids[1]) {
  await B.evaluate(() => { window.EDICTUM_PROBE.parpari().PP_AWAY.at = 0; G.RGNX().notifItems(Date.now()); });
  check('the bell tells Bland what its defence hand did', await until(async () => B.evaluate(() => G.RGNX().notifItems(Date.now()).ev.some(x => x.k === 'parpari' && /^While you were away, your Par Pari defence hand played a match: (held|lost|drew) 1\./.test(x.txt))), 15000),
    await B.evaluate(() => JSON.stringify(window.EDICTUM_PROBE.parpari().PP_AWAY)));
  await page(B);
  check('and the page, above the hand', await until(async () => /Your defence played a match/.test(await text(B, '.prb-away')), 10000), await text(B, '.prb-away'));
  check('Bland’s list: defended against Aland, new', await until(async () => /Defended against Aland/.test(await text(B, '.prp-ms li:first-child')) && !!(await B.$('.prp-ms li.new')), 15000), await text(B, '.prp-list'));
  check('and told seen once shown', await until(async () => ((await prp(B)).st || {}).unseen === 0, 10000));
  check('which clears the bell’s entry', await until(async () => B.evaluate(() => !G.RGNX().notifItems(Date.now()).ev.some(x => x.k === 'parpari')), 10000));
  await B.click('.prp-ms li:first-child [data-prp="see"]');
  check('Bland sees the match from its own side', await until(async () => /Bland/.test(await text(B, '#prp-match .prp-side.me')), 15000), await text(B, '#prp-match .prp-vs'));
} else console.log(`  (Aland met ${m.B && m.B.nm}, a computer nation: Bland's list is not checked)`);

/* Bland plays too, so the ladder has two nations; if it meets Aland, Aland's bell and page tell what its defence did */
await page(B);
await choose(B, (await prp(B)).st.offer[0].k);
await B.click('.prp-card[data-i="0"]'); await B.click('.prp-card[data-i="1"]'); await B.click('#prp-play');
check('Bland plays a match', await until(async () => /Par pari refertur/.test(await text(B, '#prp-match .prp-res')) || !!(await B.evaluate(() => window.EDICTUM_PROBE.parpari().PRP.match?.c)), 20000), (await prp(B)).msg);
const mb = (await prp(B)).match;
if (mb && mb.B && mb.B.u === uids[0]) {
  await A.evaluate(() => { window.EDICTUM_PROBE.parpari().PP_AWAY.at = 0; G.RGNX().notifItems(Date.now()); });
  check('the bell tells Aland what its defence hand did', await until(async () => A.evaluate(() => G.RGNX().notifItems(Date.now()).ev.some(x => x.k === 'parpari' && /^While you were away, your Par Pari defence hand played a match: (held|lost|drew) 1\./.test(x.txt))), 15000),
    await A.evaluate(() => JSON.stringify(window.EDICTUM_PROBE.parpari().PP_AWAY)));
  await fresh(A);
  check('and its page, above the hand', await until(async () => /Your defence played a match/.test(await text(A, '.prb-away')), 10000), await text(A, '.prp-me'));
  await shot(A, 'away');
} else console.log(`  (Bland met ${mb && mb.B && mb.B.nm}: Aland's report is not checked)`);

/* the boards, as homeLive builds them every five minutes, and the record page */
const { ppBoardTick } = await import('../functions/parpari.js');
const built = await ppBoardTick(db, { now: T + 30 * 60000 });
check('homeLive’s tick builds the boards', built.world === 2, JSON.stringify(built));
await fresh(A);
await A.click('[data-prp="boards"]');
check('the boards open with the world’s, and Aland’s places', await until(async () => !!(await A.$('.prb-boards .prb-tab.on[data-v="world"]')) && /of 2 in the world/.test(await text(A, '.prb-boards .prb-pos')), 15000), await text(A, '.prb-boards'));
check('the world board: both nations, the most Seals first, Aland marked', await until(async () => (await A.$$('.prb-panel .prb-r')).length === 2 && (await A.$$('.prb-panel .prb-r.me')).length === 1, 10000), await text(A, '.prb-panel'));
await A.click('.prb-tab[data-v="cards"]');
check('today’s theme: the best of Paper on each of its cards', await until(async () => (await A.$$('.prb-card')).length === PP.HAND && (await A.$$('.prb-card .prb-r')).length === 2 * PP.HAND, 10000)
  && (await text(A, '.prb-panel .prt-band .prt-n')) === PP_THEME[st.day].n && (await A.$$eval('.prb-card', l => l.map(e => e.getAttribute('aria-label')))).join() === ppThemeCards(st.day).map(id => ppThemeCard(st.day, id)).join(), await text(A, '.prb-panel'));
await shot(A, 'boards-cards');
await A.click('.prb-tab[data-v="themes"]');
check('the themes: a chip for each, the theme of the day first chosen, its winners this week', await until(async () => (await A.$$('.prt-chips .prt-chip')).length === Object.keys(PP_THEME).length && !!(await A.$(`.prt-chip.on[data-k="${st.day}"]`))
  && !/Reading the board/.test(await text(A, '.prb-panel')) && (m.win === 'a' ? (await A.$$('.prb-panel .prb-r')).length >= 1 : true), 10000), await text(A, '.prb-panel'));
await A.click('.prt-chip[data-k="dark"]');
check('another theme chosen: nobody has won in it yet', await until(async () => /Nobody has won in a Dark Age this week yet|Nobody has won .* this week yet/.test(await text(A, '.prb-panel')), 5000), await text(A, '.prb-panel'));
await shot(A, 'boards-themes');
await A.click('.prb-tab[data-v="avg"]');
check('the most average nations: both, the first in a frame of its own, Aland’s own number below', await until(async () => (await A.$$('.prb-panel .prb-r')).length === 2 && /the most average nation in the world/i.test(await text(A, '.prb-panel .prm-top')) && /You: \d+\.\d% average/.test(await text(A, '.prb-panel')), 10000), await text(A, '.prb-panel'));
await A.click('.prb-tab[data-v="world"]');
await until(async () => (await A.$$('.prb-panel .prb-r')).length === 2, 5000);
await A.click('.prb-tab[data-v="cup"]');
check('the Regional Cup explains itself, and its theme this week', await until(async () => /the region with the best share of wins takes the Cup/.test(await text(A, '.prb-panel')), 10000)
  && (await text(A, '.prb-panel .prt-cupth')).includes(PP_THEME[st.cup].n), await text(A, '.prb-panel'));
await A.click('.prb-tab[data-v="hall"]');
check('the Hall waits for the preseason’s end', K ? true : await until(async () => /The Hall’s first names go in when the preseason ends/.test(await text(A, '.prb-panel')), 10000), await text(A, '.prb-panel'));
await shot(A, 'boards');
await A.click('.prb-tab[data-v="records"]');
check('the records: the longest runs, the best days and the biggest upsets, kept for good', await until(async () => (await A.$$('.prb-panel .prr-sec')).length === 3
  && !/Reading the board/.test(await text(A, '.prb-panel')) && /Longest run of wins/.test(await text(A, '.prb-panel')) && /Biggest upset/.test(await text(A, '.prb-panel')), 10000), await text(A, '.prb-panel'));
await shot(A, 'boards-records');
await A.click('[data-prp="rec"]');
check('the record page: the matches counted, every card played', await until(async () => /<dt>Played<\/dt><dd>[12]<\/dd>/.test(await A.$eval('.prb-rec', e => e.innerHTML)) && (await A.$$('.prb-tbl tbody tr')).length >= 3, 10000), await text(A, '.prb-rec'));
check('and its themes: the Polymath’s count, the laurels to come', /of 12 themes won/.test(await text(A, '.prb-rec .prt-poly')) && !!(await A.$('.prb-rec .prt-lau-l')), await text(A, '.prb-rec'));
/* the achievements (docs/par-pari.md › Achievements): the figures the page passed on, The Cards Turn for a first match,
   the 51 folded away, and the register a click away, at the Par Pari category */
check('and its achievements: the nation keeps its figures, its first match earned The Cards Turn, all 51 folded away (44, Season II’s secret one, the middle way’s five and Lapis’)', await until(async () => /\d+ of 51 earned/.test(await text(A, '.prb-rec .pra-n'))
  && await A.evaluate(() => { const n = G.S.nation, o = n.ppo || {}; return (o.w || 0) + (o.l || 0) + (o.d || 0) >= 1 && !!(n.ach && n.ach['pp-paper']); }), 10000)
  && (await A.$$('.prb-rec .pra-all .pra-i')).length === 51 && !!(await A.$('.prb-rec .pra-all .pra-i.got [data-id="pp-paper"]')), await text(A, '.prb-rec .pra'));
await shot(A, 'record-achievements');
await A.click('.prb-rec .pra-head [data-prp="ach"]');
check('Open in the register: the achievements, at Par Pari', await until(async () => A.evaluate(() => G.S.view === 'achievements' && G.S.achCat === 'pp'), 10000)
  && await until(async () => /Par Pari/.test(await text(A, '#ach-list h2')) && !!(await A.$('#ach-pp-paper')), 10000), await text(A, '#ach-list h2'));
/* back to Par Pari: the page kept Your record open (PRP.rec), so it comes back to it */
await A.evaluate(() => { location.hash = '#parpari'; });
check('back from the register: Par Pari opens at Your record again', await until(async () => (await A.evaluate(() => G.S.view === 'parpari')) && !!(await A.$('.prb-rec .pra')), 15000), await A.evaluate(() => location.hash));
await shot(A, 'record');
await A.click('.prb-rec [data-prp="rec"]');
check('back to Par Pari', await until(async () => !(await A.$('.prb-rec')) && !!(await A.$('.prp-week')), 5000));

/* the ladders: Aland's own, opened at its row, another to look at; a challenge of Bland from it (whom Aland may have
   met today: forgotten here, so the row has its Challenge) */
await db.doc('ppLadder/' + uids[0]).set({ mt: [] }, { merge: true });
await fresh(A);
await A.click('[data-prp="ladder"]');
check('Your ladder opens Paper at Aland’s row', await until(async () => !!(await A.$('.prb-tab.on[data-v="group"]')) && (await A.$$('.prl-rows .prl-r')).length === 2 && !!(await A.$('.prl-rows .prl-r.me')), 15000)
  && /2 nations in Paper/.test(await text(A, '.prl-n')), await text(A, '.prb-panel'));
check('every row its place and Seals; Bland’s a Challenge with what a win and a loss would do', await until(async () => !!(await A.$('.prl-r:not(.me) [data-prp="ch"]')), 5000)
  && /^[+±]\d+ or [−±]\d+$/.test(await text(A, '.prl-r:not(.me) .prl-pay')) && (await A.$$eval('.prl-r .prb-n', l => l.map(e => e.textContent).join())).match(/^[12],[12]$/), await text(A, '.prl-rows'));
await shot(A, 'ladder');
await A.click('.prb-gb[data-g="2"]');
check('another ladder, to look at: nobody in Vellum yet', await until(async () => /Nobody is in Vellum yet this season/.test(await text(A, '.prb-panel')), 10000) && !(await A.$('[data-prp="ch"]')), await text(A, '.prb-panel'));
await A.click('.prb-gb[data-g="0"]');
await until(async () => !!(await A.$('.prl-r:not(.me) [data-prp="ch"]')), 10000);
await A.click('.prl-r:not(.me) [data-prp="ch"]');
check('the challenge over the four themes, face up', await until(async () => /Your challenge: Bland/.test(await text(A, '.prl-chb')) && (await A.$$('.prt-offer:not(.prt-down) .prt-tc:not([disabled])')).length === 4, 10000), await text(A, '.prp-week'));
const k2 = (await prp(A)).st.offer[0].k;
await A.click(`.prt-tc[data-k="${k2}"]`); await dealt(A);
check('and over its cards', /Your challenge: Bland/.test(await text(A, '.prl-chb')));
await A.click('.prp-card[data-i="0"]'); await A.click('.prp-card[data-i="1"]');
check('Challenge Bland with the two picked', /^Challenge Bland /.test(await text(A, '.prp-say')) && (await text(A, '#prp-play')) === 'Challenge', await text(A, '.prp-acts'));
await shot(A, 'challenge');
await A.click('#prp-play');
check('the challenge is played against Bland', await until(async () => { const mm = (await prp(A)).match; return !!mm && mm.ch === 1 && mm.B.u === uids[1]; }, 20000), (await prp(A)).msg);
if (await A.$('[data-prp="skip"]')) await A.click('[data-prp="skip"]');
check('the match says it was a challenge, and leads back to the ladder', await until(async () => /Your challenge/.test(await text(A, '#prp-match .prl-mch')) && !!(await A.$('#prp-match [data-prp="ladder"]')), 15000), await text(A, '#prp-match'));
await A.click('#prp-match [data-prp="ladder"]');
check('back on the ladder: Bland met today', await until(async () => /Met today/.test(await text(A, '.prl-rows')), 15000), await text(A, '.prl-rows'));
check('and in Aland’s list', await until(async () => /You challenged Bland/.test(await text(A, '.prp-ms')), 15000), await text(A, '.prp-list'));

/* the revenge (docs/par-pari.md › Revenge): a match Aland lost to Bland an hour ago has its button in the list; taken
   although they met today, over the four themes offered; one a day */
{ const now = (await prp(A)).st.now, th = (await prp(A)).st.day, side = (i, nm, d) => ({ u: uids[i], nm, rg: 'meridian', s: 60, d, g: 0 });
  await db.collection('ppMatch').doc('lostanhourago').set({ w: 0, t: now - H, th, pl: [uids[0], uids[1]], A: side(0, 'Aland', -12), B: side(1, 'Bland', 8), c: [], sa: 1, sb: 3, win: 'b', sc: 1 }); }
await fresh(A);
check('a match lost an hour ago has its Revenge', await until(async () => !!(await A.$('.prp-ms [data-prp="rv"][data-id="lostanhourago"]')), 15000) && /You have a revenge today/.test(await text(A, '.prp-list')), await text(A, '.prp-list'));
await looks(A, 'revenge-list');
await A.click('.prp-ms [data-prp="rv"][data-id="lostanhourago"]');
check('over the four themes: the nation, and the match it won', await until(async () => /Your revenge: Bland/.test(await text(A, '.prl-chb')) && /It beat you 3–1/.test(await text(A, '.prl-chb'))
  && (await A.$$('.prt-offer:not(.prt-down) .prt-tc:not([disabled])')).length === 4, 10000), await text(A, '.prp-week'));
await A.waitForTimeout(1500); await looks(A, 'revenge-themes');
await A.click(`.prt-tc[data-k="${(await prp(A)).st.offer[0].k}"]`); await dealt(A);
await A.click('.prp-card[data-i="0"]'); await A.click('.prp-card[data-i="1"]');
check('Take revenge on Bland with the two picked', /^Take revenge on Bland /.test(await text(A, '.prp-say')) && (await text(A, '#prp-play')) === 'Take revenge', await text(A, '.prp-acts'));
await A.click('#prp-play');
check('played against Bland, a ranked match', await until(async () => { const mm = (await prp(A)).match; return !!mm && mm.rv === 1 && !mm.ch && mm.B.u === uids[1]; }, 20000), (await prp(A)).msg);
if (await A.$('[data-prp="skip"]')) await A.click('[data-prp="skip"]');
check('the match says it was a revenge', await until(async () => /Your revenge/.test(await text(A, '#prp-match .prl-mch')), 15000), await text(A, '#prp-match'));
await fresh(A);
check('today’s revenge is taken: no button left in the list', await until(async () => /Your revenge on Bland/.test(await text(A, '.prp-ms')) && !(await A.$('.prp-ms [data-prp="rv"]')), 15000), await text(A, '.prp-list'));

/* a friendly match (› Friendly matches): Bland again, from the ladder, in any of the twelve themes; no Seals */
const me0 = (await prp(A)).st.me;
await A.click('[data-prp="ladder"]');
check('Bland’s row has a Friendly, met today or not', await until(async () => !!(await A.$('.prl-r:not(.me) [data-prp="fr"]')) && !(await A.$('.prl-r.me [data-prp="fr"]')), 15000), await text(A, '.prl-rows'));
await looks(A, 'friendly-ladder');
await A.click('.prl-r:not(.me) [data-prp="fr"]');
check('any of the twelve themes', await until(async () => /Friendly match: Bland/.test(await text(A, '.prl-chb')) && /10 friendly matches left today/.test(await text(A, '.prl-chb')) && (await A.$$('.prf-th')).length === 12, 10000), await text(A, '.prp-week'));
await looks(A, 'friendly-themes');
const k3 = await A.$$eval('.prf-th', (l, off) => l.map(e => e.dataset.k).find(k => !off.includes(k)), (await prp(A)).st.offer.map(o => o.k));
await A.click(`.prf-th[data-k="${k3}"]`);
check('one that is not offered for the next ranked match deals its cards', await dealt(A) && (await text(A, '.prt-band .prt-n')) === PP_THEME[k3].n, await text(A, '.prp-week'));
await A.click('.prp-card[data-i="0"]'); await A.click('.prp-card[data-i="1"]');
check('Play Bland a friendly', /^Play Bland a friendly /.test(await text(A, '.prp-say')) && (await text(A, '#prp-play')) === 'Play the friendly', await text(A, '.prp-acts'));
if (process.env.PP_SHOTS) { await A.waitForTimeout(2200); await looks(A, 'friendly-hand'); }
await A.click('#prp-play');
check('the friendly match is played', await until(async () => { const mm = (await prp(A)).match; return !!mm && mm.fr === 1 && mm.B.u === uids[1] && mm.th === k3; }, 20000), (await prp(A)).msg);
if (await A.$('[data-prp="skip"]')) await A.click('[data-prp="skip"]');
check('its result: no Seals', await until(async () => /A friendly match: no Seals/.test(await text(A, '#prp-match .prp-res')), 15000), await text(A, '#prp-match'));
await looks(A, 'friendly-result');
await fresh(A);
{ const { st } = await prp(A), me = st.me; check('Aland’s record and matches of the day as before, nine friendlies left', st.fr === 9 && ['s', 'w', 'l', 'd', 'st', 'tickets', 'pt'].every(k => me[k] === me0[k]), JSON.stringify([me0, me, st.fr])); }
check('and in Aland’s list, with no Seals', await until(async () => /Friendly against Bland/.test(await text(A, '.prp-ms')) && /no Seals/.test(await text(A, '.prp-ms')), 15000), await text(A, '.prp-list'));
await looks(A, 'friendly-list');
/* asked for on the nation's page */
await A.evaluate(id => { location.hash = '#visit/' + id; }, uids[1]);
check('Bland’s nation page has Par Pari friendly', await until(async () => !!(await A.$('.visit-acts [data-act="prp-friend"]')), 15000), await A.evaluate(() => G.S.view));
await looks(A, 'friendly-visit');
await A.click('.visit-acts [data-act="prp-friend"]');
check('which opens Par Pari on a friendly match against it', await until(async () => /Friendly match: Bland/.test(await text(A, '.prl-chb')) && (await A.$$('.prf-th')).length === 12, 15000), await text(A, '.prp-week'));
await A.click('[data-prp="ch-x"]');
check('let go: Find a match again', await until(async () => !!(await A.$('#prp-find')), 10000), await text(A, '.prp-week'));
/* Bland's side of both */
await fresh(B);
check('Bland’s list: the friendly and the revenge, as it saw them', await until(async () => /Aland played you a friendly/.test(await text(B, '.prp-ms')) && /Aland sought revenge on you/.test(await text(B, '.prp-ms')), 15000), await text(B, '.prp-list'));

/* the older losses (docs/par-pari.md › Revenge): a match lost three days ago, with twenty played since, is found again */
{ const { st } = await prp(A), side = (u, nm, o) => ({ u, nm, rg: 'meridian', s: 60, d: 0, g: 0, ...o }), b = db.batch(), M = { w: 0, th: st.day, c: [], sa: 1, sb: 3, win: 'b' };
  for (let i = 0; i < 20; i++) b.set(db.collection('ppMatch').doc('filler' + i), { ...M, t: st.now + 5000 + i, pl: [uids[0]], A: side(uids[0], 'Aland'), B: side('npc-filler', 'Filler', { npc: 1 }), npc: 1 });
  b.set(db.collection('ppMatch').doc('lostthreedaysago'), { ...M, t: st.now - 72 * H, pl: [uids[0], uids[1]], A: side(uids[0], 'Aland', { d: -12 }), B: side(uids[1], 'Bland', { d: 8 }), sc: 1 });
  await b.commit(); await db.doc('ppLadder/' + uids[0]).set({ rvd: 0 }, { merge: true }); }
await fresh(A);
check('a full list offers the older losses', await until(async () => (await text(A, '#prp-lost')) === 'Show older losses' && !(await A.$('.prf-old .prp-m')), 15000), await text(A, '.prf-old'));
await A.click('#prp-lost');
check('and the match lost three days ago has its Revenge', await until(async () => !!(await A.$('.prf-old [data-prp="rv"][data-id="lostthreedaysago"]')) && !(await A.$('#prp-lost')), 15000), await text(A, '.prf-old'));
await looks(A, 'revenge-older');
await A.click('.prf-old [data-prp="rv"][data-id="lostthreedaysago"]');
check('which goes over the four themes', await until(async () => /Your revenge: Bland/.test(await text(A, '.prl-chb')), 10000), await text(A, '.prp-week'));
await A.click('[data-prp="ch-x"]');
{ const b = db.batch(); for (const id of ['lostthreedaysago', ...Array.from({ length: 20 }, (_, i) => 'filler' + i)]) b.delete(db.collection('ppMatch').doc(id)); await b.commit(); await db.doc('ppLadder/' + uids[0]).set({ rvd: Math.floor((await prp(A)).st.now / (24 * H)) }, { merge: true }); }
await fresh(A);

/* the draw: five nations of Paper, face down; the Lot turns one over (Bland, met today, is not among them: computer
   nations fill the five); one free swap turns another one over in its place, and a reload keeps them */
await fresh(A);
check('a new match: five face down again', await until(async () => (await A.$$('.prd-wait .prd-f.prp-down')).length === PP.DRAW, 10000), await text(A, '.prp-week'));
await A.click('#prp-find');
check('one turned over, a computer nation (Bland met today), with its flag', await until(async () => !!(await A.$('.prd-card.prd-npc .prd-nm')), 15000)
  && /A computer nation of/.test(await text(A, '.prd-card .prd-rg')) && !!(await A.$('.prd-card .prd-ban svg')), await text(A, '.prd'));
const nm1 = await text(A, '.prd-card .prd-nm');
await A.waitForTimeout(2800);
await shot(A, 'draw');
await A.click('.prd-card [data-prp="swap"]');
check('the free swap: another one turned over, the first one greyed in the fan', await until(async () => !!(await A.$('.prd-f.out .prd-sw')) && (await text(A, '.prd-card .prd-nm')) !== nm1, 15000)
  && !(await A.$('[data-prp="swap"]')) && /Your free swap is used/.test(await text(A, '.prd-card')), await text(A, '.prd'));
const nm2 = await text(A, '.prd-card .prd-nm');
await A.waitForTimeout(2200);
await shot(A, 'swap');
await fresh(A);
check('a reload keeps the draw: the same nation, the swap used', await until(async () => (await text(A, '.prd-card .prd-nm').catch(() => '')) === nm2, 15000) && !!(await A.$('.prd-f.out')) && !(await A.$('[data-prp="swap"]')), await text(A, '.prp-week'));
await A.click(`.prt-tc[data-k="${(await prp(A)).st.offer[0].k}"]`); await dealt(A);
check('over the hand: the nation met', /Against\s+/.test(await text(A, '.prd-strip')) && (await text(A, '.prd-strip')).includes(nm2), await text(A, '.prd-strip'));
await shot(A, 'strip');
await A.click('.prp-card[data-i="0"]'); await A.click('.prp-card[data-i="1"]');
check('Play against it', (await text(A, '.prp-say')).includes('against ' + nm2), await text(A, '.prp-say'));
await A.click('#prp-play');
check('the match is played against the nation turned over', await until(async () => { const mm = (await prp(A)).match; return !!mm && !!mm.B && mm.B.nm === nm2 && mm.npc === 1; }, 20000), (await prp(A)).msg);
await A.waitForTimeout(2500);
await shot(A, 'match-turning');
if (await A.$('[data-prp="skip"]')) await A.click('[data-prp="skip"]');
check('to the end: the medallion between the two, a pip for every card', await until(async () => /Par pari refertur/.test(await text(A, '#prp-match .prp-res')), 15000)
  && !!(await A.$('#prp-match .prp-x span')) && (await A.$$('#prp-match .prd-pip')).length === (await prp(A)).match.c.length, await text(A, '#prp-match'));
await shot(A, 'match2');

/* the Pot (docs/par-pari.md › The Pot): six wins in a row in it, cashed in from the panel; filled again, the next match
   fills it to the brim (paid with the match) or empties it */
const potSet = o => db.doc('ppLadder/' + uids[0]).set({ s: 120, g: 0, pt: 42, pn: 6, st: 6, lr: 0, mt: [], ...o }, { merge: true });
await potSet({});
await fresh(A);
check('the Pot: 42 of 50 Seals, almost full in its picture, the next win fills it', await until(async () => /42\s*of 50 Seals/.test(await text(A, '.prp-pot')), 15000) && !!(await A.$('.prp-pot .prp-pot-i[data-step="6"]')) && /Your next win fills it/.test(await text(A, '.prp-pot')), await text(A, '.prp-pot'));
const box = await A.$eval('.prp-pot', e => { const p = e.getBoundingClientRect(), i = e.querySelector('svg').getBoundingClientRect(); return { w: i.width, h: i.height, inside: i.left >= p.left && i.right <= p.right && i.top >= p.top && i.bottom <= p.bottom }; });
check('its picture stands inside the panel', box.inside && box.w >= 80 && box.h >= 60, JSON.stringify(box));
await shot(A, 'pot');
await A.click('.prp-pot [data-prp="cash"]');
check('Cash in: the Seals are the nation’s, the Pot is empty', await until(async () => { const me = ((await prp(A)).st || {}).me || {}; return me.s === 162 && me.pt === 0 && me.st === 6; }, 15000) && await until(async () => /Empty/.test(await text(A, '.prp-pot')) && !!(await A.$('.prp-pot .prp-pot-i[data-step="0"]')) && !(await A.$('.prp-pot [data-prp="cash"]')), 5000), await text(A, '.prp-pot'));
await shot(A, 'pot-empty');
await potSet({});
await fresh(A);
await choose(A, (await prp(A)).st.offer[0].k);
check('the nation drawn: the next win is the seventh in a row', /42/.test(await text(A, '.prp-pot')), await text(A, '.prp-week'));
await A.click('.prp-card[data-i="0"]'); await A.click('.prp-card[data-i="1"]'); await A.click('#prp-play');
await until(async () => !!(await A.$('#prp-match .prp-vs')), 20000);
if (await A.$('[data-prp="skip"]')) await A.click('[data-prp="skip"]');
await until(async () => /Par pari refertur/.test(await text(A, '#prp-match .prp-res')), 15000);
const mp = (await prp(A)).match, pr = await text(A, '#prp-match .prp-res');
check('won: overflowing, and paid; lost: emptied; drawn: left as it was', mp.win === 'a' ? /7 in a row: the Pot is full, and its 50 Seals are in that/.test(pr) && !!(await A.$('#prp-match .prp-pot-i[data-step="7"]')) && mp.A.d >= 50
  : mp.win === 'b' ? /The Pot is lost: 42 Seals were in it/.test(pr) && !!(await A.$('#prp-match .prp-pot-i[data-step="0"]')) : !/the Pot/i.test(pr), pr);
await A.waitForTimeout(1300);
await shot(A, 'pot-match-' + (mp.win || 'draw'));

/* a guest nation at 899 Seals, in a window as low as the player's of VIT-JJ6NG: its Pot is paid and takes it into Bronze. Until
   26 December 2026 a guest stopped there, and Cash in was refused */
{ const G = await player('g', { vp: { width: 1280, height: 559 } }), id = await open(G), VT = 3 * ppGroupSeals(K) - 1; await found(G, 'Gland'); /* the top of Vellum this season: 899 in the preseason */
  await until(async () => (await db.doc('nations/' + id).get()).exists, 20000);
  await db.doc('ppLadder/' + id).set({ gv: 1, s: VT, g: 2, top: 2, hi: VT, w: 40, l: 9, d: 0, st: 3, pt: 12, pn: 3, ss: K, gu: 1, nm: 'Gland', at: PP.START + H, mt: [] });
  await G.addLocatorHandler(G.locator('#prc-dlg.pru-bg'), async () => { await G.keyboard.press('Escape'); });
  await page(G);
  check('a guest nation at 899 Seals, still a guest', await until(async () => /Cash in 12 Seals/.test(await text(G, '.prp-pot [data-prp="cash"]')), 15000) && (await prp(G)).st.reg === false, await text(G, '.prp-me'));
  await G.click('.prp-pot [data-prp="cash"]');
  check('cashes in, and moves up into Bronze', await until(async () => { const me = ((await prp(G)).st || {}).me || {}; return me.s === VT + 12 && me.pt === 0 && me.gn === 'Bronze III'; }, 15000), JSON.stringify(((await prp(G)).st || {}).me).slice(0, 200) + (await prp(G)).msg);
  await shot(G, 'guest-bronze');
  await G.context().close(); }

/* the Card Studio: open to look at from Paper, kept from Vellum */
await fresh(A);
const back0 = await A.$eval('.prt-tc .prp-back', e => e.innerHTML).catch(() => '');
/* from Customise: its card there is locked before Vellum, and opens the Studio for a look all the same */
await nav(A, 'customise');
check('in Customise the Card Studio has a card, locked until Vellum', await until(async () => !!(await A.$('#cz-studios .cz-stc-cards.lk')), 10000));
const card0 = await A.$eval('.cz-stc-cards .cz-stc-cd', e => e.innerHTML).catch(() => '');
await A.click('#cz-studios .cz-stc-cards');
check('the Card Studio opens for a look, and says it is kept from Vellum', await until(async () => /opens when your nation reaches Vellum/.test(await text(A, '.prp-studio')), 10000), await text(A, '.prp-studio'));
{ const L = await A.$$eval('.prp-studio fieldset', l => l.map(f => ({ n: f.querySelector('legend').textContent, shop: f.classList.contains('prp-st-shop'), on: [...f.querySelectorAll('.prp-opt.on')].map(b => b.dataset.v), lock: f.querySelectorAll('.prp-opt.lock').length }))), K = L.filter(f => !f.shop), win = L.find(f => f.n === 'When you win');
  check('six kinds of piece, the classic ones chosen, and what plays when you win: nothing, the Club’s scene locked', K.length === 6 && K.every(f => f.on.length === 1) && K.reduce((n, f) => n + f.lock, 0) > 40 && !!win && win.on.join() === '' && win.on.length === 1 && win.lock >= 1, JSON.stringify(L)); }
/* Aland once reached Vellum */
await fetch(doc('ppLadder/' + uids[0]) + '?updateMask.fieldPaths=top', { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { top: { integerValue: '2' } } }) });
await fresh(A);
await A.click('[data-prp="studio"]');
await until(async () => !!(await A.$('.prp-studio')), 10000);
check('from Vellum, nothing locked at Vellum', !(await A.$('.prp-opt.lock[data-v="lattice"]')) && !!(await A.$('.prp-opt.lock[data-v="meander"]')));
await A.click('[data-prp="cd"][data-k="b"][data-v="lattice"]'); await A.click('[data-prp="cd"][data-k="t"][data-v="navy"]'); await A.click('[data-prp="cd"][data-k="f"][data-v="corners"]');
check('a design being tried says it is not saved', /Not saved yet/.test(await text(A, '.prp-st-acts')), await text(A, '.prp-st-acts'));
await A.click('[data-prp="cd-save"]');
check('saved with the server', await until(async () => (((await prp(A)).st || {}).me || {}).cd?.b === 'lattice' && /This is your design/.test(await text(A, '.prp-st-acts')), 10000), (await prp(A)).msg);
await shot(A, 'studio');
await A.click('.prp-st-head [data-prp="studio"]');
check('the themes face down wear its back', await until(async () => !!(await A.$('.prt-offer.prt-down')) && !!back0 && (await A.$eval('.prt-tc .prp-back', e => e.innerHTML).catch(() => back0)) !== back0, 10000));
await choose(A, (await prp(A)).st.offer[0].k);
check('the hand wears it', await until(async () => (await A.$$('.prp-hand .prp-card.prp-fr-corners')).length === PP.HAND, 10000));
await fresh(A);
check('and keeps it after a reload', (((await prp(A)).st || {}).me || {}).cd?.f === 'corners');
/* in Customise the card is open now and wears that back, also after a reload, before Par Pari has been opened; the desk counted the save */
check('a design saved is one more for the desk', (await A.evaluate(() => G.S.nation.tly.ppcd)) === 1, await A.evaluate(() => G.S.nation.tly.ppcd));
await fresh(A, false); await nav(A, 'customise');
check('the card in Customise is open and wears the nation’s own back', !!card0 && await until(async () => !!(await A.$('#cz-studios .cz-stc-cards:not(.lk)')) && (await A.$eval('.cz-stc-cards .cz-stc-cd', e => e.innerHTML)) !== card0, 15000));
await shot(A, 'studio-card');
await A.click('#cz-studios .cz-stc-flag'); await until(async () => !!(await A.$('#fg-st .cst-swsel option[value="cards"]')), 10000);
await A.selectOption('#fg-st .cst-swsel', 'cards');
check('the other Studios’ menu opens it, and the Flag Studio is shut', await until(async () => !!(await A.$('.prp-studio')) && !(await A.isVisible('#fg-st')), 15000));
await fresh(A);

/* the Season I crates: Season I has begun, and Aland stood in Bronze in a match of it (c1 3). The crates of
   Parchment, Vellum and Bronze are ready; the Tessera opened shows its pieces, and the save keeps it */
const ladderSet = (uid, f) => fetch(doc('ppLadder/' + uid) + '?' + Object.keys(f).map(k => 'updateMask.fieldPaths=' + k).join('&'), { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, { integerValue: String(v) }])) }) });
/* the nation as saved: its text, or the text deflated (z), as the game saves it */
const saved = async uid => { const r = await (await fetch(doc('nations/' + uid), { headers: { authorization: 'Bearer owner' } })).json(), f = r.fields || {};
  try { return JSON.parse(f.j ? f.j.stringValue : inflateRawSync(Buffer.from(f.z.bytesValue, 'base64')).toString('utf8')); } catch (e) { return {}; } };
const crates = p => p.$$eval('.prc-row .prc-cr', l => l.map(e => /prc-open/.test(e.className) ? 'open' : /prc-ready/.test(e.className) ? 'ready' : 'shut').join());
/* a reward at every rank-up (docs/par-pari.md › A reward at every rank-up), still in the preseason: Bronze II reached, the
   pop-up says so, the save keeps it, and back in Parchment nothing is lost */
if (ppSeason(Math.max(T, Date.now())) === 0) {
  await ladderSet(uids[0], { s: 1010, hi: 1010, g: 3, top: 3 });
  /* this browser's copy one save behind the server's, as a page left while saving leaves it: the save replaces the copy at
     the page's first read, and the ranks must not go with it (CI, 23 Dec 2026) */
  await A.evaluate(() => { const k = Object.keys(localStorage).find(x => x.startsWith('statehood.nation.v1')), n = JSON.parse(localStorage.getItem(k)); n._rev -= 1; n._dirty = true; localStorage.setItem(k, JSON.stringify(n)); });
  await fresh(A);
  check('ranks reached: the pop-up opens with the rewards', await until(async () => /Bronze II/.test(await text(A, '#prc-dlg.pru-bg')) && /yours for good/.test(await text(A, '#prc-dlg')) && /Scratched on a Wall/.test(await text(A, '#prc-dlg')), 15000), await text(A, '#prc-dlg'));
  await A.waitForTimeout(2200);
  await shot(A, 'rank-up');
  await A.keyboard.press('Escape');
  check('ten of the eighteen are the nation’s on the page', await until(async () => (await A.$$('.pru-road .pru-got')).length === 10, 5000), await text(A, '.pru-road'));
  await A.evaluate(() => { const n = G.clone(G.S.nation); n.cz = Object.assign({}, n.cz || {}, { t: 't-recruit' }); G.commit(n); });
  check('the save keeps the ranks and wears one of the pieces', await until(async () => { const n = await saved(uids[0]); return (n.pprk || [])[0] === 10 && n.cz?.t === 't-recruit' && ['sh-wicker', 'm-graffiti'].every(id => (n.cz?.u || []).includes(id)); }, 30000), JSON.stringify((await saved(uids[0])).pprk));
  await ladderSet(uids[0], { s: 330, g: 1 });
  await fresh(A);
  check('back in Parchment, nothing is lost and nothing pops up', await until(async () => (await A.$$('.pru-road .pru-got')).length === 10, 15000) && !(await A.$('#prc-dlg')) && (await saved(uids[0])).pprk[0] === 10, await text(A, '.pru-road'));
}
/* a ready crate bobs, so it never stands still: pressed by force, once it is on screen and drawn, as a player would. Crates
   off screen are not drawn (content-visibility), and a press in the same instant as the jump to them met the empty part */
const crateClick = async g => { await A.$eval(`.prc-box[data-g="${g}"]`, e => e.scrollIntoView({ block: 'center' })); await A.evaluate(() => new Promise(r => requestAnimationFrame(() => setTimeout(r, 50)))); await A.click(`.prc-box[data-g="${g}"]`, { force: true }); };
await clockTo(Math.max(PP.S1 + 2 * H, Date.now()));
await fresh(A);
if (!K) { /* placed again, on the longer ladder of Season I */
  check('Season I: a rank takes 150 Seals', await until(async () => /150 to Paper II/.test(await text(A, '.prp-seals')), 15000), await text(A, '.prp-me')); await shot(A, 'season-one'); }
await ladderSet(uids[0], { c1: 3, top: 3 });
await fresh(A);
check('Season I: the crates of the three groups reached are ready, the rest shut', await until(async () => await crates(A) === 'ready,ready,ready,shut,shut,shut,shut', 15000), await crates(A));
await crateClick(1);
check('the Tessera opens, with its four pieces', await until(async () => /The Tessera/.test(await text(A, '#prc-h')) && (await A.$$('#prc-dlg .prc-got li')).length === 4, 10000), await text(A, '#prc-dlg'));
await A.waitForTimeout(2600); /* the lid, the light and the pieces coming out */
await shot(A, 'crate');
await A.click('[data-prp="crate-x"]');
check('opened, it shows open on the page', await until(async () => await crates(A) === 'open,ready,ready,shut,shut,shut,shut', 5000), await crates(A));
/* Aland wears one of the pieces (the epithet), so its record lists what it holds (cz.u, written once a nation customises) */
await A.evaluate(() => { const n = G.clone(G.S.nation); n.cz = Object.assign({}, n.cz || {}, { t: 't-spectator' }); G.commit(n); });
check('and the save keeps it, with its pieces', await until(async () => { const n = await saved(uids[0]); return n.ppc === 1 && n.cz?.t === 't-spectator' && ['t-spectator', 'ps-tessera', 'lp-i-libellus', 'a-sand'].every(id => (n.cz?.u || []).includes(id)); }, 30000),
  JSON.stringify((({ ppc, cz }) => ({ ppc, t: cz?.t, u: (cz?.u || []).filter(id => /^(t-spectator|ps-tessera|lp-i-libellus|a-sand)$/.test(id)) }))(await saved(uids[0]))));
/* Porphyry in Season I: the Victor's crate, its pieces, the laurel and the Victor's pieces in the Card Studio */
await ladderSet(uids[0], { gv: 1, c1: 7, top: 7 });
await fresh(A);
await until(async () => await crates(A) === 'open,ready,ready,ready,ready,ready,ready', 15000);
await crateClick(7);
check('the Victor’s crate: its six pieces, and the Victor’s own', await until(async () => /The Victor/.test(await text(A, '#prc-h')) && /And the Victor’s own/.test(await text(A, '#prc-dlg')) && /Victor of the First Games/.test(await text(A, '#prc-dlg .prc-victor')), 10000), await text(A, '#prc-dlg'));
await A.waitForTimeout(2600);
await shot(A, 'victor');
await A.click('[data-prp="crate-studio"]');
check('the Card Studio keeps the Colosseum for the Victor', await until(async () => !!(await A.$('.prp-opt[data-k="b"][data-v="arena"]')) && !(await A.$('.prp-opt.lock[data-k="b"][data-v="arena"]')), 10000));
check('the save keeps the Victor’s crate too, its pieces and the first crate’s', await until(async () => { const n = await saved(uids[0]); return n.ppc === 65 && ['pn-colosseum', 't-victor', 't-spectator'].every(id => (n.cz?.u || []).includes(id)); }, 30000),
  JSON.stringify((({ ppc, cz }) => ({ ppc, u: (cz?.u || []).length }))(await saved(uids[0]))));
/* the awards of the Porphyry ladder (docs/par-pari.md › The Porphyry awards): Aland stands on that ladder and has finished
   first in the season before. The goods, iron and timber are added once, and the free pack is chosen in the Shop */
await db.doc('authConfig/paddle').set({ env: 'fake', apiKey: 'pdl_sdbx_apikey_e2e', webhookSecret: 'pdl_ntfset_e2e', clientToken: 'test_e2e', prices: Object.fromEntries(Object.keys(CATALOGUE.products).map(p => [p, 'pri_' + p.padEnd(12, '0')])) });
await db.doc('shopPrize/' + uids[0]).set({ pk: { ['pp-' + K]: { at: Date.now() } } }); await db.doc('shop/' + uids[0]).set({ pw: 1 }, { merge: true });
const st0 = await A.evaluate(() => ({ ...G.S.nation.stock }));
await db.doc('ppLadder/' + uids[0]).set({ s: 3400, g: 7, hi: 3400, w: 30, aw: { [K]: 1 } }, { merge: true });
await fresh(A);
check('first on the Porphyry ladder: 250 goods, 100 iron and 100 timber are added and saved', await until(async () => { const n = await saved(uids[0]); return (n.ppaw || []).join() === K + '/1' && n.stock.goods >= st0.goods + 250 && n.stock.iron >= st0.iron + 100 && n.stock.timber >= st0.timber + 100; }, 30000),
  JSON.stringify([st0, await saved(uids[0]).then(n => [n.ppaw, n.stock])]));
const stock1 = (await saved(uids[0])).stock.goods; await fresh(A); await sleep(1500);
check('once only', (await A.evaluate(() => G.S.nation.stock.goods)) < stock1 + 200, String(stock1));
check('the page says a free pack is waiting', await until(async () => /Your award is waiting/.test(await text(A, '.ppa-due')), 15000), await text(A, '.prp-me'));
await A.click('[data-prp="ladder"]');
check('beside Aland’s place: four tiny icons', await until(async () => (await A.$$('.prl-r.me .prb-n + .ppa-aw .r-ic svg')).length === 4, 15000), await text(A, '.prb-boards'));
await A.hover('.prl-r.me .ppa-aw');
check('and what they are, on hover', await until(async () => /1st place in Porphyry: 250 goods, 100 iron, 100 timber and a free pack from the Shop\./.test(await text(A, '#vtip')) && await A.$eval('#vtip', e => !e.hidden), 5000), await text(A, '#vtip'));
if (process.env.PP_SHOTS) await A.screenshot({ path: `${process.env.PP_SHOTS}/porphyry-hover.png` });
await A.click('.ppa summary');
check('the line over the ladder opens every award, and what Aland’s place would win', await until(async () => (await A.$$('.ppa[open] .ppa-c')).length === 5 && /You are 1st now: that wins 250 goods, 100 iron, 100 timber and a free pack from the Shop/.test(await text(A, '.ppa-you')), 15000), await text(A, '.prb-boards'));
await looks(A, 'porphyry-awards');
await A.click('[data-prp="boards"]'); await A.click('.ppa-due [data-act="ppa-shop"]');
check('in the Shop: the award over the packs, and Take it free on them', await until(async () => /Choose one pack, free/.test(await text(A, '.ppa-banner')) && !!(await A.$('.ppa-take[data-p="sagapack"]')) && !(await A.$('.ppa-take[data-p="founder"],.ppa-take[data-p="signpack"]')), 20000), await text(A, '.ppa-banner'));
await looks(A, 'porphyry-shop');
await A.click('.ppa-take[data-p="sagapack"]');
await until(async () => !!(await A.$('#ppat-ok')), 5000); await looks(A, 'porphyry-choose'); await A.click('#ppat-ok');
check('chosen: the pack is Aland’s for good, and there is no other to choose', await until(async () => /The Saga Pack is yours/.test(await text(A, '#ppat')), 20000) && await until(async () => { const s = (await db.doc('shop/' + uids[0]).get()).data(); return !!s.owns.sagapack && s.pw === undefined; }, 10000), await text(A, '#ppat'));
await A.click('#ppat-no');
check('the banner is gone', await until(async () => !(await A.$('.ppa-banner')) && !(await A.$('.ppa-take')), 10000));
/* the staff portal's Par Pari page (docs/par-pari.md › Par Pari in the staff portal): an admin opens Numbers › Par Pari;
   the matches played so far are counted, today's among them */
await setClaims(uids[0], { admin: true });
await A.reload(); await ready(A);
await A.evaluate(() => { location.hash = '#admin-parpari'; });
check('the staff portal’s Par Pari page: today, the pace, the days, the groups, the themes', await until(async () => !!(await A.$('.adm-nav [data-v="admin-parpari"][aria-current="page"]'))
  && /The pace of the Seals/.test(await text(A, '.adm')) && (await A.$$('.pphe-days tbody tr')).length >= 1 && (await A.$$('.pphe-groups tbody tr')).length === 8, 30000), await text(A, '.adm'));
/* the clock stands in Season I by now, weeks after the matches: the counting has begun with them, and the matches
   read once (bf) include them */
check('and it counts the matches played', await until(async () => await A.evaluate(() => { const D = window.EDICTUM_PROBE.ppHealth.PPHA.d; return !!D && D.from > 0 && D.bf && D.bf.n >= 1 && D.days.length === 14; }), 10000),
  JSON.stringify(await A.evaluate(() => { const D = window.EDICTUM_PROBE.ppHealth.PPHA.d; return D && { from: D.from, bf: D.bf, days: D.days.length }; })));
await shot(A, 'admin-parpari');
await sleep(200);
await finish();
