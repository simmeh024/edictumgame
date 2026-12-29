// The Assembly in five tabs (emulators): the vote with its chamber, a reason beside a vote and an abstention shown as
// one; the tabs in the address and on the arrow keys; the debate the Assembly opens on the Community Board; the rulebook,
// a resolution in it bound to a member's nation and a repeal proposed from it; the result card of a closed count; the
// Records tab's attendance, Book of Resolutions and voting record, also on the nation page; a commendation tabled
// from the form and a passed one's laurel; an absent member, who keeps its seat but not the chair; and a member's
// Chancery seal beside its name at the vote, in the Book, among the endorsements and on a treaty.
import { createRequire } from 'node:module';
import { check, finish, until, sleep, player, open, ready, ownSave, found, nav, text, clearEmulators, register, OUT, PROJECT, dpTab } from './lib.mjs';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
initializeApp({ projectId: PROJECT });
const db = getFirestore(), DAY = 86400000;
const shot = (p, name) => p.screenshot({ path: OUT + '/assembly-' + name + '.png', fullPage: true }).catch(() => {});
const shown = (p, sel) => p.locator(sel).first().isVisible().catch(() => false);
const tab = p => p.evaluate(() => document.getElementById('asmx')?.dataset.tab || '');
const refresh = p => p.evaluate(() => window.dispatchEvent(new Event('edictum:linked')));
await clearEmulators();

const A = await player('asm-a', { vp: { width: 1366, height: 900 } }), B = await player('asm-b', { vp: { width: 1366, height: 900 } });
const ua = await open(A); await found(A, 'Aldmere');
const ub = await open(B); await found(B, 'Brackwater');
await register(A, { old: true }); await register(B, { old: true });
const reg = await A.evaluate(() => G.ASMX().REG.id), now = Date.now(), c = Math.floor((now - Date.UTC(2026, 0, 5)) / (3 * DAY)), t0 = Date.UTC(2026, 0, 5) + c * 3 * DAY;

/* the count before this one, closed and passed, keeping the rulebook; its page in the Book with both votes */
const entry = { k: 'test~hen', c: c - 1, ti: 'The Happy Hen Convention', tx: 'Cages are banned, and every hen may roam.', cat: 'animals', g: 0, by: ub, bn: 'Brackwater' };
const root = db.doc('assemblyRegions/' + reg), closed = { ...entry, w: 's', lt: t0 - 2 * DAY, y: 2, n: 1, ok: 1, f: t0 + 1000, r: reg };
await root.collection('cycles').doc(String(c - 1)).set({ ...closed, bk: [entry] });
await root.collection('asmBook').doc(String(c - 1)).set({ ...closed, vm: { [ua]: 1, [ub]: -1 }, vx: { [ua]: 'Free the hens.' }, nv: {}, vu: [ua, ub] });
await root.set({ at: Date.now() }, { merge: true });
for (const p of [A, B]) { await p.reload(); await ready(p); await p.waitForSelector('.layout'); await until(() => p.evaluate(() => G.S.civic?.account.kind === 'registered'), 15000); }

