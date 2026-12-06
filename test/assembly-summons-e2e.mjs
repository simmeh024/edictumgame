// The Assembly's summons (emulators): a Guest Nation a day old, six decisions into its reign, finds the summons pinned on
// top of its desk; it cannot veto it; whichever of the three answers it gives (here the one that reads as a refusal), it
// joins; the ceremony opens with its seat lit and its letter of admission; Take your seat starts the tour of the
// Assembly, which ends once and is marked; the server seats the guest (joined, eligible, gu) and takes its vote; and the
// chair is not open to it.
import { check, finish, until, sleep, player, open, found, nav, text, clearEmulators, restGet, localNation, OUT, FS_HOST, PROJECT } from './lib.mjs';
const shot = (p, name, full = false) => p.screenshot({ path: OUT + '/summons-' + name + '.png', fullPage: full }).catch(() => {});
await clearEmulators();

const A = await player('asj-guest', { vp: { width: 1366, height: 900 } });
const uid = await open(A); await found(A, 'Asterlund');
const saved = async () => { if (!await until(async () => { const n = await localNation(A); return n?._rev > 0 && !n._dirty; }, 15000)) throw Error('Save did not settle'); };
await saved();
/* a day old: the guest's first save issues its recovery code (accountIdentity) first, then the founding is moved back */
await until(async () => (await restGet('nations/' + uid)).status === 200, 15000);
await until(async () => { const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/accountIdentity/${uid}`, { headers: { authorization: 'Bearer owner' } }); return r.status === 200 && (await r.json()).fields?.recoveryIssued?.booleanValue === true; }, 15000);
{ const n = await restGet('nations/' + uid), gen = Date.parse(n.body.createTime);
  await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/accountIdentity/${uid}?updateMask.fieldPaths=nationAt&updateMask.fieldPaths=nationGeneration`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { nationAt: { integerValue: String(Date.now() - 2 * 86400000) }, nationGeneration: { integerValue: String(gen) } } }) }); }
await A.evaluate(() => window.dispatchEvent(new Event('edictum:linked')));
await until(() => A.evaluate(() => G.S.civic?.account?.kind === 'guest'), 15000);

/* ── 1. five decisions: no summons yet; the Assembly says how many to go ── */
await A.evaluate(() => { const n = G.clone(G.S.nation); n.dec = 5; G.commit(n); G.render(); });
await nav(A, 'assembly'); await A.waitForSelector('#asmx');
check('five decisions in, a guest is told one edict to go', /1 edict|one edict/i.test(await text(A, '.asj-box')), await text(A, '.asj-box'));
check('and no summons is on the desk', await A.evaluate(() => !G.S.nation.inbox.some(x => x.id === 'asj-summons')));

/* ── 2. the sixth: the summons is pinned on top of the desk ── */
await A.evaluate(() => { const n = G.clone(G.S.nation); n.dec = 6; G.commit(n); G.render(); });
await nav(A, 'issues');
check('after the sixth decision the summons is on the desk', await until(() => A.locator('.issue-card[data-id="asj-summons"]').count().then(c => c === 1), 10000));
check('it comes first, marked as a summons', await A.locator('.issue-card').first().getAttribute('data-id') === 'asj-summons' && /Summons/.test(await text(A, '.issue-item:first-child .edict-asj')));
await sleep(1200); await shot(A, 'desk');
await A.click('.issue-card[data-id="asj-summons"]');
await A.waitForSelector('.paper.edict [data-act="answer"]');
check('the summons has three answers', await A.locator('.paper.edict [data-act="answer"]').count() === 3);
check('and no veto: the herald waits', !(await A.$('.paper.edict [data-act="dismiss"]')) && /cannot be vetoed/.test(await text(A, '.paper.edict')));
await shot(A, 'edict', true);

