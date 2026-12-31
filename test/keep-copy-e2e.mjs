// "Keep this copy instead" for a player whose saves the server refuses (26 Dec 2026; functions/civic.js, serverSave: a
// population "out of bounds" over the last save). The page turns view-only after the third refusal and signing out keeps
// its copy; that copy has to go back over the older save, on the view-only page itself and after signing in again.
// Until then the button said no on a view-only page, and elsewhere the server refused the copy as it had the saves.
// Since 31 Dec 2026 the server holds such a population to its limit and saves (heldPop; part 3 here), so the refusals of
// parts 1 and 2 are this file's own.
// Run with: npm run test:keep-copy
import { check, finish, until, sleep, player, open, found, restGet, fieldsText, clearEmulators, openAccount, OUT } from './lib.mjs';

await clearEmulators();
const A = await player('refused', { vp: { width: 390, height: 844 } });
await A.ctx.addInitScript(() => { window.EDICTUM_SAVE_RETRY = [1600, 1600, 1600, 1600]; });
const uid = await open(A); await found(A, 'Latemere');
const doc = async () => { const r = await restGet('nations/' + uid), f = r.body.fields; return { rev: +f.rev.integerValue, pop: Number(f.pop.doubleValue ?? f.pop.integerValue), rec: JSON.parse(fieldsText(f)) }; };
const quiet = async () => { let last = -1, same = 0; await until(async () => { const r = await restGet('nations/' + uid), v = r.status === 200 ? +r.body.fields.rev.integerValue : -1; same = v > 0 && v === last ? same + 1 : 0; last = v; return same >= 6; }, 60000, 500); };
const motto = m => A.evaluate(m => { const n = G.clone(G.S.nation); n.motto = m; G.commit(n); G.PG.saveSoon(); }, m);
const copies = () => A.evaluate(id => { const o = JSON.parse(localStorage.getItem('edictum.unsaved.' + id) || 'null'); return o ? [o, ...(o.prev || [])].map(c => c.nation.motto) : []; }, uid);
let refusing = false;
await A.route('**/europe-west1/civic', async route => {
  const q = route.request(), op = q.method() === 'POST' && (() => { try { return q.postDataJSON().data.op; } catch { return ''; } })();
  if (!refusing || op !== 'save') return route.continue();
  return route.fulfill({ status: 403, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' },
    body: JSON.stringify({ error: { status: 'PERMISSION_DENIED', message: 'Refused by the test.', details: { code: 'permission-denied' } } }) });
});
/* play the server refuses, its people far past what it takes, until the page is view-only */
const refused = async m => {
  refusing = true;
  await A.evaluate(m => { const n = G.S.nation; n.pop += 6; const k = G.clone(n); k.motto = m; G.commit(k); G.PG.saveSoon(); }, m);
  const r = await until(() => A.evaluate(() => G.S.mode === 'readonly' && window.__edictum.saveHealth.error === 'not_granted'), 30000);
  refusing = false; return r;
};
const keep = async () => { await openAccount(A); await A.click('[data-ed="unsaved-use"]'); await A.click('[data-ed="unsaved-use-yes"]'); };
const said = () => A.locator('dialog.ed-dlg[open]').innerText();
await quiet();