/* ── 1. the tabs, the vote and the chamber ── */
await nav(A, 'assembly'); await A.waitForSelector('#asmx');
check('the Assembly page has six tabs', JSON.stringify(await A.$$eval('.asmx-tab', b => b.map(x => x.childNodes[0].textContent.trim()))) === JSON.stringify(['The vote', 'The chair', 'Proposals', 'Members', 'Rulebook', 'Records']));
check('it opens on the vote, one pane at a time', await tab(A) === 'vote' && await until(() => shown(A, '#asmx-p-vote .asm-vote')) && !await shown(A, '#asmx-p-prop .asm-qs'));
check('the vote tab has a dot while this member has not voted', !!await A.$('#asmx-tab-vote .gv-dot'));
check('the chamber draws a seat for every member of the count', await until(async () => { const n = await A.$$eval('#asmx-p-vote .asm-ch [data-seat]', x => x.length); return n > 0 && n === await A.evaluate(() => G.S.civic.V.rows.length); }));
check('the region’s name stands over the chamber, and the Delegate’s rostrum is in it', /Assembly/.test(await text(A, '#asmx-p-vote .asm-ch-reg')) && !!await A.$('#asmx-p-vote .asm-ch .asm-ros'));
/* a seat pointed at shows its card; the key shows one group alone; a click finds the seat in the list below */
{
  const seat = A.locator('#asmx-p-vote .asm-seats .asm-seat').first(), sid = await seat.getAttribute('data-seat'), nm = ((await seat.getAttribute('aria-label')) || '').split(':')[0];
  await seat.hover();
  check('a seat pointed at shows its card, with the nation’s name', await until(async () => nm && (await text(A, '#asmx-p-vote .asm-sc')).includes(nm)));
  await A.mouse.move(4, 4);
  check('and the card goes when the pointer leaves', await until(async () => !await A.$('#asmx-p-vote .asm-sc')));
  await A.click('#asmx-p-vote .asm-kb[data-g="u"]');
  check('the key shows the seats still to vote alone', await A.$eval('#asmx-p-vote .asm-ch', f => f.dataset.hl) === 'u' && await A.getAttribute('#asmx-p-vote .asm-kb[data-g="u"]', 'aria-pressed') === 'true');
  await A.click('#asmx-p-vote .asm-kb[data-g="u"]');
  check('and every seat again on a second press', await A.$eval('#asmx-p-vote .asm-ch', f => f.dataset.hl) === '');
  await seat.click();
  check('a seat clicked is found in the list below', await until(() => A.evaluate(id => { const li = document.querySelector(`#asmx-p-vote .asm-vl li[data-seat="${CSS.escape(id)}"]`); return !!li && document.activeElement === li; }, sid)));
  await A.mouse.move(4, 4);
}
check('the resolution at the vote has its debate on the Community Board', await until(() => shown(A, '#asmx-p-vote .asm-deb a[data-act="cba-open"]')));
await shot(A, 'vote');

/* ── 2. a reason beside a vote; an abstention shown as one ── */
await A.fill('#asm-why', 'For the ducks, who cannot vote.');
await A.click('#asmx-p-vote [data-act="asm-vote"][data-v="1"]');
check('a vote goes in with its reason', await until(() => A.evaluate(() => G.S.civic?.own.v.some(v => v.v === 1 && v.x === 'For the ducks, who cannot vote.'))));
check('the reason shows beside the vote, and the dot is gone', await until(async () => /For the ducks/.test(await text(A, '#asmx-p-vote .asm-vl .asm-vx'))) && !await A.$('#asmx-tab-vote .gv-dot'));
await A.fill('#asm-why', 'For the geese as well.'); await A.click('[data-act="asm-why-save"]');
check('a reason can be changed, the vote standing', await until(() => A.evaluate(() => G.S.civic?.own.v.some(v => v.v === 1 && v.x === 'For the geese as well.'))));
await nav(B, 'assembly'); await B.waitForSelector('#asmx-p-vote [data-act="asm-vote"][data-v="0"]');
check('before voting, no vote button is pressed (abstain included)', (await B.$$eval('#asmx-p-vote [data-act="asm-vote"]', b => b.filter(x => x.getAttribute('aria-pressed') === 'true').length)) === 0);
const seatB = await until(() => B.evaluate(() => { const b = document.querySelector('#asmx-p-vote [data-act="asm-vote"][data-v="0"]'); return !!b && !b.disabled; }), 20000);
check('Brackwater holds a seat', seatB, seatB ? '' : JSON.stringify(await B.evaluate(id => ({ reg: G.S.nation.reg, acct: G.S.civic?.account, rec: G.S.civic?.recs.find(r => r.id === id)?.n, now: Date.now(), founded: G.S.nation.founded, mvAt: G.S.nation.mvAt }), ub)).slice(0, 900));
await B.click('#asmx-p-vote [data-act="asm-vote"][data-v="0"]');
check('an abstention is pressed as one', await until(async () => await B.getAttribute('#asmx-p-vote [data-act="asm-vote"][data-v="0"]', 'aria-pressed') === 'true'));
await refresh(A);
check('and others see it as an abstention, not as no vote yet', await until(async () => { const t = await A.$$eval('#asmx-p-vote .asm-vl li', li => li.filter(x => x.textContent.includes('Brackwater')).map(x => x.textContent).join('')); return /Abstains/.test(t) && !/Not yet/.test(t); }, 15000));