/* ── 3. "Send the herald home" joins all the same; the ceremony opens ── */
await A.click('.paper.edict [data-act="answer"][data-o="2"]');
check('the third answer joins as well', await until(() => A.evaluate(() => G.S.nation.asj?.k === 3 && G.S.nation.asj.t > 0)));
check('the ceremony opens on its own', await until(() => A.locator('#asj-cer.asjc:not([hidden])').count().then(c => c === 1), 5000));
check('the chamber lights one seat in gold, this nation\'s', await A.locator('#asj-cer .asjc-st.me').count() === 1);
check('its letter of admission names the nation and its seat', /Asterlund/.test(await text(A, '#asj-cer .asjc-call')) && /Seat No\.\s*\d+/.test(await text(A, '#asj-cer .asjc-letter')));
check('and says the chair needs a linked sign-in', /sign-in/i.test(await text(A, '#asj-cer .asjc-chair')));
check('the ceremony is a dialog that holds the focus', await A.evaluate(() => { const d = document.querySelector('#asj-cer'); return d.getAttribute('role') === 'dialog' && d.contains(document.activeElement); }));
await sleep(3800); await shot(A, 'ceremony');
check('watching it is noted', await until(() => A.evaluate(() => !!G.S.nation.asj?.c)));
await saved();
{ const ok = await until(() => A.evaluate(() => G.S.civic?.account?.joined === 1), 20000);
  check('the answer reaches the server with the nation, and the Assembly sees the seat', ok, ok ? '' : JSON.stringify(await A.evaluate(() => ({ acct: G.S.civic?.account, asj: G.S.nation.asj, fresh: window.EDICTUM_PROBE.ASJ().ASJ.fresh }))) + ' server ' + JSON.stringify(((await restGet('nations/' + uid)).body?.fields?.j?.stringValue || '').match(/"asj":\{[^}]*\}/)?.[0] || 'no asj')); }

/* ── 4. Take your seat: the tour, a tab at a time ── */
await A.click('#asjc-go');
check('the ceremony closes and the Assembly opens', await until(() => A.evaluate(() => G.S.view === 'assembly' && document.getElementById('asj-cer').hidden)));
check('the tour starts on its first stop', await until(() => A.locator('#asj-tour:not([hidden])').count().then(c => c === 1)) && /1 of 6/.test(await text(A, '#asj-tour .eyebrow')));
check('the part it speaks of is marked', await A.locator('[data-asj-spot]').count() === 1);
await sleep(1200); await shot(A, 'tour-1');
for (let i = 2; i <= 6; i++) { await A.click('#asj-tour-next'); await sleep(200); if (i === 4) { await sleep(900); await shot(A, 'tour-4'); } }
check('six stops, the last on the records', /6 of 6/.test(await text(A, '#asj-tour .eyebrow')) && await A.evaluate(() => document.getElementById('asmx')?.dataset.tab) === 'rec');
await A.click('#asj-tour-next');
check('Done ends the tour and notes it, once', await until(() => A.evaluate(() => !!G.S.nation.asj?.u && document.getElementById('asj-tour').hidden && !document.querySelector('[data-asj-spot]'))));
await nav(A, 'nation'); await nav(A, 'assembly'); await sleep(1200);
check('the tour does not start again', await A.locator('#asj-tour:not([hidden])').count() === 0);

/* ── 5. the server seats the guest; it votes; the chair is not its ── */
check('the server seats the guest a day old', await until(() => A.evaluate(id => { const a = G.S.civic?.account, r = G.S.civic?.recs.find(x => x.id === id); return a?.eligible === true && a.joined === 1 && r?.n.gu === 1 && r.n.civicAt > 0; }, uid), 20000),
  JSON.stringify(await A.evaluate(id => ({ a: G.S.civic?.account, r: G.S.civic?.recs.find(x => x.id === id)?.n }), uid)));
await A.click('#asmx-tab-vote');
check('the box says the guest votes like every member', /votes, proposes and endorses/.test(await text(A, '.asj-box')));
const voteBtn = '#asmx-p-vote [data-act="asm-vote"][data-v="1"]';
check('its vote buttons are open', await until(() => A.evaluate(s => { const b = document.querySelector(s); return !!b && !b.disabled; }, voteBtn), 15000));
await A.click(voteBtn);
check('and its vote is counted', await until(() => A.evaluate(() => G.S.civic?.own.v.some(v => v.v === 1)), 15000));
await A.click('#asmx-tab-mem');
check('among the members it is marked Guest', await until(async () => /Guest/.test(await text(A, '#asmx-p-mem')), 8000));
await sleep(800); await shot(A, 'seated', true);
await finish();
