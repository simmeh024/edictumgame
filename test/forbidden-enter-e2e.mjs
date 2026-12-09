// Test nations linked to the account (docs/forbidden-reach.md › The pull requests of part 0, 6), in a real game page on
// the emulators. A holder of the Forbidden Reach role goes in from their own page and plays a test nation there, on an
// account the server makes for them, with no new sign-in:
//   - a player without the role, and a holder who has not pressed "I understand", are refused by the server;
//   - pressing it opens the way in; entering reloads the tab into the Reach, as an account of its own, and the Ministry
//     proposes the name of the player's own nation for the test nation;
//   - the test nation is founded in the Reach: its documents are in the database forbidden, the tab asks the real
//     database for nothing, and the player's own nation and its copy in this browser are left exactly as they were;
//   - the way home brings the player back to their own nation, in the session that was waiting on its own Firebase app;
//   - an admin's own test account has the Reach's own tools in there (the claim fra) and not the real world's.
// The server's side of all this is test/forbidden-enter-acct.test.mjs; the page's, test/forbidden-enter.test.mjs.
// The emulator loads firebase.json's rules for (default) only, so this puts firestore.forbidden.rules on forbidden, as
// Deploy does with firebase.forbidden.json.
//   npm run test:forbidden-enter
import { readFileSync } from 'node:fs';
import { player, open, ready, found, nav, until, check, finish, setClaims, text, clearEmulators, nationDoc, localNation, sleep, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden';

await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } })
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const O = await player('owner'), P = await player('tester'), Q = await player('passerby');
/* which database each page asks for anything, counted against the document that made the request (PR 5's suite: a tab
   that reloads leaves a page behind that is still listening as it goes) */