/* ── 2b. Brackwater shows its silver Chancery seal (finery/, as the server writes it): Aldmere sees it beside the name,
   at the vote by its abstention, and none beside a computer nation ── */
await db.doc('finery/' + ub).set({ reg, cl: { s: 'csl-silver', u: Date.now() + 30 * DAY, m: 7, f: [] } }, { merge: true });
const sealAt = (p, sel, name) => p.evaluate(([sel, name]) => { G.render(); return [...document.querySelectorAll(sel)].some(x => x.textContent.includes(name) && !!x.querySelector('.club-seal[data-seal="silver"]')); }, [sel, name]);
check('a member’s seal shows beside its name at the vote', await until(() => sealAt(A, '#asmx-p-vote .asm-vl li', 'Brackwater'), 15000));
check('and no seal beside a computer nation there, or beside Aldmere, which shows none', await A.evaluate(() => [...document.querySelectorAll('#asmx-p-vote .asm-vl li')].every(li => li.textContent.includes('Brackwater') || !li.querySelector('.club-seal'))));

/* ── 3. the tabs in the address and on the arrow keys ── */
await A.click('#asmx-tab-prop');
check('a tab shows its pane, and the address says which', await tab(A) === 'prop' && await A.evaluate(() => location.hash) === '#assembly/prop' && await shown(A, '#asm-form'));
await A.focus('#asmx-tab-prop'); await A.keyboard.press('ArrowRight');
check('the arrow keys move along the tabs', await tab(A) === 'mem' && await A.evaluate(() => document.activeElement?.id) === 'asmx-tab-mem');
await A.goto(A.url().split('#')[0] + '#assembly/book'); await ready(A); await A.waitForSelector('#asmx');
check('an address with a tab opens on it', await until(async () => await tab(A) === 'book'));

/* ── 4. the rulebook: the resolution in force binds the member; its repeal ── */
check('the Rulebook lists the resolution in force', await until(async () => /The Happy Hen Convention/.test(await text(A, '#asmx-p-book')) && /1 of at most 5/.test(await text(A, '#asmx-p-book')), 15000));
check('a member follows it: bound to its nation once, with what it did kept to lift it again', await until(async () => {
  await A.evaluate(() => G.commit(G.clone(G.S.nation)));
  return A.evaluate(() => { const f = (G.S.nation.asm.f || []).filter(x => x.k === 'test~hen'); return f.length === 1 && !!f[0].ds && Object.keys(f[0].ds).length > 0; });
}, 20000));
check('the Rulebook says since when', await until(async () => /Aldmere has followed it since/.test(await text(A, '#asmx-p-book'))));
/* bound once for good: more saves, and a reload from the saved record, apply it no again */
const bound = await A.evaluate(() => G.S.nation.asm.f.find(x => x.k === 'test~hen').t);
for (let i = 0; i < 3; i++) { await A.evaluate(() => G.commit(G.clone(G.S.nation))); await sleep(400); }
await sleep(4000); await A.reload(); await ready(A); await A.waitForSelector('.layout'); await ownSave(A);
await until(() => A.evaluate(() => G.S.civic?.account.kind === 'registered'), 15000); await A.evaluate(() => G.commit(G.clone(G.S.nation)));
check('it stays bound once, through more saves and a reload', await A.evaluate(t => { const f = (G.S.nation.asm.f || []).filter(x => x.k === 'test~hen'); return f.length === 1 && f[0].t === t; }, bound), JSON.stringify(await A.evaluate(() => G.S.nation.asm.f)));
await nav(A, 'assembly'); await A.click('#asmx-tab-book');
await shot(A, 'rulebook');
await A.click('#asmx-p-book [data-act="asm-repeal"][data-k="test~hen"]');
check('proposing its repeal opens the Proposals tab with the repeal begun', await tab(A) === 'prop' && await shown(A, '.asm-rpf') && (await A.inputValue('#asm-ti')).startsWith('Repeal of'));
await A.fill('#asm-tx', 'The hens have all gone home.'); await A.click('.asm-rpf [type="submit"]');
check('the repeal is tabled, naming its resolution, in its category', await until(() => A.evaluate(() => G.S.civic?.own.p?.rp === 'test~hen' && G.S.civic.own.p.c === 'animals')));
check('it waits in the queue as a repeal', await until(async () => /Repeal/.test(await text(A, '#asmx-p-prop .asm-q')) && /Repeals “The Happy Hen Convention”/.test(await text(A, '#asmx-p-prop .asm-q'))));
check('and the Rulebook marks its resolution', await until(async () => /Repeal proposed/.test(await text(A, '#asmx-p-book')) && !await A.$('#asmx-p-book [data-act="asm-repeal"]')));

