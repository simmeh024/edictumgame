// The Forbidden Reach, part 0 PR 1 (docs/forbidden-reach.md), on the emulators: the owner gives a registered player the
// Forbidden Reach role on the player's page in the admin portal (Staff tools › Roles). At their next load the player finds
// the Forbidden Reach in the menu and a sealed letter from The Ministry of Secret Development in their letters, with the
// rules and "I understand"; the way in stays locked until they press it, and then says it opens soon. A guest cannot be
// given the role, and a player without it sees nothing of it. Taking the role away closes it in the player's open tab.
// The role is the claim fr and frRole/{uid} (functions/forbidden.js).
//   npm run test:forbidden
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, sleep, restListAdmin, OUT, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const O = await player('owner'), P = await player('tester'), Q = await player('passerby');
const uidO = await open(O); await found(O, 'Ownerland');
const uidP = await open(P); await found(P, 'Testerland');
const uidQ = await open(Q); await found(Q, 'Passerland');
await setClaims(uidO, { admin: true }); await O.reload(); await ready(O);
/* the tester links a Discord sign-in (the claim dc): a registered nation. The passer-by stays a guest */
await setClaims(uidP, { dc: 'e2e-reach', dcn: 'Tester' });
const record = () => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/frRole/${uidP}`, { headers: { authorization: 'Bearer owner' } }).then(r => r.status === 200 ? r.json() : null);
const view = p => p.evaluate(() => G.S.view);
const menuHas = p => p.evaluate(() => !!document.querySelector('.nav [data-v="forbidden"]'));
const office = p => p.evaluate(() => !!G.LTR().OFFICES['office-secret']);
const go = (p, v) => p.evaluate(v => document.querySelector(`.nav [data-v="${v}"]`).click(), v);
const detail = () => text(O, '.adm-detail');
/* the player's page in the portal, on its Staff tools tab (the roles) */
async function inspect(uid) {
  await O.evaluate(() => { location.hash = '#admin-players'; }); await until(async () => !!(await O.$('#admin-q')), 15000);
  await O.fill('#admin-q', uid); await O.click('#admin-search button:not([type])');
  await until(async () => !!(await O.$(`.tbl [data-act="admin-inspect"][data-id="${uid}"]`)), 15000);
  await O.click(`.tbl [data-act="admin-inspect"][data-id="${uid}"]`);
  await until(async () => (await detail()).includes(uid), 15000);
  await O.click('.adp-tab[data-v="staff"]');
  await until(async () => !!(await O.$('.fbr-role')), 10000);
}

/* ── 1. before the role: nobody but the admin has it ── */
check('a player sees no Forbidden Reach in the menu', !(await menuHas(P)) && !(await menuHas(Q)));
check('nor the Ministry among their letters’ offices', !(await office(P)) && !(await office(Q)));
check('the admin has the page in the menu', await until(() => menuHas(O), 15000));
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('the admin portal has a Forbidden Reach page', await until(async () => (await view(O)) === 'admin-forbidden' && (await text(O, '.adm-main h1')) === 'Forbidden Reach', 10000), await view(O));
check('in the World group, after Region control', (await O.$$eval('.adm-nav a', l => l.map(a => a.dataset.v))).join().includes('admin-regions,admin-forbidden'));
check('nobody holds the role yet', await until(async () => /Nobody holds the role yet/.test(await text(O, '.adm-main')) && /0 testers/.test(await text(O, '#fbra-count')), 15000), await text(O, '.adm-main'));

/* ── 2. a guest cannot be given it ── */
await inspect(uidQ);
check('a guest’s page has the role, without a switch to press', await until(async () => /Forbidden Reach\s*Not a tester/.test(await text(O, '.fbr-role')) && /Only a registered nation can hold it/.test(await text(O, '.fbr-role')), 10000)
  && await O.$eval(`[data-act="fbr-role"][data-id="${uidQ}"]`, b => b.disabled), await text(O, '.fbr-role'));

/* ── 3. the owner gives the tester the role ── */
await inspect(uidP);
check('the tester’s page has the role beside the others', /Wiki administrator/.test(await detail()) && /Forbidden Reach\s*Not a tester/.test(await text(O, '.fbr-role')), await text(O, '.fbr-role'));
await O.click(`[data-act="fbr-role"][data-v="on"][data-id="${uidP}"]`);
check('giving it says so, and the switch turns', await until(async () => /Given\. At their next load/.test(await text(O, '.fbr-role')) && /Tester/.test(await text(O, '.fbr-role .adp-role-h'))
  && !!(await O.$(`[data-act="fbr-role"][data-v="off"][data-id="${uidP}"]`)), 15000), await text(O, '.fbr-role'));
check('the server wrote the role’s record', !!(await record()));
check('and the audit log keeps the grant', await until(async () => (await restListAdmin('adminAudit')).some(d => d.fields.action?.stringValue === 'fr_granted' && d.fields.target?.stringValue === uidP)));
await O.locator('.fbr-role').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-role.png' });
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('the holders’ list has the tester, with a count', await until(async () => !!(await O.$(`.fbra-t tr[data-fbr="${uidP}"]`)) && /1 tester\b/.test(await text(O, '#fbra-count')), 20000), await text(O, '.adm-main'));
check('who has not pressed “I understand” yet', /Not yet/.test(await text(O, `.fbra-t tr[data-fbr="${uidP}"]`)));

/* ── 4. the tester, at their next load ── */
await P.reload(); await ready(P);
check('the role comes with the sign-in token', await until(() => P.evaluate(() => G.S.frRole === true), 15000));
check('the menu has the Forbidden Reach', await until(() => menuHas(P), 10000));
check('the Ministry writes to them', await until(() => office(P), 10000));
await go(P, 'messages');
check('its letter is in their letters, unread', await until(async () => !!(await P.$('.conv.un[data-act="dm-peer"][data-id="office-secret"]')), 10000), await text(P, '.convs'));
await P.click('[data-act="dm-peer"][data-id="office-secret"]');
const letter = async () => text(P, '.thread .bubs');
check('the letter: the Ministry, the codename and the rules', await until(async () => /THE MINISTRY OF SECRET DEVELOPMENT/.test(await letter()), 10000)
  && /To the leader of Testerland/.test(await letter()) && /Operation Citadel Ares, with its sister works Pax Aeterna and Doctrina Imperii/.test(await letter())
  && /1\. No screenshots\./.test(await letter()) && /2\. No sharing\./.test(await letter()) && /Breaking these rules ends your access\./.test(await letter()), (await letter()).slice(0, 300));
check('under its own seal, marked classified', /The Ministry of Secret Development\s*Classified/.test(await text(P, '.thread-h')), await text(P, '.thread-h'));
check('with “I understand” under it', !!(await P.$('.thread [data-act="fbr-ack"]')));
await P.screenshot({ path: OUT + '/forbidden-letter.png' });
await go(P, 'forbidden');
check('the page has the rules, and the way in locked until “I understand”', await until(async () => (await view(P)) === 'forbidden', 10000)
  && /The rules of the Reach/.test(await text(P, '.fbr-rules')) && await P.$eval('.fbr-enter button.btn', b => b.disabled && b.textContent === 'Enter the Forbidden Reach').catch(() => false)
  && (await text(P, '#fbr-soon')) === 'Press “I understand” first', await text(P, '.fbr-enter'));
await P.click('.fbr-rules [data-act="fbr-ack"]');
check('“I understand” is recorded on the server', await until(async () => !!(await record())?.fields?.ok?.timestampValue, 15000));
/* the way in itself is PR 6's (test/forbidden-enter-e2e.mjs): here, that pressing it opens the button and is recorded */
check('and the page opens the way in', await until(async () => (await text(P, '#fbr-soon')) === 'A test nation of your own, in the Reach' && /You pressed “I understand” on/.test(await text(P, '.fbr-rules')), 10000), await text(P, '.fbr-enter'));
check('with its button no longer shut', !(await P.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)));
await P.evaluate(() => { const b = document.querySelector('[data-ed="recovery-saved"]'); if (b && b.offsetParent) b.click(); }); await sleep(400);
await P.screenshot({ path: OUT + '/forbidden-page.png', fullPage: true });

/* ── 5. the player without the role ── */
await Q.reload(); await ready(Q);
check('still nothing in the menu', await until(() => Q.evaluate(() => G.S.frRole === false), 15000) && !(await menuHas(Q)), String(await Q.evaluate(() => G.S.frRole)));
await Q.evaluate(() => { location.hash = '#forbidden'; });
check('the page itself, typed in, goes back to the nation', await until(async () => (await view(Q)) === 'nation', 10000) && !/Forbidden|Ministry/.test(await text(Q, 'main')), await view(Q));
await Q.evaluate(() => { location.hash = '#admin-forbidden'; }); await sleep(600);
check('and the admin page is not theirs', !(await Q.$('.fbra-t')) && !/Testers/.test(await text(Q, 'main')));

/* ── 6. taken away: closed at once, in the tester's open tab ── */
await P.evaluate(() => { location.hash = '#forbidden'; }); await until(async () => (await view(P)) === 'forbidden', 5000);
await O.click(`[data-act="fbra-ask"][data-id="${uidP}"]`);
await O.click(`[data-act="fbra-yes"][data-id="${uidP}"]`);
check('the owner takes the role away', await until(async () => !(await O.$(`.fbra-t tr[data-fbr="${uidP}"]`)) && /Nobody holds the role yet/.test(await text(O, '.adm-main')), 20000), await text(O, '.adm-main'));
check('the server deleted the record', (await record()) === null);
check('the tester’s open tab leaves the page at once, without a reload', await until(async () => (await view(P)) === 'nation' && !(await menuHas(P)) && !(await office(P)), 15000), await view(P));
check('and its token no longer carries the role', await until(() => P.evaluate(() => G.S.frRole === false), 15000));
check('the audit log keeps the removal', await until(async () => (await restListAdmin('adminAudit')).some(d => d.fields.action?.stringValue === 'fr_removed' && d.fields.target?.stringValue === uidP)));
await P.reload(); await ready(P);
check('the next load has none of it', await until(() => P.evaluate(() => G.S.frRole === false), 15000) && !(await menuHas(P)) && !(await office(P)));
await finish();