/* 1. refused for good, signed out (its copy is kept), back in with the older save, which is played on */
await motto('The older save');
await until(async () => (await doc()).rec.motto === 'The older save', 20000); await quiet();
const s0 = await doc();
check('the page turns view-only once the server has refused its saves three times', !!(await refused('Played while refused')));
check('signing out keeps its copy', await A.evaluate(() => window.__edictum.beforeSignOut()) === 'kept' && (await copies())[0] === 'Played while refused', JSON.stringify(await copies()));
check('the server still has the older save', (await doc()).rev === s0.rev && (await doc()).rec.motto === 'The older save');
await A.ctx.addInitScript(() => { if (!sessionStorage.getItem('back')) { sessionStorage.setItem('back', '1'); localStorage.removeItem('statehood.nation.v1'); } });
await A.evaluate(() => sessionStorage.removeItem('back')); await A.reload();
await A.waitForFunction(() => window.G && G.S.ownIn === true && G.S.nation, null, { timeout: 40000 });
check('signed in again, the older save is loaded and the copy is in the menu', await A.evaluate(() => G.S.nation.motto) === 'The older save' && (await copies())[0] === 'Played while refused', JSON.stringify(await copies()));
await motto('Played on the older save');
await until(async () => (await doc()).rec.motto === 'Played on the older save', 20000); await quiet();
const s1 = await doc();
await keep();
const landed = await until(async () => { const d = await doc(); return d.rec.motto === 'Played while refused' && d; }, 25000);
check('the copy goes back over the older save, as its next revision', !!landed && landed.rev === s1.rev + 1, JSON.stringify({ was: s1.rev, now: await doc().then(d => [d.rev, d.rec.motto]), health: await A.evaluate(() => window.__edictum.saveHealth) }));
check('with no more people than the server takes, in the record too', !!landed && landed.pop < s1.pop + 0.3 && landed.rec.pop < s1.pop + 0.3, JSON.stringify(landed && [s1.pop, landed.pop, landed.rec.pop]));
check('the player is told what it starts with', /Your copy is back/.test(await said()) && /It starts at [\d.]+ million people/.test(await said()), (await said()).slice(0, 300));
await A.screenshot({ path: OUT + '/keep-copy-back.png' });
check('the copy has left the menu; the save it replaced can still be downloaded', !!(await until(async () => (await copies()).join() === 'Played on the older save', 10000)), JSON.stringify(await copies()));
await A.keyboard.press('Escape');
await motto('Playing on'); await sleep(2500);
check('and the game saves on from it', !!(await until(async () => (await doc()).rec.motto === 'Playing on', 20000)) && await A.evaluate(() => G.S.mode) === 'world');
await quiet();

/* 2. the same on the page that is still view-only */
await A.evaluate(id => localStorage.removeItem('edictum.unsaved.' + id), uid);
check('refused again, view-only again', !!(await refused('Refused once more')));
await A.evaluate(() => window.__edictum.beforeSignOut());
const s2 = await doc();
await keep();
const again = await until(async () => { const d = await doc(); return d.rec.motto === 'Refused once more' && d; }, 25000);
check('the copy goes back from a view-only page as well', !!again && again.rev > s2.rev && await A.evaluate(() => G.S.mode) === 'world', JSON.stringify([s2.rev, again && again.rev, await said().catch(() => '')]).slice(0, 400));
check('and nothing is left in the menu that is not another version', !!(await until(async () => (await copies()).length === 0, 10000)), JSON.stringify(await copies()));

/* 3. the same play with nothing refused: saved at the most the server takes, and the page plays on */
await quiet();
const s3 = await doc();
await A.evaluate(() => { const n = G.S.nation; n.pop += 6; const k = G.clone(n); k.motto = 'Ahead of the limit'; G.commit(k); G.PG.saveSoon(); });
const held = await until(async () => { const d = await doc(); return d.rec.motto === 'Ahead of the limit' && d; }, 25000);
check('a population past the limit is saved, held to it', !!held && held.pop < s3.pop + 0.3 && held.pop >= s3.pop, JSON.stringify(held && [s3.pop, held.pop]));
check('the record says the held number too', !!held && held.rec.pop === held.pop, JSON.stringify(held && [held.pop, held.rec.pop]));
await motto('Saved again');
check('the next save lands as well, and the page says so', !!(await until(async () => (await doc()).rec.motto === 'Saved again', 20000)) && !!(await until(() => A.evaluate(() => G.S.mode === 'world' && window.__edictum.syncStatus === 'synced' && !window.__edictum.saveHealth.error), 15000)));
await finish();