/* ── 5. the result card of a closed count ── */
await A.evaluate(c => { const X = G.ASMX(), n = G.S.nation; n.asm.h = (n.asm.h || []).filter(h => h.c !== c).concat([{ c, r: X.REG.id, k: 'test~hen', ti: 'The Happy Hen Convention', cat: 'animals', g: 0, by: 'x', bn: 'Brackwater', y: 2, n: 1, ok: 1, f: Date.now(), at: Date.now(), m: 1, mv: 1, dx: [['env', 40, 41.2], ['happy', 50, 51]] }]); X.ASMX.tab = 'vote'; G.render(); }, c - 1);
check('a closed count has its result card: the count, the stamp, your vote and what changed', await until(async () => { const t = await text(A, '.asm-cer'); return /Resolution No\./.test(t) && /Passed/.test(t) && /You voted for/.test(t) && /40 → 41\.2/.test(t); }));
await shot(A, 'result-card');
await A.click('[data-act="asm-cer-ok"]');
check('Done puts it away, and it stays away', !await A.$('.asm-cer') && await A.evaluate(() => { G.render(); return !document.querySelector('.asm-cer'); }));

/* ── 6. the records: attendance, the Book of Resolutions and the voting record ── */
await A.click('#asmx-tab-rec');
check('the Book of Resolutions lists the closed count from the server', await until(async () => /The Happy Hen Convention/.test(await text(A, '#asmx-p-rec .asm-hist')) && /Passed/.test(await text(A, '#asmx-p-rec .asm-hist')), 15000));
await A.click('#asmx-p-rec .asm-hv summary');
check('with how each member voted and the reasons they gave', /Free the hens/.test(await text(A, '#asmx-p-rec .asm-hv')) && /Brackwater/.test(await text(A, '#asmx-p-rec .asm-hv')));
check('and the seal beside Brackwater’s name in it', await A.evaluate(() => !!document.querySelector('#asmx-p-rec .asm-hv .club-seal[data-seal="silver"]')));
check('the voting record, and attendance in three figures', /1 for, 0 against/.test(await text(A, '#asmx-p-rec .asm-rec')) && await A.$$eval('#asmx-p-rec .asm-figs .fig', f => f.length) === 3);
await shot(A, 'records');
await nav(A, 'nation'); await A.click('#nv-tab-laws');
check('the nation page (its Laws tab) shows its voting record', await until(async () => /Your last count: 1 for/.test(await text(A, '.asm-nsec'))));

/* ── 6b. commendations and condemnations: naming a nation in the form, the proposal in the queue, and a passed
   commendation marking its nation: the Rulebook tab, the nation page, its cities' mood and the Trade page ── */
await nav(B, 'assembly'); await B.click('#asmx-tab-prop'); await B.waitForSelector('#asm-cat');
await B.selectOption('#asm-cat', 'condemn');
check('choosing a condemnation swaps the strength for the nation to name', await until(() => shown(B, '#asm-tg')) && !await B.$('[data-act="asm-g"]') && /The nation to condemn/.test(await text(B, '#asm-form')));
check('a nation in its first fortnight is listed but cannot be condemned', await B.$eval(`#asm-tg option[value="${ua}"]`, o => o.disabled && /first fortnight/.test(o.textContent)));
check('computer nations can be named too', await B.$$eval('#asm-tg optgroup[label="Computer nations"] option', o => o.length > 0 && o.every(x => !x.disabled)));
await B.selectOption('#asm-cat', 'commend');
check('a newcomer may be commended', await until(() => B.$eval(`#asm-tg option[value="${ua}"]`, o => !o.disabled).catch(() => false)));
await B.selectOption('#asm-tg', ua);
check('the box says what a commendation does to the nation named', await until(async () => /\+5 mood in each of its cities/.test(await text(B, '#asm-fx-prev')) && /never enters the rulebook/.test(await text(B, '#asm-fx-prev'))));
await B.click('[data-act="asm-idea"]');
check('borrowing an idea writes the nation’s name into it', await until(async () => /Aldmere/.test(await B.inputValue('#asm-ti') + ' ' + await B.inputValue('#asm-tx'))));
await B.click('#asm-form [type="submit"]');
check('the commendation is tabled, naming Aldmere', await until(() => B.evaluate(id => G.S.civic?.own.p?.c === 'commend' && G.S.civic.own.p.tg === id && G.S.civic.own.p.tn === 'Aldmere', ua)));
check('it waits in the queue as a commendation of Aldmere', await until(async () => { const t = await text(B, '#asmx-p-prop .asm-q'); return /Commendation/i.test(t) && /Names Aldmere/.test(t); }));
await shot(B, 'commend-queue');

