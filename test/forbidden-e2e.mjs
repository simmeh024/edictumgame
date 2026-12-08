// The Forbidden Reach, part 0 PR 1 (docs/forbidden-reach.md), on the emulators: the owner invites an existing nation by
// name from Admin portal › Forbidden Reach; its player, at their next load, finds the invitation pinned in the bell and
// the page #forbidden in the menu, which says the Forbidden Reach opens soon. A player who is not invited sees nothing of
// it. Uninviting takes it all away again. The guest list is the server's alone (functions/forbidden.js).
//   npm run test:forbidden
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, sleep, OUT, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
const O = await player('owner'), P = await player('invited'), Q = await player('passerby');
const uidO = await open(O); await found(O, 'Ownerland');
const uidP = await open(P); await found(P, 'Invitedland');
const uidQ = await open(Q); await found(Q, 'Passerland');
await setClaims(uidO, { admin: true }); await O.reload(); await ready(O);
const invite = () => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/frInvites/${uidP}`, { headers: { authorization: 'Bearer owner' } }).then(r => r.status);
const view = p => p.evaluate(() => G.S.view);
const menuHas = p => p.evaluate(() => !!document.querySelector('.nav [data-v="forbidden"]'));
/* the bell's pinned rows, opened and closed again */
async function bellPins(p) {
  await p.evaluate(() => document.querySelector('.bell[data-act="notif"]').click()); await sleep(250);
  const pins = await p.$$eval('.notif-pop .nt-item.pin button.nt', l => l.map(b => b.dataset.v + ':' + b.textContent.replace(/\s+/g, ' ').trim()));
  await p.evaluate(() => { const b = document.querySelector('.notif-pop [data-act="notif"]'); if (b) b.click(); }); await sleep(150);
  return pins;
}

/* ── 1. before any invitation: nobody but the admin has it in the menu ── */
check('a player sees no Forbidden Reach in the menu', !(await menuHas(P)) && !(await menuHas(Q)));
check('nor in the bell', !(await bellPins(P)).some(x => /Forbidden Reach/.test(x)), JSON.stringify(await bellPins(P)));
check('the admin has the page in the menu', await menuHas(O));
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('the admin portal has a Forbidden Reach page', await until(async () => (await view(O)) === 'admin-forbidden' && (await text(O, '.adm-main h1')) === 'Forbidden Reach', 10000), await view(O));
check('in the World group, after Region control', (await O.$$eval('.adm-nav a', l => l.map(a => a.dataset.v))).join().includes('admin-regions,admin-forbidden'));
check('nobody is invited yet', await until(async () => /Nobody is invited yet/.test(await text(O, '.adm-main')), 15000), await text(O, '.adm-main'));

/* ── 2. the owner finds the nation by name and invites it ── */
await O.fill('#fbra-q', 'invitedl');
await O.click('#fbra-find button[type="submit"]');
check('the search finds the nation by part of its name', await until(async () => !!(await O.$(`[data-act="fbra-invite"][data-id="${uidP}"]`)), 20000), await text(O, '.fbra-found'));
await O.click(`[data-act="fbra-invite"][data-id="${uidP}"]`);
check('the nation is on the guest list', await until(async () => !!(await O.$(`.fbra-t tr[data-fbr="${uidP}"]`)), 20000), await text(O, '.fbra-t'));
check('the list says so, the search result too', /1 of \d+ invited/.test(await text(O, '.adm-main')) && /Invitedland.*Invited/.test(await text(O, '.fbra-found')), await text(O, '.fbra-found'));
check('the server wrote the invitation', (await invite()) === 200);
await O.screenshot({ path: OUT + '/forbidden-admin.png', fullPage: true });

/* ── 3. the invited player, at their next load ── */
await P.reload(); await ready(P);
check('the invitation comes with the sign-in token', await until(() => P.evaluate(() => G.S.frInv === true), 15000));
check('the menu has the Forbidden Reach', await until(() => menuHas(P), 10000));
const pins = await bellPins(P);
check('the bell has the invitation, pinned', pins.some(x => /^forbidden:.*invited to the Forbidden Reach/.test(x)), JSON.stringify(pins));
/* the bell redraws while it is open, so the row is pressed in the page, the bell opened first if a dialog closed it */
await until(() => P.evaluate(() => {
  const b = document.querySelector('.notif-pop .nt-item.pin button.nt[data-v="forbidden"]');
  if (b) { b.click(); return true; }
  if (!document.querySelector('.notif-pop')) document.querySelector('.bell[data-act="notif"]').click();
  return false;
}), 10000);
check('the notice opens the page', await until(async () => (await view(P)) === 'forbidden', 10000), await view(P));
check('and the bell closes behind it', await until(() => P.evaluate(() => !G.S.notifOpen && !document.querySelector('.notif-pop')), 5000));
await P.evaluate(() => { const b = document.querySelector('[data-ed="recovery-saved"]'); if (b && b.offsetParent) b.click(); }); await sleep(600);
check('the page says you are invited', /You are invited to the Forbidden Reach/.test(await text(P, '.vh')), await text(P, '.vh'));
check('and that it opens soon: the way in is there, not yet open', await P.$eval('.fbr-enter button.btn', b => b.disabled && b.textContent === 'Enter the Forbidden Reach').catch(() => false)
  && (await text(P, '#fbr-soon')) === 'Opens soon');
await P.screenshot({ path: OUT + '/forbidden-invited.png', fullPage: true });

/* ── 4. the player who was not invited ── */
await Q.reload(); await ready(Q);
check('still nothing in the menu', await until(() => Q.evaluate(() => G.S.frInv === false), 15000) && !(await menuHas(Q)), String(await Q.evaluate(() => G.S.frInv)));
await Q.evaluate(() => { location.hash = '#forbidden'; });
check('the page itself, typed in, is closed', await until(async () => (await view(Q)) === 'forbidden', 10000) && /open only to the nations the Edictum team invites/.test(await text(Q, '.vh')) && !(await Q.$('.fbr-enter')), await text(Q, '.vh'));
await Q.evaluate(() => { location.hash = '#admin-forbidden'; }); await sleep(600);
check('and the admin page is not theirs', !(await Q.$('.fbra-t')) && !(await Q.$('#fbra-find')));

/* ── 5. uninvited: it goes again ── */
await O.click(`[data-act="fbra-ask"][data-id="${uidP}"]`);
await O.click(`[data-act="fbra-yes"][data-id="${uidP}"]`);
check('the owner takes the invitation back', await until(async () => !(await O.$(`.fbra-t tr[data-fbr="${uidP}"]`)) && /Nobody is invited yet/.test(await text(O, '.adm-main')), 20000), await text(O, '.adm-main'));
check('the server deleted it', (await invite()) === 404);
await P.reload(); await ready(P);
check('the player’s next load has no invitation', await until(() => P.evaluate(() => G.S.frInv === false), 15000) && !(await menuHas(P)));
check('and nothing in the bell', !(await bellPins(P)).some(x => /Forbidden Reach/.test(x)));
await finish();