const seen = { O: [], P: [] }, doc = { O: 0, P: 0 };
const watch = (p, k) => {
  p.on('framenavigated', f => { if (f === p.mainFrame()) doc[k]++; });
  p.on('request', r => { const m = /databases(?:\/|%2F)([-\w()]+)/.exec(r.url()); if (m) seen[k].push({ db: m[1], doc: doc[k], url: r.url().slice(0, 180) }); });
};
watch(O, 'O'); watch(P, 'P');
const asks = (k, db, d) => seen[k].filter(x => x.db === db && (d === undefined || x.doc === d));
const count = (k, db, d) => asks(k, db, d).length;
const asked = (k, db, d) => asks(k, db, d).map(x => x.url).join(' | ');
/* a document of the Reach's own database, past its wall */
const frGet = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/forbidden/documents/${path}`, { headers: OWNER }).then(r => r.status === 200 ? r.json() : null);
const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, owner: G.S.isOwner === true, role: G.S.frRole === true, in: G.S.frIn === true, adm: G.S.frAdmin === true }));
const menuHas = p => p.evaluate(() => !!document.querySelector('.nav [data-v="forbidden"]'));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
/* the admin portal's own op, as the owner's page calls it (the player's page has the same switch: PR 1's suite) */
const setFr = (uid, on) => O.evaluate(([uid, on]) => window.claude.use('admin').then(a => a.request({ op: 'setFr', uid, on })), [uid, on]);
/* the way in, asked for by the page itself: what the server says when it refuses */
const tryEnter = p => p.evaluate(() => window.claude.use('user').then(u => u.frEnter()).then(() => 'in', e => String((e && e.message) || e)));

/* the way in, the way home: a click that ends in a reload. The page does the asking, the signing in and the reload
   itself (src/shim.js frEnterGo), so a press that does not take leaves a word on the page: say what it was, and press
   once more, as a player would. */
async function press(p, sel, what) {
  for (let i = 0; i < 2; i++) {
    const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false);
    await p.click(sel);
    if (await load) return true;
    console.log(what + ': it did not take, and the page says: ' + (await text(p, '.fbr-enter')) + ' | ' + (await text(p, '.fbr-err')));
  }
  return false;
}

const uidO = await open(O); await found(O, 'Ownerland');
const uidP = await open(P); await found(P, 'Testerland');
const uidQ = await open(Q); await found(Q, 'Passerland');
check('an admin, a tester and a passer-by, each with a nation', !!uidO && !!uidP && !!uidQ);
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
check('the admin’s page knows it', await until(() => O.evaluate(() => G.S.isOwner === true), 15000));
/* the tester links a Discord sign-in (the claim dc): a registered nation, as every holder must be */
await setClaims(uidP, { dc: 'e2e-enter', dcn: 'Tester' });

/* ── 1. the server refuses the way in without the role, and before “I understand” ── */
const noRole = await tryEnter(Q);
check('a player without the role is refused the way in', /do not hold the Forbidden Reach role/.test(noRole), noRole);
check('and has nothing of the Reach in their menu', !(await menuHas(Q)));
check('the admin gives the tester the role', (await setFr(uidP, true)).fr === true);
await P.reload(); await ready(P);
check('the tester holds it at their next load', await until(async () => (await who(P)).role, 15000));
const noAck = await tryEnter(P);
check('but is refused the way in before “I understand”', /Press “I understand” under the Ministry’s letter first/.test(noAck), noAck);
check('and the page’s own button is shut', await until(async () => { await goTo(P, 'forbidden'); return (await view(P)) === 'forbidden'; }, 15000)
  && await P.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled) && (await text(P, '#fbr-soon')) === 'Press “I understand” first', await text(P, '.fbr-enter'));

/* ── 2. “I understand” opens it ── */
await P.click('.fbr-rules [data-act="fbr-ack"]');
check('pressing it opens the way in', await until(async () => !(await P.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000)
  && (await text(P, '#fbr-soon')) === 'A test nation of your own, in the Reach', await text(P, '.fbr-enter'));
await P.locator('.fbr-enter').scrollIntoViewIfNeeded();
await P.screenshot({ path: OUT + '/forbidden-enter-way-in.png' });
check('the tester’s game has asked the database forbidden for nothing so far', count('P', FR) === 0, asked('P', FR));

/* ── 3. in: a second account, in the Reach, with no new sign-in ── */
check('the way in takes the tester in', await press(P, '.fbr-enter [data-act="fbr-enter"]', 'the way in'));
await ready(P);
const inDoc = doc.P; /* the document that is in the Reach, not the nation page it replaced */
check('the tab is in the Reach', await until(async () => (await reg(P)) === FR, 25000), await reg(P));
const frUid = await P.evaluate(() => G.S.uid);
check('as an account of its own, which the player was never asked to sign in to', !!frUid && frUid !== uidP, frUid + ' / ' + uidP);
check('no sign-in was asked for', !(await P.$('dialog.ed-dialog[open] .ed-signin')));

/* the founding page, with the name the Ministry proposes */
check('the Ministry proposes the player’s own name for the test nation', await until(async () => (await P.$eval('#d-name', i => i.value).catch(() => '')) === 'Testerland', 20000),
  await P.$eval('#d-name', i => i.value).catch(() => 'no founding form'));
await found(P, 'Testerland of the Reach', { newPlayer: true });
check('the test nation is founded in the Reach', await until(async () => !!(await frGet('nations/' + frUid)), 25000));
const rec = await frGet('nations/' + frUid);
check('with the Reach as its region', rec.fields.reg.stringValue === FR, rec.fields.reg.stringValue);
check('and its name', rec.fields.name.stringValue === 'Testerland of the Reach', rec.fields.name.stringValue);
check('its summary is in the Reach’s database too', !!(await frGet('summaries/' + frUid)));
check('and nothing of it in the real world’s', (await nationDoc(frUid)) === null);

/* the page, now that the test nation has one */
check('the page knows it is in there, and that it holds no role of its own', await until(async () => (await who(P)).in, 25000) && !(await who(P)).role, JSON.stringify(await who(P)));
check('the Reach’s page is in the menu', await until(() => menuHas(P), 15000));
await goTo(P, 'forbidden');
check('and says where the tab is, with the way home on it', await until(async () => /You are in the Forbidden Reach/.test(await text(P, 'main')), 15000)
  && !!(await P.$('[data-act="fbr-leave"]')), await text(P, 'main'));
const inside = await who(P);
check('a tester’s test account has no admin tools', !inside.owner && !inside.adm, JSON.stringify(inside));

/* where it all went, and what was left alone */
check('the tab reads the Reach’s database', count('P', FR, inDoc) > 0);
check('and asks the real database for nothing while it is in there', count('P', '(default)', inDoc) === 0, asked('P', '(default)', inDoc));
check('the player’s own nation is as they left it', (await nationDoc(uidP)).name === 'Testerland');
const copies = await P.evaluate(() => ({ real: localStorage.getItem('statehood.nation.v1'), fr: localStorage.getItem('statehood.nation.v1.fr'), uid: localStorage.getItem('edictum.uid'), fruid: localStorage.getItem('edictum.uid.fr') }));
check('this browser keeps the two nations apart', JSON.parse(copies.real).name === 'Testerland' && JSON.parse(copies.fr).name === 'Testerland of the Reach', copies.real && copies.real.slice(0, 80));
check('and the two accounts apart', copies.uid === uidP && copies.fruid === frUid, copies.uid + ' / ' + copies.fruid);
await nav(P, 'region');
check('the region’s own computer nations are its neighbours', await until(async () => /Nullmark|Errata|Palimpsest/.test(await text(P, '.main')), 20000), (await text(P, '.main')).slice(0, 200));
await P.screenshot({ path: OUT + '/forbidden-enter-inside.png' });

/* ── 4. the way home, to the session that was waiting ── */
await goTo(P, 'forbidden');
await until(async () => !!(await P.$('[data-act="fbr-leave"]')), 15000);
check('the way home takes the tester home', await press(P, '[data-act="fbr-leave"]', 'the way home'));
await ready(P);
check('the way home brings the player back to their own account', await until(async () => (await who(P)).uid === uidP, 25000), JSON.stringify(await who(P)));
/* the page's own state comes from connect(), which asks the server for a token of its own: waited for, not read once
   (CI group 10, 9 December 2026, where the read came first) */
check('and their own nation, in their own region', await until(async () => (await who(P)).nation === 'Testerland', 25000) && (await reg(P)) !== FR, JSON.stringify(await who(P)) + ' in ' + await reg(P));
check('still a holder of the role, with the way in on the page again', await until(async () => { const w = await who(P); return w.role && !w.in; }, 25000), JSON.stringify(await who(P)));
check('and their nation on the server untouched by any of it', (await nationDoc(uidP)).name === 'Testerland');
await P.screenshot({ path: OUT + '/forbidden-enter-home.png' });

/* ── 5. an admin’s own test account: the Reach’s tools in there, and the real world’s nowhere ── */
check('the admin gives themself the role', (await setFr(uidO, true)).fr === true);
await O.reload(); await ready(O);
await until(async () => (await who(O)).role, 15000);
await goTo(O, 'forbidden');
await until(async () => (await view(O)) === 'forbidden', 15000);
await O.click('.fbr-rules [data-act="fbr-ack"]');
await until(async () => !(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
check('the way in takes the admin in', await press(O, '.fbr-enter [data-act="fbr-enter"]', 'the admin’s way in'));
await ready(O);
check('the admin’s tab is in the Reach, on an account of its own', await until(async () => (await reg(O)) === FR, 25000) && (await O.evaluate(() => G.S.uid)) !== uidO, await reg(O));
await found(O, 'Ownerland of the Reach', { newPlayer: true });
check('an admin’s own test account has the Reach’s tools in there', await until(async () => (await who(O)).adm, 30000), JSON.stringify(await who(O)));
await goTo(O, 'forbidden');
check('and the page says so', await until(async () => /Your test account is an admin’s own/.test(await text(O, '.fbr-adm')), 15000), await text(O, 'main'));
check('and it is no admin of the real world: the portal is not its own', !(await who(O)).owner && !(await O.$('.adm-nav')), JSON.stringify(await who(O)));
await goTo(O, 'admin-forbidden');
await sleep(600);
check('the admin portal, typed in, is not theirs in there', !(await O.$('.fbra-t')) && !/Testers/.test(await text(O, 'main')), await view(O));
await goTo(O, 'forbidden');
await until(async () => !!(await O.$('[data-act="fbr-leave"]')), 15000);
check('the way home takes the admin home', await press(O, '[data-act="fbr-leave"]', 'the admin’s way home'));
await ready(O);
check('and the way home gives the admin their own account and its portal back', await until(async () => { const w = await who(O); return w.uid === uidO && w.owner; }, 25000), JSON.stringify(await who(O)));

await finish();