/* a commendation of Aldmere passed two counts ago: its laurel runs for seven days from that close */
await root.collection('cycles').doc(String(c - 2)).set({ c: c - 2, k: 'test~laurel', ti: 'Laurels for Aldmere', tx: 'For its hens.', cat: 'commend', g: 0, by: ub, bn: 'Brackwater', w: 's', lt: t0 - 5 * DAY, y: 2, n: 0, ok: 1, f: t0 - 3 * DAY + 1000, r: reg, tg: ua, tn: 'Aldmere' });
await root.set({ at: Date.now() }, { merge: true });
await refresh(A);
check('the server sends the laurel with the counts', await until(() => A.evaluate(() => G.S.civic?.locks.some(L => L.k === 'test~laurel')), 15000));
await nav(A, 'assembly'); await A.click('#asmx-tab-book');
check('the Rulebook tab lists Aldmere under laurels and censures, not in the rulebook', await until(async () => /Laurels and censures/.test(await text(A, '#asmx-p-book')) && /Aldmere · commended until/.test(await text(A, '#asmx-p-book .asm-mkl')) && /1 of at most 5/.test(await text(A, '#asmx-p-book'))));
await shot(A, 'laurels');
check('each of Aldmere’s cities is in better spirits for it', await until(() => A.evaluate(() => { const cs = G.CX.cityState(G.territory()), mine = cs.all.filter(ct => ct.fid === G.S.uid && !ct.npc); return mine.length > 0 && mine.every(ct => G.CX.mood(ct, Date.now()).parts.some(([d, t]) => d === 5 && /laurel/.test(t))); })));
await nav(A, 'nation'); await A.click('#nv-tab-laws');
check('the nation page (its Laws tab) wears the laurel', await until(async () => /Commended by the .+ Assembly/.test(await text(A, '.asm-nsec')) && /Laurels for Aldmere/.test(await text(A, '.asm-nsec'))));
await nav(A, 'trade');
check('the Trade page says computer nations ask less of it', await until(async () => /laurel: computer nations ask 10% less of you/.test(await text(A, '.main'))));
await refresh(B); await nav(B, 'assembly'); await B.click('#asmx-tab-book');
check('and Brackwater sees the same laurel', await until(async () => /Aldmere · commended until/.test(await text(B, '#asmx-p-book')), 15000));
/* the count now open turns out to condemn Brackwater: the vote card names it and its rule; Brackwater hears of it */
await root.collection('cycles').doc(String(c)).set({ cat: 'condemn', tg: ub, tn: 'Brackwater' }, { merge: true });
await root.set({ at: Date.now() }, { merge: true }); await refresh(A); await refresh(B);
await nav(A, 'assembly'); await A.click('#asmx-tab-vote');
check('a condemnation at the vote names its nation and needs two votes to one', await until(async () => { const t = await text(A, '#asmx-p-vote .asm-vote'); return /Condemnation/.test(t) && /Condemns\s*Brackwater/.test(t) && /two votes for every one against/.test(t) && /−3 mood in each of its cities/.test(t); }, 15000));
await shot(A, 'condemn-vote');
check('and the bell tells Brackwater', await until(() => B.evaluate(() => { const b = G.NEWS.bell(Date.now()); return [...b.pin, ...b.ev].some(x => /whether to condemn Brackwater/.test(x.txt)); }), 15000));

