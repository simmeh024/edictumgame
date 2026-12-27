// Pages kept on the server, in the browser (docs/server-pages.md): an admin puts a pack there in the portal (Publishing ›
// Pages on the server), looks at it, and switches it on; a player whose own record has reached it is handed it through the
// site's own address, once; one who has not is told nothing.   npm run test:server-pages-page
import path from 'node:path';
import { FS_HOST, PROJECT, BASE, check, finish, until, player, open, ready, found, text, nationDoc, setClaims, clearEmulators } from './lib.mjs';
import { standIn, wholeNation } from './lib-server-pages.mjs';

await clearEmulators();
/* SPG_SHOTS=<folder> keeps a picture of the page at each step */
const SHOTS = process.env.SPG_SHOTS || '';
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
const doc = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/`;
/* the nation as the server has it, changed past the rules: its text goes in as j, and the packed z goes */
async function rewrite(uid, change) {
  const n = (await nationDoc(uid)).shared; change(n);
  const r = await fetch(`${doc}nations/${uid}?updateMask.fieldPaths=j&updateMask.fieldPaths=z`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(n) } } }) });
  return r.status;
}
const ask = (p, d) => p.evaluate(async d => { const api = await window.claude.use('civic'); try { return { ok: await api.request(d) }; } catch (e) { return { err: e.message }; } }, { op: 'spAsk', ...d });
const say = p => text(p, 'main').catch(() => '');
const pack = (label, o) => ({ name: label + '.json', mimeType: 'application/json', buffer: Buffer.from(standIn({ label, ...o })) });

/* ── the admin ── */
const A = await player('A'), uidA = await open(A);
await found(A, 'Packland');
await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
await A.waitForSelector('.side-who .adm-pill'); await A.click('.side-who .adm-pill');
await A.waitForSelector('.adm-nav');
await A.evaluate(() => { location.hash = '#admin-srvpages'; });
check('the page opens with no version and the switch off', await until(async () => /No version has been saved yet/.test(await say(A)) && /No player is handed anything/.test(await say(A)), 30000));
check('nothing can be switched on without a version', await A.$eval('[data-act="spg-ask"][data-k="on"]', b => b.disabled));
await shot(A, '1-empty');

await A.setInputFiles('#spg-file', { name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
check('a file that is no pack is told so before anything is sent', await until(async () => /not a pack this portal can read/.test(await say(A))));
await A.setInputFiles('#spg-file', pack('First', { ready: false, mark: 'mark-one', pics: 900000 }));
check('what is in the file is shown before it is sent', await until(async () => /First\.json/.test(await say(A)) && /Not finished/.test(await say(A)) && /things other players may see: 1/.test(await say(A))));
await A.fill('#spg-note', 'The first one'); await A.check('#spg-use');
await shot(A, '2-chosen');
await A.click('[data-act="spg-send"]');
check('it is saved in slices as version 1, and handed out', await until(async () => /Version 1 is saved and is the one handed out/.test(await say(A)), 40000), (await say(A)).slice(0, 300));
check('a version that is not finished cannot be switched on', /not finished, so it cannot be switched on/.test(await say(A)) && await A.$eval('[data-act="spg-ask"][data-k="on"]', b => b.disabled));
await A.click('[data-act="spg-see"][data-v="1"]');
check('an admin looks at its page here', await until(async () => /Step A1, looked at mark-one/.test(await text(A, '.spg-box')), 30000));
await shot(A, '3-look');

await A.setInputFiles('#spg-file', pack('Second', { mark: 'mark-two' }));
await A.waitForSelector('[data-act="spg-send"]'); await A.check('#spg-use'); await A.click('[data-act="spg-send"]');
check('a second version takes its place', await until(async () => /Version 2 is saved and is the one handed out/.test(await say(A)), 40000));
check('the list has both, the newest first', (await A.$$eval('.spg-vers tbody tr td:first-child b', b => b.map(x => x.textContent))).join() === '2,1');

/* ── a player ── */
const B = await player('B'), uidB = await open(B);
await found(B, 'Farland');
await until(() => nationDoc(uidB));
check('with the switch off nobody is told anything', (await ask(B, { p: 'core' })).err === 'There is nothing here yet.');
await A.click('[data-act="spg-ask"][data-k="on"]'); await A.click('[data-act="spg-on"]');
check('the switch is on', await until(async () => /are handed out from now on/.test(await say(A)), 20000));
await shot(A, '4-on');
check('a nation that has not reached them is told nothing', (await ask(B, { p: 'core' })).err === 'There is nothing here yet.');
const W = wholeNation();
check('its record is made whole', await rewrite(uidB, n => { n.nrp = { ...(n.nrp || {}), ...W.nrp }; }) === 200);
const got = await ask(B, { p: 'page' });
check('a nation that has is given an address on this site', !!got.ok && /^\/sp\/[\w-]{43}\.js$/.test(got.ok.url), JSON.stringify(got));
const read = () => B.evaluate(async u => { const r = await fetch(u); return { s: r.status, c: r.headers.get('cache-control') || '', t: await r.text() }; }, got.ok.url);
const one = await read(), two = await read();
check('which gives the page, kept by no cache', one.s === 200 && /mark-two/.test(one.t) && /no-store/.test(one.c), JSON.stringify([one.s, one.c]));
check('and gives it once', two.s === 404 && !two.t.includes('mark'), String(two.s));
check('an address made up gives nothing', (await B.evaluate(async u => (await fetch(u)).status, BASE + '/sp/' + 'A'.repeat(43) + '.js')) === 404);

/* the portal's own list of the furthest nations */
await A.evaluate(() => { location.hash = '#admin'; }); await A.waitForTimeout(300); await A.evaluate(() => { location.hash = '#admin-srvpages'; });
check('the furthest nations are listed', await until(async () => /At that pace/.test(await say(A)) || /No nation has a technology yet/.test(await say(A)), 30000));

/* ── on a phone, in the dark ── */
await A.setViewportSize({ width: 390, height: 844 }); await A.emulateMedia({ colorScheme: 'dark' });
check('nothing runs off the side of a phone', await until(() => A.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)), String(await A.evaluate(() => document.documentElement.scrollWidth)));
await shot(A, '5-phone-dark');
await A.click('[data-act="spg-ask"][data-k="off"]'); await A.click('[data-act="spg-off"]');
check('switched off, the pages are handed to nobody', await until(async () => /are handed to nobody now/.test(await say(A)), 20000) && (await ask(B, { p: 'core' })).err === 'There is nothing here yet.');

await finish();