/* ── 6b. Assembly round three: help on the vote card, a vote from the Region page and the bell, the seat when its member
   does not vote, a decision for the region in the form, the region's identity, and the rulebook's total with its perk ── */
check('the vote card says what it means for this nation', await until(async () => /For Aldmere/.test(await text(A, '#asmx-p-vote .asm-you')) && /asks nothing of Aldmere/.test(await text(A, '#asmx-p-vote .asm-you'))));
check('and what the cabinet advises, with a button to vote that way', /Your cabinet advises/.test(await text(A, '#asmx-p-vote .asm-adv')) && !!await A.$('#asmx-p-vote [data-act="asm-vote-adv"]'));
check('the best reasons each way stand under the count', await until(async () => /The case for/.test(await text(A, '#asmx-p-vote .asm-cases')) && /For the geese as well/.test(await text(A, '#asmx-p-vote .asm-cases'))));
await shot(A, 'r3-vote-help');
await nav(B, 'assembly'); await B.click('#asmx-tab-vote');
check('Brackwater’s card says the condemnation names it', await until(async () => /It names Brackwater/.test(await text(B, '#asmx-p-vote .asm-you')), 15000));
check('and its minister advises against', await until(async () => /Against/.test(await text(B, '#asmx-p-vote .asm-adv b'))));
await nav(B, 'region');
check('the Region page has the vote, Brackwater’s abstention pressed', await until(async () => (await B.getAttribute('.asm-strip-region [data-act="asm-vote"][data-v="0"]', 'aria-pressed').catch(() => '')) === 'true', 15000));
await shot(B, 'r3-region-strip');
await B.click('.asm-strip-region [data-act="asm-vote"][data-v="-1"]');
check('a vote cast there counts', await until(() => B.evaluate(() => { const st = G.ASMX().asmState(); return !!G.S.civic?.own.v.some(v => v.c === st.c && v.v === -1); }), 15000));
check('and the bell offers the same vote', await B.evaluate(() => { G.S.notifOpen = true; G.render(); const ok = !!document.querySelector('.notif-pop .asm-strip [data-act="asm-vote"][data-v="-1"][aria-pressed="true"]'); G.S.notifOpen = false; G.render(); return ok; }));
await nav(A, 'nation');
check('the Nation page asks only while the seat has no vote', !await A.$('.asm-strip-home'));
/* the seat when its member does not vote */
await nav(B, 'assembly'); await B.click('#asmx-tab-mem'); await B.waitForSelector('#asm-sr');
await B.click('#asm-sr [data-act="asm-si"][data-k="env"][data-v="1"]');
await B.click('#asm-sr [data-act="asm-si"][data-k="condemn"][data-v="-1"]');
await B.click('#asm-sr [data-act="asm-si-save"]');
check('standing instructions are kept by the server', await until(() => B.evaluate(() => G.S.civic?.own.si?.env === 1 && G.S.civic.own.si.condemn === -1), 15000));
await B.selectOption('#asm-px', ua); await B.click('#asm-sr [data-act="asm-px-save"]');
check('a vote lent to Aldmere', await until(() => B.evaluate(id => G.S.civic?.own.px?.u === id, ua), 15000));
check('the panel says whom the seat follows', await until(async () => /Your seat follows\s*Aldmere/.test(await text(B, '#asm-sr'))));
await shot(B, 'r3-seat');
/* a decision for the region, from the form (Brackwater's commendation is cleared away first) */
{ const ref = root.collection('actors').doc(ub), rec = (await ref.get()).get('record'); delete rec.p; await ref.update({ record: rec }); }
await root.set({ at: Date.now() }, { merge: true }); await refresh(B);
await B.click('#asmx-tab-prop');
await until(() => shown(B, '#asm-cat'), 15000);
await B.selectOption('#asm-cat', 'regday');
check('a region day asks for the day and a month, not a strength', await until(() => shown(B, '#asm-dd')) && await shown(B, '#asm-dm') && !await B.$('#asm-form [data-act="asm-g"]'));
await B.fill('#asm-dd', '21'); await B.selectOption('#asm-dm', '3');
await B.fill('#asm-ti', 'Founders’ Day'); await B.fill('#asm-tx', 'A day for the whole region, with pie.');
check('the box says what it would decide', await until(async () => /21 March becomes the region’s day/.test(await text(B, '#asm-fx-prev'))));
await B.click('#asm-form button[type="submit"]');
check('the day is tabled for the region', await until(() => B.evaluate(() => G.S.civic?.own.p?.c === 'regday' && G.S.civic.own.p.dy?.m === 3 && G.S.civic.own.p.dy?.d === 21), 15000));
check('it waits in the queue as a decision for the region', await until(async () => /For the region/.test(await text(B, '#asmx-p-prop .asm-q')) && /21 March becomes the region’s day/.test(await text(B, '#asmx-p-prop .asm-q'))));
await shot(B, 'r3-region-day');
/* the region's identity as the server keeps it */
await db.doc('regionIdentity/' + reg).set({ mo: { x: 'Steady as the Hills', c: c - 3, by: ub, bn: 'Brackwater', t: t0 - 6 * DAY } });
await A.evaluate(() => G.ASM3().asmIdentLoad(true));
await nav(A, 'region');
check('the Region page shows the motto the Assembly chose', await until(async () => /Steady as the Hills/.test(await text(A, '.asm-rbox')), 15000));
/* the rulebook's total, and the perk of the resolution in force in each city */
await nav(A, 'assembly'); await A.click('#asmx-tab-book');
check('the Rulebook gives what the whole book gives a member, perks too', await until(async () => /The rulebook as a whole/.test(await text(A, '#asmx-p-book .asm-total')) && /mood in every city/.test(await text(A, '#asmx-p-book .asm-total'))));
check('and the region’s motto under “The region”', /Steady as the Hills/.test(await text(A, '#asmx-p-book .asm-ids')));
check('the hens’ perk: +1 mood in each of Aldmere’s cities', await until(() => A.evaluate(() => { const cs = G.CX.cityState(G.territory()), mine = cs.all.filter(ct => ct.fid === G.S.uid && !ct.npc); return mine.length > 0 && mine.every(ct => G.CX.mood(ct, Date.now()).parts.some(([d, t]) => d === 1 && /rulebook/.test(t))); })));
await shot(A, 'r3-book');

/* ── 7. the debate topic on the Community Board ── */
await nav(A, 'assembly'); await A.click('#asmx-tab-vote');
await A.click('#asmx-p-vote .asm-deb a');
check('the debate opens on the Community Board, signed by the Assembly’s clerk', await until(async () => /Clerk of the Assembly/.test(await text(A, '.main')) && /Resolution No\./.test(await text(A, '.main'))));
await shot(A, 'debate');

/* ── 8. an absent member keeps its seat, not the chair ── */
await nav(A, 'assembly'); await A.click('#asmx-tab-mem');
await A.click(`#asmx-p-mem [data-act="asm-end"][data-id="${ub}"]`);
check('an endorsement counts for Brackwater', await until(() => A.evaluate(id => G.S.civic?.info.some(([i, v]) => i === id && v.k >= 1), ub)));
check('the endorsements list shows Brackwater’s seal', await until(() => sealAt(A, '#asmx-p-mem .mem', 'Brackwater')));
/* the live seat lookup must cross the shim and callable entry gate, not a stand-in badge response */
const chair=await A.evaluate(()=>G.S.civic?.D?.id);
check('the endorsed region has a Delegate', chair===ua||chair===ub);
if(chair===ua||chair===ub){
  const speaker=chair===ua?A:B;
  await speaker.evaluate(async reg=>{const api=await window.claude.use('civic');await api.request({op:'rcPost',reg,x:'A note from the current Delegate.'});},reg);
  await A.click('.rgc-btn');await A.waitForSelector('#rgc-dock:not([hidden])');
  check('the current Delegate wears the seat in the real chat, through the protected callable',await until(()=>A.locator(`#rgc-list [data-chat-delegate="${chair}"] .chat-delegate`).first().isVisible().catch(()=>false),20000));
  await shot(A,'delegate-chat-seat');
  await A.click('#rgc-dock [data-rgc="close"]');
  /* ── 8a. the Delegate's powers: the letter of appointment, the order of the day, the cabinet (29 Nov 2026) ── */
  const other=chair===ua?B:A,oid=chair===ua?ub:ua;
  check('the new Delegate has had its letter of appointment',await until(()=>speaker.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('edictum.delappt.'))),20000));
  await nav(speaker,'assembly');await speaker.click('#asmx-tab-chair');
  check('the chair tab offers the Delegate the orders of the day',await until(async()=>(await speaker.$$('#asmx-p-chair [data-act="asm-order-ask"]')).length===5));
  await speaker.click('#asmx-p-chair [data-act="asm-order-ask"][data-k="markets"]');await speaker.click('#asmx-p-chair [data-act="asm-order"]');
  check('the order is given, for every member until the vote closes',await until(()=>speaker.evaluate(()=>G.S.civic?.od?.o==='markets'))&&await until(async()=>/By order of the Delegate/.test(await text(speaker,'#asmx-p-chair'))));
  await speaker.selectOption('#asm-post-h',oid);await speaker.click('#asmx-p-chair [data-act="asm-appoint"][data-p="h"]');
  check('the Delegate appoints a Herald',await until(()=>speaker.evaluate(id=>G.S.civic?.cab?.h===id,oid)));
  await shot(speaker,'chair');
  await refresh(other);await nav(other,'region');
  check('every member sees the order on the Region page',await until(async()=>/By order of the Delegate/.test(await text(other,'.main')),20000));
  await nav(other,'assembly');await other.click('#asmx-tab-chair');
  check('and the Herald may give up its post',await until(()=>shown(other,'#asmx-p-chair [data-act="asm-quitpost"]')));
}
await B.ctx.close();
await db.doc('nations/' + ub).update({ ts: Timestamp.fromMillis(Date.now() - 20 * DAY) });
await root.set({ at: Date.now() }, { merge: true });
await refresh(A);
check('absent for twenty days, it keeps its seat but cannot hold the chair', await until(() => A.evaluate(id => G.S.civic?.D?.id !== id && G.S.civic.info.some(([i, v]) => i === id && v.ab), ub), 15000));
check('the Members tab says why', await until(async () => /Absent/.test(await text(A, '#asmx-p-mem .asm-ends')) && /cannot hold the chair/.test(await text(A, '#asmx-p-mem .asm-ends'))));
await shot(A, 'members');

/* ── 8b. a treaty in force names the other side with its seal ── */
const tyId = 'nap_' + [ua, ub].sort().join('_');
await db.doc('treaties/' + tyId).set({ reg, k: 'nap', p: [ua, ub], a: ua, b: ub, st: 'active', t: Date.now() - DAY, at: Date.now() - DAY });
await nav(A, 'diplomacy'); await dpTab(A, 'treaties');
check('a treaty in force shows the other side’s seal', await until(() => sealAt(A, '.dpt-l .dpt-n', 'Brackwater'), 15000));
await shot(A, 'treaty-seal');
await nav(A, 'assembly'); await A.waitForSelector('#asmx');

/* ── 8c. the commendation of section 6b in Aldmere's own record, once it is old enough to have been there when that count
   closed (its game founded it a moment ago): counted at that save and not again at the next, also in the civic honours
   (VIT-E37OH) ── */
const laud = () => A.evaluate(() => ({ h: (G.S.nation.asm?.h || []).filter(h => h.k === 'test~laurel').length, t: G.S.nation.tly?.['asm:lau'] || 0, pts: window.EDICTUM_PROBE.NB().chParts(G.S.nation).find(q => q.k === 'lau').pts }));
await A.evaluate(d => { const n = G.clone(G.S.nation); n.founded -= d; n.asm = { ...n.asm, st: n.founded }; G.commit(n); }, 8 * DAY);
const l1 = await laud(); await A.evaluate(() => G.commit(G.clone(G.S.nation))); const l2 = await laud();
check('a commendation counts once in its nation’s tally and civic honours', l1.h === 1 && l1.t === 1 && l1.pts === 10 && l2.t === 1, JSON.stringify([l1, l2]));

/* ── 9. at phone width ── */
await A.setViewportSize({ width: 390, height: 844 });
for (const t of ['vote', 'prop', 'book', 'rec']) { await A.click('#asmx-tab-' + t); await shot(A, 'phone-' + t); }
check('at phone width the page does not scroll sideways', await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await finish();
