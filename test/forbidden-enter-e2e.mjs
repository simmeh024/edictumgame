// Test nations linked to the account (docs/forbidden-reach.md › The pull requests of part 0, 6), in a real game page on
// the emulators. A holder of the Forbidden Reach role goes in from their own page and plays a test nation there, on an
// account the server makes for them, with no new sign-in:
//   - a player without the role, and a holder who has not pressed "I understand", are refused by the server;
//   - pressing it opens the way in; entering reloads the tab into the Reach, as an account of its own, and the Ministry
//     proposes the name of the player’s own nation for the test nation;
//   - the test nation is founded in the Reach: its documents are in the database forbidden, the tab asks the real
//     database for nothing, and the player’s own nation and its copy in this browser are left exactly as they were;
//   - the way home brings the player back to their own nation, in the session that was waiting on its own Firebase app;
//   - an admin’s own test account has the Reach’s own tools in there (the claim fra) and not the real world’s;
//   - its tester tools (PR 12): gold, materials and a research era granted from the banner's page, taken by the game at
//     once or the next time it opens, and a reset that founds the nation again;
//   - nothing fades in the Reach, and the saves made in there keep the tester’s own nation awake (PR 8b).
// The server’s side of all this is test/forbidden-enter-acct.test.mjs; the page’s, test/forbidden-enter.test.mjs.
// The emulator loads firebase.json’s rules for (default) only, so this puts firestore.forbidden.rules on forbidden, as
// Deploy does with firebase.forbidden.json.
//   npm run test:forbidden-enter
import { readFileSync } from 'node:fs';
import { player, open, ready, found, nav, until, check, finish, setClaims, text, clearEmulators, nationDoc, localNation, restGet, sleep, dpTab, settle, OUT, FS_HOST, PROJECT, chatTab } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { fileURLToPath } from 'node:url';
import { serverBuildOf } from '../functions/build-id.js';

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
/* a document of the Reach’s own database, past its wall */
const frGet = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/forbidden/documents/${path}`, { headers: OWNER }).then(r => r.status === 200 ? r.json() : null);
const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, owner: G.S.isOwner === true, role: G.S.frRole === true, in: G.S.frIn === true, adm: G.S.frAdmin === true }));
const menuHas = p => p.evaluate(() => !!document.querySelector('.nav [data-v="forbidden"]'));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
/* the admin portal’s own op, as the owner’s page calls it (the player’s page has the same switch: PR 1's suite) */
const setFr = (uid, on) => O.evaluate(([uid, on]) => window.claude.use('admin').then(a => a.request({ op: 'setFr', uid, on })), [uid, on]);
/* the way in, asked for by the page itself: what the server says when it refuses */
const tryEnter = p => p.evaluate(() => window.claude.use('user').then(u => u.frEnter()).then(() => 'in', e => String((e && e.message) || e)));
/* the switch, the banner and the watermark of a test session: the pair of buttons in the menu, the banner’s own pill, the frame the page wears, and the name written faintly behind it */
const sw = p => p.evaluate(() => {
  const q = s => document.querySelectorAll(s).length, control = document.querySelector('.side-foot .fr-sw [aria-pressed="false"]');
  return { control: !!control, top: q('.side-who .fr-pill'), to: control ? control.dataset.v : '', off: !!(control && control.disabled), menu: q('.side-foot .fr-sw'),
    lock: q('.fr-sw-lock'), bar: q('.fr-bar .fr-pill'), any: q('.fr-pill') + q('.fr-sw') };
});
const bar = p => text(p, '.fr-bar');
const mark = p => p.evaluate(() => (getComputedStyle(document.documentElement).getPropertyValue('--fr-mark') || '').trim());
const frame = p => p.evaluate(() => document.documentElement.getAttribute('data-fr'));
const hash = p => p.evaluate(() => location.hash);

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
/* the particulars that must come along into the Reach (the founding page's own fields, nothing else) */
await P.evaluate(() => { const n = G.clone(G.S.nation); Object.assign(n, { pretitle: 'Kingdom', capital: 'Ashford', leader: 'Chancellor', currency: 'mark', animal: 'heron', motto: 'By the Book' }); G.commit(n); });
check('the tester’s own nation has particulars and a flag of its own', await until(async () => (((await nationDoc(uidP)) || {}).rec || {}).capital === 'Ashford', 25000),
  JSON.stringify(((await nationDoc(uidP)) || {}).rec || null).slice(0, 120));
/* the look that must come along, as the player's own page has it (the record on the server is packed, so it is read
   here rather than out of its fields) */
const LOOK = p => p.evaluate(() => { const n = G.S.nation; return JSON.stringify({ flag: n.flag, pretitle: n.pretitle, capital: n.capital, leader: n.leader, currency: n.currency, animal: n.animal, motto: n.motto }); });
const mineLook = await LOOK(P);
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
check('nor a switch to it anywhere on their page, nor a hint that it is there', (await sw(Q)).any === 0 && !/Forbidden Reach|test region|Ministry of Secret/.test(await text(Q, 'body')), JSON.stringify(await sw(Q)));
check('the admin gives the tester the role', (await setFr(uidP, true)).fr === true);
await P.reload(); await ready(P);
check('the tester holds it at their next load', await until(async () => (await who(P)).role, 15000));
const noAck = await tryEnter(P);
check('but is refused the way in before “I understand”', /Press “I understand” under the Ministry’s letter first/.test(noAck), noAck);
check('and the page’s own button is shut', await until(async () => { await goTo(P, 'forbidden'); return (await view(P)) === 'forbidden'; }, 15000)
  && await P.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled) && (await text(P, '#fbr-soon')) === 'Press “I understand” first', await text(P, '.fbr-enter'));
/* the switch is a holder’s from the moment they hold the role, and shut until the server has their "I understand" */
const shut = await sw(P);
check('the menu switch is locked, with no duplicate beside the nation’s name', shut.control && !shut.top && shut.to === 'fr' && shut.off && shut.menu >= 1 && shut.lock >= 1, JSON.stringify(shut));

/* ── 2. “I understand” opens it ── */
await P.click('.fbr-rules [data-act="fbr-ack"]');
check('pressing it opens the way in', await until(async () => !(await P.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000)
  && (await text(P, '#fbr-soon')) === 'A test nation of your own, in the Reach', await text(P, '.fbr-enter'));
check('and unlocks the switch with it', await until(async () => { const s = await sw(P); return s.control && !s.top && !s.off && s.lock === 0; }, 15000), JSON.stringify(await sw(P)));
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

/* no founding page: the Ministry founds the test nation itself, from the particulars the switch kept (PR 7) */
let sawForm = false;
const mine = await until(async () => { if (await P.$('#d-name')) sawForm = true; return (await who(P)).nation === 'Testerland'; }, 40000);
check('the test nation founds itself, with the player’s own name, and the tester is never asked to found it', mine && !sawForm,
  JSON.stringify(await who(P)) + (sawForm ? ' (the founding page appeared)' : ''));
check('the test nation is founded in the Reach', await until(async () => !!(await frGet('nations/' + frUid)), 25000));
const rec = await frGet('nations/' + frUid);
check('with the Reach as its region', rec.fields.reg.stringValue === FR, rec.fields.reg.stringValue);
check('and its name', rec.fields.name.stringValue === 'Testerland', rec.fields.name.stringValue);
const frLook = await LOOK(P);
check('with the flag and the particulars of the player’s own nation, and no more', frLook === mineLook, frLook.slice(0, 150) + ' | ' + mineLook.slice(0, 150));
check('and nothing of its progress: it starts as a new nation does, its capital still to place', !(await P.evaluate(() => !!G.S.nation.loc)) && !!(await P.$('.fd-card')),
  await P.evaluate(() => JSON.stringify({ loc: G.S.nation.loc || null, pop: G.S.nation.pop, inbox: (G.S.nation.inbox || []).length })));
check('its summary is in the Reach’s database too', !!(await frGet('summaries/' + frUid)));
check('and nothing of it in the real world’s', (await nationDoc(frUid)) === null);

/* Region and world chat belong to the Reach's database, and the test nation can actually speak there. */
await P.click('.rgc-btn');
await P.waitForSelector('#rgc-dock:not([hidden])');
await P.fill('#rgc-x', 'Greetings from the test region.');
await P.press('#rgc-x', 'Enter');
check('the test nation can send a line in the Reach region chat', await until(async () => await P.$$eval('#rgc-list .rgc-l[data-id]', list => list.some(li => li.querySelector('.rgc-x')?.textContent === 'Greetings from the test region.')) && !(await text(P, '#rgc-msg')), 15000), await text(P, '#rgc-msg'));
const reachChatId = await P.$$eval('#rgc-list .rgc-l', list => list.find(li => li.querySelector('.rgc-x')?.textContent === 'Greetings from the test region.')?.dataset.id || '');
check('the line is stored only in the Reach database', !!reachChatId && !!(await frGet('rchat/forbidden/chat/' + reachChatId))
  && (await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/rchat/forbidden/chat/${reachChatId}`, { headers: OWNER })).status === 404);
await chatTab(P, 'world');
await sleep(1700);
await P.fill('#rgc-x', 'Greetings to the test world.');
await P.press('#rgc-x', 'Enter');
check('the test nation can also send to the Reach world chat', await until(async () => await P.$$eval('#rgc-list .rgc-l[data-id]', list => list.some(li => li.querySelector('.rgc-x')?.textContent === 'Greetings to the test world.')) && !(await text(P, '#rgc-msg')), 15000), await text(P, '#rgc-msg'));
const reachWorldId = await P.$$eval('#rgc-list .rgc-l', list => list.find(li => li.querySelector('.rgc-x')?.textContent === 'Greetings to the test world.')?.dataset.id || '');
check('the world line stays in the Reach database', !!reachWorldId && !!(await frGet('rchat/world/chat/' + reachWorldId))
  && (await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/rchat/world/chat/${reachWorldId}`, { headers: OWNER })).status === 404);
await P.click('[data-rgc="close"]');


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
check('this browser keeps the two nations apart', JSON.parse(copies.real).founded !== JSON.parse(copies.fr).founded && JSON.parse(copies.fr).reg === FR && JSON.parse(copies.real).reg !== FR,
  (copies.real && copies.real.slice(0, 60)) + ' | ' + (copies.fr && copies.fr.slice(0, 60)));
check('and the two accounts apart', copies.uid === uidP && copies.fruid === frUid, copies.uid + ' / ' + copies.fruid);
await nav(P, 'region');
check('the region’s own computer nations are its neighbours', await until(async () => /Nullmark|Errata|Palimpsest/.test(await text(P, '.main')), 20000), (await text(P, '.main')).slice(0, 200));
await P.screenshot({ path: OUT + '/forbidden-enter-inside.png' });

/* ── 3b. what a test session looks like on every page of it (PR 7) ── */
check('a test session wears the Reach’s own frame', (await frame(P)) === '1', String(await frame(P)));
for (const v of ['nation', 'region', 'settings']) {
  await goTo(P, v);
  check('the ' + v + ' page of a test session carries the banner, with the nation it is playing and the way home',
    await until(async () => (await view(P)) === v && /Forbidden Reach: test region/.test(await bar(P)), 15000)
    && /You are playing Testerland\./.test(await bar(P)) && (await sw(P)).bar === 1, (await bar(P)).slice(0, 170));
  const s = await sw(P);
  check('and the menu switch points home without a duplicate beside the nation’s name', s.control && !s.top && s.to === 'mine' && !s.off && s.menu >= 1, JSON.stringify(s));
  check('and the test nation’s name faint across it', /^url\(/.test(await mark(P)) && /Testerland/.test(await mark(P)), (await mark(P)).slice(0, 140));
}
/* Settings › Account: the switch again, and the watermark’s own switch, for this device */
await goTo(P, 'settings');
await until(async () => !!(await P.$('#set-fr')), 15000);
check('Settings › Account carries the switch and the watermark’s own switch', !!(await P.$('#set-fr .fr-sw')) && !!(await P.$('#set-fr [data-act="sg-fr-mark"]')), await text(P, '#set-fr'));
await P.click('.sg-rail [data-act="sg-tab"][data-v="account"]');
await P.click('#set-fr [data-act="sg-fr-mark"]');
check('turning the watermark off takes it off the page, and leaves the banner and the frame', await until(async () => !(await mark(P)), 10000)
  && /Forbidden Reach: test region/.test(await bar(P)) && (await frame(P)) === '1', await mark(P));
await P.click('#set-fr [data-act="sg-fr-mark"]');
check('and turning it on again puts it back', await until(async () => /^url\(/.test(await mark(P)), 10000));
/* on a phone, where the banner must show as well */
await P.setViewportSize({ width: 390, height: 844 });
await sleep(800);
check('on a phone the banner is there with the way home on it', await P.locator('.fr-bar').isVisible() && await P.locator('.fr-bar .fr-pill').isVisible(), await bar(P));
await P.screenshot({ path: OUT + '/forbidden-switch-phone.png' });
await P.setViewportSize({ width: 1280, height: 900 });
await sleep(500);
await goTo(P, 'nation');
await until(async () => (await view(P)) === 'nation', 15000);
await P.screenshot({ path: OUT + '/forbidden-switch-inside.png' });

/* ── 4. the way home, to the session that was waiting ── */
await goTo(P, 'forbidden');
await until(async () => !!(await P.$('[data-act="fbr-leave"]')), 15000);
check('the way home takes the tester home', await press(P, '[data-act="fbr-leave"]', 'the way home'));
await ready(P);
check('the way home brings the player back to their own account', await until(async () => (await who(P)).uid === uidP, 25000), JSON.stringify(await who(P)));
/* the page’s own state comes from connect(), which asks the server for a token of its own: waited for, not read once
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
check('and founds the admin’s test nation for them too', await until(async () => (await who(O)).nation === 'Ownerland', 40000), JSON.stringify(await who(O)));
check('an admin’s own test account has the Reach’s tools in there', await until(async () => (await who(O)).adm, 30000), JSON.stringify(await who(O)));
await goTo(O, 'forbidden');
check('and the page says so', await until(async () => /Your test account is an admin’s own/.test(await text(O, '.fbr-adm')), 15000), await text(O, 'main'));
check('and it is no admin of the real world: the portal is not its own', !(await who(O)).owner && !(await O.$('.adm-nav')), JSON.stringify(await who(O)));
await goTo(O, 'admin-forbidden');
await sleep(600);
check('the admin portal, typed in, is not theirs in there', !(await O.$('.fbra-t')) && !/Testers/.test(await text(O, 'main')), await view(O));

/* ── 5b. tester tools (part 0, PR 12): from the admin's own test account, to its own nation and to the tester's ── */
const toastsOf = p => p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));
const logOf = p => p.evaluate(() => (G.S.nation && G.S.nation.log || []).filter(l => l.k === 'frgift').map(l => l.a));
const ownFr = await O.evaluate(() => G.S.uid);
await goTo(O, 'nation');
await until(async () => (await view(O)) === 'nation', 15000);
check('the banner offers an admin’s own test account the tester tools', await until(async () => !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000));
await O.click('.fr-bar [data-act="frt-go"]');
check('on a page of their own', await until(async () => (await view(O)) === 'frtools' && !!(await O.$('.frt')), 15000), await view(O));
const picks = await O.$$eval('#frt-pick option', os => os.map(o => [o.value, o.textContent]));
check('with every test nation of the Reach to choose, their own first', picks[0] && picks[0][1] === 'Ownerland (yours)' && picks.some(x => x[0] === frUid && x[1] === 'Testerland'), JSON.stringify(picks));
await O.fill('#frt-gold', '12');
await O.click('[data-act="frt-gold"]');
check('a grant of gold is sent', await until(async () => /12 gold bars granted for Ownerland/.test(await text(O, '.frt')), 20000), await text(O, '.frt'));
check('and their own game takes it at once, with a line in its record', await until(async () => (await logOf(O)).some(a => /12 gold bars/.test(a)), 20000), JSON.stringify(await logOf(O)));
check('the bars are in its treasury', await until(() => O.evaluate(() => ((G.S.nation.au || {}).v || 0) >= 12), 10000), JSON.stringify(await O.evaluate(() => G.S.nation.au)));
/* (the game shows one toast at a time: this one may wait behind others) */
check('and the tester is told', await until(async () => /An admin granted Ownerland 12 gold bars/.test(await toastsOf(O)), 25000), await toastsOf(O));
await O.fill('#frt-food', '300'); await O.fill('#frt-iron', '40');
await O.click('[data-act="frt-mat"]');
check('materials too, as far as the stockpile takes them', await until(async () => (await logOf(O)).length >= 2, 20000), JSON.stringify(await logOf(O)));
await O.selectOption('#frt-era', '3');
await O.click('[data-act="frt-era"]');
check('a research era waits for the National Laboratory, and says so', await until(async () => /applied once your National Laboratory is founded/.test(await toastsOf(O)), 30000), await toastsOf(O));
check('and is not taken yet', await O.evaluate(() => (G.S.nation.frgd || []).length === 2), JSON.stringify(await O.evaluate(() => G.S.nation.frgd)));
const ownG = ((await frGet('frGrant/' + ownFr)) || {}).fields;
check('the grants are in the Reach’s database', !!ownG && ownG.g.arrayValue.values.map(v => v.mapValue.fields.k.stringValue).join() === 'gold,mat,era', JSON.stringify(ownG || null).slice(0, 300));
check('and none in the real world’s', (await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/frGrant/${ownFr}`, { headers: OWNER })).status === 404);
/* the tester's game is closed: the grant waits for it (checked when they come back in, part 6) */
await O.selectOption('#frt-pick', frUid);
await O.fill('#frt-gold', '5');
await O.click('[data-act="frt-gold"]');
check('a grant to the other tester is sent too', await until(async () => /5 gold bars granted for Testerland/.test(await text(O, '.frt')), 20000), await text(O, '.frt'));
/* a reset of the admin's own test nation: dissolved, and founded again at once */
await O.selectOption('#frt-pick', ownFr);
const foundedWas = await O.evaluate(() => G.S.nation.founded);
await O.click('[data-act="frt-reset-ask"]');
await O.click('[data-act="frt-reset"]');
check('a reset dissolves the admin’s test nation, and the Ministry founds it again', await until(async () => { const f = await O.evaluate(() => G.S.nation && G.S.nation.founded); return f > foundedWas && (await who(O)).nation === 'Ownerland'; }, 45000), JSON.stringify(await who(O)));
check('and the new nation takes none of the old one’s grants', await until(() => O.evaluate(() => !(G.S.nation.log || []).some(l => l.k === 'frgift') && !((G.S.nation.au || {}).v >= 12)
  /* the four grants before the reset, carried over as taken */ && (G.S.nation.frgd || []).length >= 4), 15000), JSON.stringify(await O.evaluate(() => ({ frgd: G.S.nation.frgd, au: G.S.nation.au }))));
await O.screenshot({ path: OUT + '/forbidden-tester-tools.png', fullPage: true });
await goTo(O, 'forbidden');
await until(async () => !!(await O.$('[data-act="fbr-leave"]')), 15000);
check('the way home takes the admin home', await press(O, '[data-act="fbr-leave"]', 'the admin’s way home'));
await ready(O);
check('and the way home gives the admin their own account and its portal back', await until(async () => { const w = await who(O); return w.uid === uidO && w.owner; }, 25000), JSON.stringify(await who(O)));
/* the portal's tester tools: their form is a lazy page (game/lazy/frtools.js; #784), fetched when a tester's row is opened */
await O.reload(); await ready(O);
await until(async () => (await who(O)).owner, 15000);
await goTo(O, 'admin-forbidden');
check('the portal lists the tester with a way to their tools', await until(async () => !!(await O.$(`.fbra-t [data-act="frt-open"][data-id="${frUid}"]`)), 20000), await text(O, 'main'));
check('whose form the game has not fetched yet', await O.evaluate(() => !(window.EdictumLazy && window.EdictumLazy.frtools) && ![...document.scripts].some(s => /\/lazy-frtools\./.test(s.src))));
await O.click(`.fbra-t [data-act="frt-open"][data-id="${frUid}"]`);
check('opening the row fetches it, and the form follows', await until(async () => /Tester tools: Testerland/.test(await text(O, '.frt-sec')) && !!(await O.$('.frt-sec #frt-gold')), 20000), await text(O, '.frt-sec'));
check('from a long-cached file of its own', await O.evaluate(() => [...document.scripts].some(s => /\/assets\/lazy-frtools\.[0-9a-f]{10}\.js$/.test(s.src))));

/* ── 6. the switcher in anger: in from the tester’s own page, and home to the page they left (PR 7) ── */
await goTo(P, 'trade');
check('on their own page the switch points into the Reach', await until(async () => (await view(P)) === 'trade' && (await sw(P)).to === 'fr', 15000)
  && !(await sw(P)).off && (await sw(P)).menu >= 1 && !(await P.$('.fr-bar')), JSON.stringify(await sw(P)));
check('and Settings › Account has it there too', await until(async () => { await goTo(P, 'settings'); return !!(await P.$('#set-fr .fr-sw')); }, 15000));
await goTo(P, 'trade');
await until(async () => (await view(P)) === 'trade', 15000);
check('the switch takes the tester into the Reach', await press(P, '.side-foot .fr-sw [data-v="fr"]', 'the switch in'));
await ready(P);
check('to the test nation that is already there, not a new one', await until(async () => (await reg(P)) === FR && (await who(P)).nation === 'Testerland', 30000) && (await who(P)).uid === frUid, JSON.stringify(await who(P)));
/* the Citadel Ares numbers (#785; docs/ca-config.md): the Reach's page follows its part's numbers, and an admin changes
   them in the portal (Numbers › Citadel Ares numbers, a lazy page), which reaches the open page at once */
const cfgOf = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.caCfg; return { drill: C.caCfg('drill.minutes'), bases: C.caCfg('bases.popFor'), spread: C.caCfg('battle.spread'), v: C.caCfgV('ca1'), on: Object.keys(C.CACFG.off), reads: C.CACFG.reads, err: C.CACFG.err }; });
check('in the Reach the page follows Citadel Ares 1’s numbers, with the defaults it was built with', await until(async () => { const c = await cfgOf(P); return c.on.join() === 'ca1' && c.reads >= 1 && c.drill === 10 && JSON.stringify(c.bases) === '[10000000,25000000,50000000,100000000]' && !c.err; }, 20000), JSON.stringify(await cfgOf(P)));
await goTo(O, 'admin-cacfg');
check('Numbers › Citadel Ares numbers lists every number, the one players must not see marked so', await until(async () => !!(await O.$('tr[data-cfga-row="drill.minutes"]')) && !!(await O.$('tr[data-cfga-row="battle.spread"] .cfga-sec')), 20000), await text(O, 'main'));
check('from a long-cached file of its own', await O.evaluate(() => [...document.scripts].some(s => /\/assets\/lazy-cacfg\.[0-9a-f]{10}\.js$/.test(s.src))));
await O.fill('#cfga-drill-minutes', '20');
await O.fill('#cfga-bases-popFor', '10000000, 25000000');
await O.fill('#cfga-battle-spread', '0.3');
await O.fill('#cfga-note', 'Tried in the Reach');
const cfgTyped = () => O.evaluate(() => JSON.stringify({ edit: window.EDICTUM_PROBE.caCfg.CFGA.edit, fields: [...document.querySelectorAll('.cfga-in')].map(i => [i.dataset.cfga, i.value]), focus: document.activeElement && document.activeElement.id }));
check('the save bar counts the three changes', await until(async () => /3 changes not saved yet/.test(await text(O, '#cfga-save')), 5000), (await text(O, '#cfga-save')) + ' ' + (await cfgTyped()));
await O.click('[data-act="cfga-save"]');
check('saving makes the next version, logged with the note', await until(async () => /Saved as version \d+: 3 numbers changed/.test(await text(O, '#cfga-save')) && /Tried in the Reach/.test(await text(O, '.cfga-log tbody tr:first-child')), 20000), await text(O, 'main'));
check('the tester’s open page has the new numbers at once, and never the one players must not see', await until(async () => { const c = await cfgOf(P); return c.drill === 20 && JSON.stringify(c.bases) === '[10000000,25000000]' && c.spread === undefined; }, 20000), JSON.stringify(await cfgOf(P)));
check('nor is it in the Reach’s copy the page reads', await P.evaluate(async () => { const s = await G.S.db.doc('caCfg/ca1').get(); const o = s.exists ? s.data().over : null; return !!o && o['drill.minutes'] === 20 && !('battle.spread' in o); }));
await O.screenshot({ path: OUT + '/ca-config-portal.png', fullPage: true });
/* back to the defaults, through the portal's own op, so the suite goes on as it was built */
const vNow = await O.evaluate(() => { const m = /Version (\d+)/.exec(document.querySelector('#cfga-ver')?.textContent || ''); return m ? +m[1] : 0; });
await O.evaluate(base => window.claude.use('admin').then(a => a.request({ op: 'caCfgSet', base, set: { 'drill.minutes': null, 'bases.popFor': null, 'battle.spread': null }, note: 'Back after the test' })), vNow);
check('and back to the defaults, which the page hears too', await until(async () => { const c = await cfgOf(P); return c.drill === 10 && JSON.stringify(c.bases) === '[10000000,25000000,50000000,100000000]'; }, 20000), JSON.stringify(await cfgOf(P)));
check('where the admin’s grant waiting for it is taken at once, with a line in its record', await until(() => P.evaluate(() => (G.S.nation.log || []).some(l => l.k === 'frgift' && /5 gold bars/.test(l.a))), 25000));
check('and a tester’s banner has no tester tools', !(await P.$('.fr-bar [data-act="frt-go"]')));
await goTo(P, 'region');
await until(async () => (await view(P)) === 'region' && !!(await P.$('.fr-bar .fr-pill')), 15000);
check('the banner’s own pill takes them home', await press(P, '.fr-bar .fr-pill', 'the switch home'));
await ready(P);
check('to their own nation', await until(async () => { const w = await who(P); return w.uid === uidP && w.nation === 'Testerland'; }, 25000), JSON.stringify(await who(P)));
check('and to the page they left, not the page they were on in the Reach', await until(async () => (await hash(P)) === '#trade' && (await view(P)) === 'trade', 20000), (await hash(P)) + ' / ' + await view(P));
check('with nothing of the Reach on it: no banner, no frame, no watermark', !(await P.$('.fr-bar')) && (await frame(P)) === null && !(await mark(P)), (await frame(P)) + ' / ' + await mark(P));
check('and the switch pointing in again', await until(async () => { const w = await sw(P); return w.control && !w.top && w.to === 'fr' && !w.off; }, 25000), JSON.stringify(await sw(P)));

/* ── 7. a clean case: a test nation dissolved in the Reach is founded again at once (PR 7) ── */
check('the switch takes the tester back in', await press(P, '.side-foot .fr-sw [data-v="fr"]', 'the switch in'));
await ready(P);
await until(async () => (await reg(P)) === FR && (await who(P)).nation === 'Testerland', 30000);
const wasFounded = await P.evaluate(() => G.S.nation.founded);
await goTo(P, 'settings');
/* the Danger zone is in the Account pane, and Settings draws every pane: the rail has to open this one */
await until(async () => !!(await P.$('#sg-tab-account')), 15000);
await P.click('#sg-tab-account');
await until(async () => !!(await P.$('#set-dissolve')), 15000);
check('the Danger zone says what follows a dissolve in there', /A new test nation is then founded for you/.test(await text(P, '#set-dissolve')), await text(P, '#set-dissolve'));
check('and it offers no way to delete the account itself', !(await P.$('#set-delete')) && !!(await P.$('#set-restart')));
await P.click('[data-act="dissolve-ask"]');
await P.fill('#dz-type', 'Testerland');
await P.click('[data-act="dissolve-confirm"]');
let sawCharter = false, sawWord = false;
const again = await until(async () => {
  if (await P.$('#d-name')) sawCharter = true;
  if (await P.$('.fr-found')) sawWord = true;
  const f = await P.evaluate(() => (G.S.nation && G.S.nation.founded) || 0);
  return !!f && f !== wasFounded;
}, 60000);
check('the dissolved test nation is founded again at once, and the tester never meets the charter', again && !sawCharter,
  JSON.stringify({ again, sawCharter, sawWord, nation: (await who(P)).nation }));
check('the new one is the player’s own name, flag and particulars again', (await who(P)).nation === 'Testerland' && (await LOOK(P)) === mineLook, (await LOOK(P)).slice(0, 150));
check('and starts as a new nation does, its capital to place', !(await P.evaluate(() => !!G.S.nation.loc)), await P.evaluate(() => JSON.stringify({ loc: G.S.nation.loc || null, founded: G.S.nation.founded })));
/* the record follows the page by a moment: the new nation saves as any new one does */
check('the Reach holds the new one, in the Reach’s own region', await until(async () => {
  const r = await frGet('nations/' + frUid);
  return !!r && r.fields.name.stringValue === 'Testerland' && r.fields.reg.stringValue === FR;
}, 30000), JSON.stringify((await frGet('nations/' + frUid) || {}).fields ? 'written' : null));
const mineNow = ((await nationDoc(uidP)).rec || {});
check('and the player’s own nation never stirred', mineNow.capital === 'Ashford' && mineNow.name === 'Testerland', JSON.stringify({ capital: mineNow.capital, name: mineNow.name }));

/* ── 8. the Shop in there: everything to try, nothing to buy (PR 8) ── */
await goTo(P, 'shop');
await until(async () => (await view(P)) === 'shop' && !!(await P.$('.fr-shop')), 20000);
check('the Shop page in a test session says everything there is the tester’s', /Forbidden Reach: everything here is yours/.test(await text(P, '.fr-shop'))
  && /Nothing is for sale in here/.test(await text(P, '.fr-shop')), await text(P, '.fr-shop'));
/* a card's picture and its name open its drawer, which is browsing, not buying: what buys is the checkout button,
   the basket's and the gift box's */
const buys = p => p.evaluate(() => {
  const shown = s => [...document.querySelectorAll(s)].filter(x => x.offsetParent !== null).length;
  return { buy: shown('.shop-buy'), gift: shown('.shop-gift'), giftbuy: shown('[data-act="shop-gift-buy"]') };
});
check('with nothing to buy on it', Object.values(await buys(P)).every(n => n === 0), JSON.stringify(await buys(P)));
check('and no price on it either', (await P.$$eval('.shop-price', b => b.filter(x => x.offsetParent !== null).length)) === 0,
  await P.$$eval('.shop-price', b => b.length + ' prices in the page, none of them shown'));
check('the packs’ tab says every one is theirs', /Every pack the Bureau sells is yours already/.test(await text(P, '.shop-empty')), await text(P, '.shop-empty'));
await P.evaluate(() => document.querySelector('.shp-tabs [data-v="mine"]').click());await P.waitForSelector('.shp-rows .shop-cd-own');
check('and every item is in the tester’s wardrobe', await P.evaluate(() => document.querySelectorAll('.shp-rows .shop-cd-own').length > 5),
  await P.evaluate(() => document.querySelectorAll('.shop-cd-own').length + ' items in the wardrobe'));
/* fair play (#868, docs/shop.md › Fair play): Citadel Ares 1 is on in the Reach, so the Shop's heading says its looks for the armed forces are paint schemes */
check('the Shop’s heading says what it never sells, and that its army looks are paint schemes', /Nothing in the Shop or the Club gives units, materials, gold, rare materials or queue slots, or shortens a timer\. Its looks for the armed forces are called paint schemes/.test(await text(P, '.shop-vh .shop-fair[data-ca="ca1"]')),
  await text(P, '.shop-vh'));
await until(async () => !!(await P.$('.fr-bar .fr-pill')), 15000);
check('the way home from the Shop', await press(P, '.fr-bar .fr-pill', 'the switch home'));
await ready(P);
await goTo(P, 'shop');
check('and the player’s own Shop says nothing of the Reach', await until(async () => (await view(P)) === 'shop' && !(await P.$('.fr-shop')), 25000)
  && !/Yours in the Reach/.test(await text(P, 'main')), await text(P, 'main'));
check('nor of paint schemes: a real region’s Shop is as it was while Citadel Ares 1 is off', !(await P.$('.shop-fair')) && !/paint schemes/.test(await text(P, 'main')), await text(P, '.shop-vh'));

/* ── 8b. nothing fades in the Reach, and the days spent in there keep the real nation awake (PR 8b) ── */
/* 8 left the tester on their own side, so this one goes back in, as the switch does anywhere */
check('the switch takes the tester back into the Reach', await press(P, '.side-foot .fr-sw [data-v="fr"]', 'the switch in'));
await ready(P);
await until(async () => (await reg(P)) === FR && (await who(P)).nation === 'Testerland', 30000);
/* what the page's own fade clock makes of a nation nobody has touched for `days`: a record of its own, so nothing the
   page is holding is disturbed. withId gives it this player's uid, which is how the clock finds a hold for it. */
const fadeAt = (p, days, withId = false) => p.evaluate(([d, id]) => {
  const F = window.EDICTUM_PROBE.FADE(), now = Date.now();
  const n = { name: 'Fading', updatedAt: now - d * 86400000, founded: now - 400 * 86400000, ...(id ? { _civicId: G.S.uid } : {}) };
  const c = F.fadeClock(n, now);
  return { stage: F.fadeStage(n, now), held: !!(c && c.held), asleep: F.isDormant(n, now), hold: F.FH.u[G.S.uid] || 0 };
}, [days, withId]);
const holdOf = async uid => {
  const r = await restGet('fadeHold/' + uid);
  return r.status === 200 && r.body.fields ? r.body.fields : null;
};

await goTo(P, 'forbidden');
await until(async () => (await view(P)) === 'forbidden', 15000);
check('the Reach’s page tells the tester that nothing fades in there', /Nothing fades in here either/.test(await text(P, '.fbr-fade')), await text(P, '.fbr-fade'));
const old = await fadeAt(P, 120);
check('and the clock stands still: a test nation nobody has touched for 120 days is Active', old.stage === 'active' && old.held && !old.asleep, JSON.stringify(old));
const reachStages = await P.evaluate(() => [14, 25, 35, 50, 250].map(d => {
  const F = window.EDICTUM_PROBE.FADE(), now = Date.now();
  return F.fadeStage({ name: 'F', updatedAt: now - d * 86400000 - 1000, founded: now - 400 * 86400000 }, now);
}));
check('no stage of the fade is reached in there at all', reachStages.every(x => x === 'active'), reachStages.join(','));
const credit = await until(() => holdOf(uidP), 25000);
const realReg = ((await nationDoc(uidP)) || {}).reg;
check('the saves in the Reach wrote a hold for the tester’s own nation, in (default)', !!credit && credit.fr && credit.fr.integerValue === '1'
  && Number(credit.u.integerValue || credit.u.doubleValue) > Date.now() - 3600000, JSON.stringify(credit));
check('in the region their own nation is in, whose holds their own game listens to', !!credit && credit.reg.stringValue === realReg, (credit && credit.reg.stringValue) + ' / ' + realReg);
check('and nothing of the kind in the Reach’s own database', !(await frGet('fadeHold/' + uidP)) && !(await frGet('fadeHold/' + frUid)));

check('the tester goes home', await press(P, '[data-act="fbr-leave"]', 'the way home'));
await ready(P);
await until(async () => (await who(P)).uid === uidP, 25000);
const ownFade = await until(async () => { const f = await fadeAt(P, 40, true); return f.hold > 0 ? f : null; }, 25000);
check('their own game has the hold, from their own region’s holds', !!ownFade, JSON.stringify(await fadeAt(P, 40, true)));
check('so their own nation is Active after 40 days unplayed, not fading', !!ownFade && ownFade.stage === 'active', JSON.stringify(ownFade));
/* and outside the Reach the clock runs: what stage it has reached depends on the soft start (FADE.epoch), so the
   check is that it has left Active at all, which in the Reach it never does */
const stranger = await fadeAt(P, 120);
check('and the real world fades as it always did for a nation nobody holds', stranger.stage !== 'active' && !stranger.held, JSON.stringify(stranger));
check('the Reach’s own word is nowhere on their own page', await (async () => { await goTo(P, 'forbidden'); return await until(async () => (await view(P)) === 'forbidden', 15000) && !(await P.$('.fbr-fade')); })());

/* ───────── 9b: the region clock, on the page (part 0, PR 9b) ─────────
   The tester is home again after 8b, so this one goes back in. In the Reach a span of the region's own time takes a
   quarter of the real time, which is what the page draws its countdowns from: the next edict of a half-hourly desk is
   under eight minutes away, and a building of eight hours would be two. Outside, nothing is scaled at all. */
check('the switch takes the tester back into the Reach', await press(P, '.side-foot .fr-sw [data-v="fr"]', 'the switch in'));
await ready(P);
await until(async () => (await reg(P)) === FR && (await who(P)).in === true, 30000);
const clock = p => p.evaluate(() => { const f = window.EDICTUM_PROBE.fbr; const H = 3600000;
  return { speed: f.regionSpeed(G.WAKE().REG.id), work: f.regMs(8 * H), real: f.regionMs('meridian', 8 * H), gap: f.regMs(30 * 60000), freq: G.S.nation && G.S.nation.freq }; });
const fast = await clock(P);
check('in the Reach a work of eight hours takes two', fast.speed === 4 && fast.work === 2 * 3600000, JSON.stringify(fast));
check('and a real region is untouched, asked from in there', fast.real === 8 * 3600000, JSON.stringify(fast));
check('the edict desk keeps the same pace: a half-hourly desk every seven and a half minutes', fast.gap === 450000, JSON.stringify(fast));
/* the desk of a test session really is filling at that pace: it is at its cap within the run, and the game's own
   clock for it is the region's (the edicts page draws its countdown from the same regMs) */
await goTo(P, 'issues');
await until(async () => (await view(P)) === 'issues', 15000);
const deskNow = await P.evaluate(() => ({ dn: (G.S.nation.inbox || []).length, gap: window.EDICTUM_PROBE.fbr.regMs((G.S.nation.freq || 30) * 60000) }));
check('the desk of a test session fills at the region\'s pace, not the world\'s', deskNow.dn > 0 && deskNow.gap === Math.round((fast.freq || 30) * 60000 / 4), JSON.stringify(deskNow));
/* a road built in there takes a quarter of its length too, and the record keeps it when it is read again (bug report
   FR-VIT-HWCM, 13 Dec 2026: the tester's roads and bridge were all gone once the page read the record again, because
   mpRouteShape asked for the full length on the real clock). It is stamped as the page's builders stamp one
   (mpBuildRoute: d = now + regMs(steps × 15 minutes)), on two hexes of land side by side: the record's normaliser asks
   for a route's shape, not for a city at its end. Built only once the page has read the test nation's own save: a second
   after the switch in, the page still shows its copy from the last visit, and a change made on that copy is set aside for
   the newer save, with a word to the player (CI, 22 and 23 Dec 2026: no road). No player builds a road in a second. */
await P.waitForFunction(() => G.S.ownIn === true, null, { timeout: 30000 });
const roadIn = await P.evaluate(() => {
  const M = G.HMB().MAP, f = window.EDICTUM_PROBE.fbr; let a = -1, b = -1;
  for (let c = 0; c < M.N && a < 0; c++) if (M.T[c] >= 2) for (let k = 0; k < 6; k++) { const x = M.nbr[c * 6 + k]; if (x >= 0 && M.T[x] >= 2) { a = c; b = x; break; } }
  const now = Date.now(), r = { id: 'net-e2e-reach', k: 'road', a, b, path: [a, b], t: now, d: now + f.regMs(15 * 60000), reg: G.S.nation.reg };
  const n = G.clone(G.S.nation); n.infra = [r]; G.commit(n); G.PG.saveSoon();
  return { r, shaped: !!window.EDICTUM_PROBE.frNet.mpRouteShape(r) };
});
check('a road of the Reach is a quarter of an hour a hex, and has the shape of a route', roadIn.r.a >= 0 && roadIn.r.d - roadIn.r.t === 225000 && roadIn.shaped, JSON.stringify(roadIn));
check('the road is saved', await until(() => P.evaluate(() => !G.S.nation._dirty && (G.S.nation.infra || []).some(r => r.id === 'net-e2e-reach')), 20000),
  JSON.stringify(await P.evaluate(() => ({ waiting: !!G.S.nation._dirty, rev: G.S.nation._rev, infra: (G.S.nation.infra || []).map(r => r.id), health: window.__edictum.saveHealth }))));
await P.reload(); await ready(P);
await until(async () => (await reg(P)) === FR && (await who(P)).in === true, 30000);
await sleep(3000);
const roadAfter = await P.evaluate(() => (G.S.nation.infra || []).map(r => r.id + ':' + r.reg));
check('and is still in the test nation’s record after the page reads it again', roadAfter.includes('net-e2e-reach:' + FR), JSON.stringify(roadAfter));
/* the way home is on the Reach's own page, where the tester came in */
await goTo(P, 'forbidden');
await until(async () => (await view(P)) === 'forbidden' && !!(await P.$('[data-act="fbr-leave"]')), 15000);
check('the tester goes home again', await press(P, '[data-act="fbr-leave"]', 'the way home'));
await ready(P);
await until(async () => (await who(P)).uid === uidP, 25000);
const outside = await clock(P);
check('and at home a work of eight hours takes eight', outside.speed === 1 && outside.work === 8 * 3600000, JSON.stringify(outside));

/* ───────── 14a: the Report a bug button, on every page (part 0, PR 14a) ─────────
   The tester is home after 9b, where the button is nowhere. Inside the Reach it is in the banner's top right corner on
   every page, above everything else there, on a phone too:
   pressing it takes a picture of the screen before the sheet opens, no report goes without one, and what the sheet
   lists is what the team is given. The report is the Reach's own, in the Reach's own database, numbered FR-VIT, and
   the real world's records hold nothing of it. */
const bugBtn = p => p.evaluate(() => !!document.querySelector('.fr-bar .fr-bug-b'));
/* where the button is: in the banner, at its top right, the banner's own words and pill clear of it, and nothing over it */
const bugAt = p => p.evaluate(() => {
  scrollTo(0, 0);
  const bar = document.querySelector('.fr-bar'), b = bar && bar.querySelector('.fr-bug-b'); if (!b) return null;
  const r = b.getBoundingClientRect(), br = bar.getBoundingClientRect(), s = getComputedStyle(b);
  const clear = [...bar.children].filter(x => x !== b).every(x => x.getBoundingClientRect().right <= r.left + 0.5);
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const shown = [...b.children].filter(x => getComputedStyle(x).display !== 'none').map(x => x.textContent).join(' ');
  return { pos: s.position, z: Number(s.zIndex), right: Math.round(br.right - r.right), top: Math.round(r.top - br.top),
    inside: r.bottom <= br.bottom + 0.5, clear, onTop: !!top && b.contains(top), shown };
});
const bugOk = a => !!a && a.pos === 'absolute' && a.z >= 3000 && a.right >= 0 && a.right <= 24 && a.top >= 0 && a.top <= 12 && a.inside && a.clear && a.onTop;
check('at home there is no Report a bug button, as there never was', (await bugBtn(P)) === false);
check('the switch takes the tester back into the Reach', await press(P, '.side-foot .fr-sw [data-v="fr"]', 'the switch in'));
await ready(P);
await until(async () => (await reg(P)) === FR && (await who(P)).in === true, 30000);
await until(async () => await bugBtn(P), 15000);
const at1 = await bugAt(P);
check('in a test session the button is in the banner, at its top right', bugOk(at1) && at1.shown === '◉ Report a bug', JSON.stringify(at1));
check('and no longer in a corner of the screen', await P.evaluate(() => !document.querySelector('#fr-bug-root .fr-bug-b')));
await goTo(P, 'issues');
await until(async () => (await view(P)) === 'issues', 15000);
const at2 = await bugAt(P);
check('and on the next page too, in the same place', bugOk(at2), JSON.stringify(at2));
await P.screenshot({ path: OUT + '/forbidden-bug-banner.png', clip: { x: 0, y: 0, width: 1280, height: 160 } });
/* on a phone it says Bug, in the banner's top right corner, with the banner's words wrapped clear of it */
await P.setViewportSize({ width: 390, height: 844 });
await sleep(800);
const at3 = await bugAt(P);
check('on a phone it is there too, saying Bug', bugOk(at3) && at3.shown === '◉ Bug', JSON.stringify(at3));
await P.screenshot({ path: OUT + '/forbidden-bug-banner-phone.png', clip: { x: 0, y: 0, width: 390, height: 260 } });
await P.setViewportSize({ width: 1280, height: 900 });
await sleep(500);
/* a token in this browser and a line the tester typed: a report carries neither */
await P.evaluate(() => { try { localStorage.setItem('edictum.test.token', 'TOKEN-SHOULD-NEVER-TRAVEL'); } catch (e) {} window.__typed = 'SECRET-TYPED-LINE'; });
await P.click('.fr-bar .fr-bug-b');
await until(async () => await P.evaluate(() => !!document.querySelector('.fr-bug-card')), 20000);
const shot = await P.evaluate(() => { const i = document.querySelector('.fr-bug-shot img'); return i ? { src: (i.getAttribute('src') || '').slice(0, 24), w: i.naturalWidth || 0 } : null; });
check('pressing it opens the sheet with a picture of the screen already taken', !!shot && shot.src.startsWith('data:image/'), JSON.stringify(shot));
await P.click('[data-act="fr-bug-send"]');
check('a report with no words is refused', await P.evaluate(() => !!document.querySelector('.fr-bug-card .err') && !window.EDICTUM_PROBE.fbr.FR_BUG.sent));
/* what the sheet lists is what goes: the rows under What we send are the report's own technical details */
await P.fill('#fr-bug-what', 'The edict desk drew nothing at all.');
await P.fill('#fr-bug-exp', 'An edict to decide.');
await P.click('[data-act="fr-bug-sev"][data-v="blocked"]');
/* 14b: a box round what is wrong and an arrow at it, dragged across the picture, which the team gets drawn in */
const marksBox = () => P.$eval('#fr-bug-root .fr-bug-marks', e => { e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
async function drag(tool, from, to) {
  await P.click(`[data-act="fr-bug-tool"][data-v="${tool}"]`);
  const b = await marksBox(), at = ([fx, fy]) => [b.x + b.w * fx, b.y + b.h * fy];
  await P.mouse.move(...at(from)); await P.mouse.down();
  await P.mouse.move(...at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]), { steps: 4 }); await P.mouse.move(...at(to), { steps: 4 });
  await P.mouse.up();
}
await drag('box', [0.2, 0.2], [0.6, 0.5]);
await drag('arrow', [0.85, 0.85], [0.65, 0.58]);
const drawn = await P.evaluate(() => ({ marks: window.EDICTUM_PROBE.fbr.FR_BUG.marks.map(m => m.k), rect: document.querySelectorAll('.fr-bug-marks rect').length, line: document.querySelectorAll('.fr-bug-marks line').length }));
check('a box and an arrow are drawn on the picture, over it in the sheet', drawn.marks.join() === 'box,arrow' && drawn.rect === 1 && drawn.line === 1, JSON.stringify(drawn));
await P.screenshot({ path: OUT + '/forbidden-bug-marks.png' });
const shown = await P.evaluate(() => [...document.querySelectorAll('#fr-bug-env dt')].map(dt => dt.textContent + ': ' + dt.nextElementSibling.textContent).join('\n'));
await P.click('[data-act="fr-bug-send"]');
const tid = await until(async () => await P.evaluate(() => window.EDICTUM_PROBE.fbr.FR_BUG.sent || null), 25000);
check('the report goes, and its number says where it came from', /^FR-VIT-[A-Z0-9]{4}$/.test(String(tid)), String(tid));
check('the sheet closes once it is away', await P.evaluate(() => !document.querySelector('.fr-bug-card') && !!document.querySelector('.fr-bug-b')));
const doc14 = await until(async () => await frGet('bugs/' + tid), 25000);
const f14 = doc14 && doc14.fields;
check('it is in the Reach’s own database, with the region on it and a picture beside it', !!f14 && f14.reg.stringValue === FR
  && f14.img.booleanValue === true && !!(await frGet('bugImg/' + tid)), JSON.stringify(f14 && Object.keys(f14)));
/* asked of the real world's own database with the keys to it, not as a stranger the rules would refuse anyway */
const defGet = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { headers: OWNER }).then(r => r.status === 200 ? r.json() : null);
check('and the real world’s records hold nothing of it', !(await defGet('bugs/' + tid)) && !(await defGet('bugImg/' + tid))
  && !(await defGet('bugTicketKeys/' + tid)));
const env14 = (f14 && f14.env.stringValue) || '', said = (f14 && f14.x.stringValue) || '';
check('what the sheet listed is what was sent, line for line', env14 === shown, env14.slice(0, 120) + ' || ' + shown.slice(0, 120));
check('the report carries the page, the words and how bad it is', /What happened:\nThe edict desk drew nothing at all\./.test(said)
  && /How bad: I can’t go on/.test(said) && f14.where.stringValue === 'issues', said.slice(0, 160));
/* the trail is what the tester did in the game: the press of the banner's button is not one of those steps */
check('and the press of the Report a bug button is no step of its trail', !!env14 && !/fr-bug-open|“Report a bug”/.test(env14), (env14.split('\n').find(l => /^Last|^Did|trail/i.test(l)) || '').slice(0, 200));
/* 14b: the server's own build is in the report, and it is this checkout's server source */
const srvBuild = (/^Server: .* · build ([0-9a-f]{10})$/m.exec(env14) || [])[1];
check('the report names the server’s own build, which is the server source it ran', srvBuild === serverBuildOf(fileURLToPath(new URL('../functions/', import.meta.url))), env14.split('\n').find(l => l.startsWith('Server')));
const img14 = await frGet('bugImg/' + tid);
const pink = !img14 ? -1 : await P.evaluate(async ([d, m, fx, fy]) => {
  const im = new Image(); im.src = `data:${m};base64,${d}`; await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const a = g.getImageData(Math.round(im.naturalWidth * fx) - 3, Math.round(im.naturalHeight * fy) - 3, 7, 7).data; let hit = 0;
  for (let i = 0; i < a.length; i += 4) if (a[i] > 170 && a[i + 1] < 110 && a[i + 2] > 40 && a[i + 2] < 180) hit++;
  return hit;
}, [img14.fields.d.stringValue, img14.fields.m.stringValue, 0.4, 0.2]);
check('and the box the tester drew is drawn into the picture the team is sent', pink > 0, String(pink));
check('no token of this browser and nothing typed into the page is anywhere in it',
  !/TOKEN-SHOULD-NEVER-TRAVEL|SECRET-TYPED-LINE/.test(env14 + said + (f14.ti.stringValue || '')));
check('the tester’s own list of reports names it by its number', await (async () => {
  await goTo(P, 'bugs');
  await until(async () => (await view(P)) === 'bugs', 15000);
  return await until(async () => (await text(P, '.bg-mine, main')).includes(String(tid)), 20000);
})());

/* ───────── 14b: the team's side, on the admin portal's Bug reports page (part 0, PR 14b) ─────────
   A real player's report and the tester's are on one page, the Reach's tagged and filtered by where it came from.
   The admin confirms it and marks it fixed with a note, from their own tab at home: all of it is written in the
   Reach's own database, the letter that tells the tester with it, and the tester inside the Reach is told. The real
   world's records hold none of it. */
const realId = await Q.evaluate(() => window.claude.use('bugs').then(a => a.send({ ti: 'The trade page is slow', x: 'It takes a while to open.', where: 'trade', often: 'once', env: 'Game version: test', name: 'Passerland', reg: G.WAKE().REG.id }, null)));
check('a real player reports a bug at home, as ever', /^VIT-[A-Z0-9]{5}$/.test(String(realId)) && !!(await defGet('bugs/' + realId)), String(realId));
await goTo(O, 'admin-bugs');
await until(async () => (await view(O)) === 'admin-bugs', 15000);
const listed = () => O.evaluate(() => [...document.querySelectorAll('#dk-rows .dk-r')].map(tr => ({ t: tr.dataset.id || '', fr: tr.classList.contains('dk-fr') && !!tr.querySelector('.fr-bug-tag') })));
const both = async () => { const l = await listed(); return l.some(x => x.t.startsWith(tid) && x.fr) && l.some(x => x.t.startsWith(realId) && !x.fr); };
check('the portal lists the tester’s report beside the real one, wearing the Reach’s tag', await until(async () => {
  if (await both()) return true;
  const r = await O.$('[data-act="bga-refresh"]'); if (r && !(await r.isDisabled())) await r.click();
  return false;
}, 30000), JSON.stringify(await listed()));
check('and the menu counts the new ones of both', await until(async () => /Bug reports 2/.test(await text(O, '.adm-nav-group[aria-label="Today"]')), 15000), await text(O, '.adm-nav-group[aria-label="Today"]'));
await O.click('[data-act="dk-view"][data-v="reach"]');
check('the Forbidden Reach view: the tester’s report alone', await until(async () => { const l = await listed(); return l.length === 1 && l[0].t.startsWith(tid); }, 10000), JSON.stringify(await listed()));
await O.click('[data-act="dk-view"][data-v="open"]');
await O.fill('#dk-q', 'from:real');
check('searched for from:real, the real one alone', await until(async () => { const l = await listed(); return l.length === 1 && l[0].t.startsWith(realId); }, 10000), JSON.stringify(await listed()));
await O.fill('#dk-q', '');
await O.click('[data-act="dk-view"][data-v="reach"]');
await until(async () => (await listed()).length === 1, 10000);
await O.click(`#dk-rows .dk-r[data-id="${tid}"] .dk-ti`);
await O.waitForSelector('.dk-tk');
const card = await text(O, '.dk-tk');
check('its ticket offers no Inspect and no public known bugs, and says where its answers go', !(await O.$('.dk-tk [data-act="admin-inspect"]')) && !(await O.$('.dk-tk [data-act="kba-from"]'))
  && !(await O.$('.dk-tk [data-act="bga-link"]')) && /a test nation of the Forbidden Reach/.test(card) && /Testerland/.test(card), card.slice(0, 200));
check('its picture loads by itself from the Reach’s own database', await until(() => O.$eval('.bga-shot img', i => i.complete && i.naturalWidth > 0).catch(() => false), 20000));
await O.screenshot({ path: OUT + '/forbidden-bug-portal.png', fullPage: true });
const frList = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/forbidden/documents/${path}`, { headers: OWNER }).then(r => r.json()).then(j => j.documents || []);
const defList = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { headers: OWNER }).then(r => r.json()).then(j => j.documents || []);
/* from before the team answers, the tester's page keeps every notice it shows, and where the shim's mark of what the
   player was told is written (CI 12 Dec 2026, PRs #1083 and #1089: the mark was already set before the reload). The
   game's own #toast and the shim's (src/shim.js toast: a div.toast of its own, no id) both: the shim's notice of the fix
   comes 7 s after a load, so when the tester's page was loaded just before the team answered, it is told then, before
   the reload, by the shim's toast (CI 13 Dec 2026, PR #1104: the mark set by bugsCheck, no #toast, check failed) */
const watchTester = () => { window.__toastsEarly = []; window.__bugSeenBy = [];
  const t = () => { for (const e of new Set([document.getElementById('toast'), ...document.querySelectorAll('.toast')])) if (e && !e.hidden && e.textContent && !window.__toastsEarly.includes(e.textContent)) window.__toastsEarly.push(e.textContent); };
  new MutationObserver(t).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (/^edictum\.bugs/.test(String(k))) window.__bugSeenBy.push(k + '=' + v + ' @' + Date.now() + ' ' + String(new Error().stack || '').split('\n').slice(2, 6).map(x => x.trim()).join(' < ')); return set.apply(this, arguments); };
  const rm = Storage.prototype.removeItem;
  Storage.prototype.removeItem = function (k) { if (/^edictum\.bugs/.test(String(k))) window.__bugSeenBy.push(k + ' removed @' + Date.now() + ' ' + String(new Error().stack || '').split('\n').slice(2, 6).map(x => x.trim()).join(' < ')); return rm.apply(this, arguments); };
};
await P.evaluate(watchTester);
await O.selectOption(`#dk-st-${tid}`, 'seen');
await O.click(`[data-act="dk-st-set"][data-id="${tid}"]`);
check('confirming it is written in the Reach, with the letter that tells the tester', await until(async () => (await frGet('bugs/' + tid))?.fields?.st?.stringValue === 'seen'
  && (await frList(`bugLetters/${frUid}/items`)).some(d => d.fields.st?.stringValue === 'seen'), 20000));
check('and lists it on the Reach’s own known bugs, never the public list', !!(await frGet('known/' + tid)) && !(await defGet('known/' + tid)));
await O.click(`.dk-acts [data-act="dk-write"][data-st="fixed"][data-id="${tid}"]`);
check('Resolve opens the reply to the tester with Fixed chosen', await until(async () => await O.$eval(`#dk-cst-${tid}`, s => s.value).catch(() => '') === 'fixed' && /Reply to the tester/.test(await text(O, '.dk-comp'))));
await O.fill(`#dk-cx-${tid}`, 'Fixed in the next build. Thank you!');
await O.click(`[data-act="dk-send"][data-id="${tid}"]`);
check('marking it fixed says so on the page', await until(async () => /is now marked Resolved, with your reply/.test(await text(O, '.adm-main')), 20000), await text(O, '.adm-main'));
check('its resolution and the change are kept in the Reach’s own staff record', await until(async () => (await frGet('bugStaff/' + tid))?.fields?.res?.stringValue === 'fixed', 20000) && !(await defGet('bugStaff/' + tid)));
const fixed14 = await until(async () => { const f = (await frGet('bugs/' + tid))?.fields; return f?.st?.stringValue === 'fixed' ? f : null; }, 20000);
check('the report is fixed in the Reach, with the note and the admin who did it', !!fixed14 && /next build/.test(fixed14.note.stringValue) && fixed14.uby.stringValue === uidO);
check('and the letter that tells the tester carries the note', (await frList(`bugLetters/${frUid}/items`)).some(d => d.fields.st?.stringValue === 'fixed' && /next build/.test(d.fields.x?.stringValue || '')));
check('the real world’s records hold none of it: no report, no letter, no conversation, no known bug', !(await defGet('bugs/' + tid)) && !(await defGet('known/' + tid))
  && (await defList(`bugLetters/${frUid}/items`)).length === 0 && (await defList(`bugThreads/${tid}/items`)).length === 0);
check('and the real report is untouched', (await defGet('bugs/' + realId))?.fields?.st?.stringValue === 'new');
/* the tester, still in the Reach, is told at their next load and reads the team's note on their own page */
/* the notice comes 7 s after the load and stays about 11 s (src/shim.js bugsCheck): on a slow runner the Reach can take
   longer than that to say the tester is in, so every notice since the load is kept, not only those still showing */
const toasts = p => p.evaluate(() => [...(window.__toastsSeen || []), ...[...document.querySelectorAll('.toast')].map(t => t.textContent)].join(' | '));
await P.addInitScript(() => { window.__toastsSeen = []; new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.classList && n.classList.contains('toast')) window.__toastsSeen.push(n.textContent); }).observe(document, { childList: true, subtree: true }); });
/* the shim's two marks (src/shim.js LS_BUG, LS_BUG_SEEN): no notice comes without the first, nor for a change no later
   than the second. CI 12 Dec 2026 (PR #1083) once saw no notice at all, so a failure says what they were */
const bugMarks = p => p.evaluate(() => ({ bugs: localStorage.getItem('edictum.bugs'), seen: localStorage.getItem('edictum.bugs.seen') })).catch(e => String(e));
const marksBefore = await bugMarks(P);
/* what the tester's page showed and said before it goes: its own list of reports was open when the team answered */
const early = await P.evaluate(() => ({ toasts: (window.__toastsEarly || []).join(' | '), by: (window.__bugSeenBy || []).slice(-6) })).catch(e => ({ toasts: '', by: [String(e)] }));
const pageBefore = await text(P, '.bg-mine');
await goTo(P, 'nation');
await P.reload(); await ready(P);
await until(async () => (await reg(P)) === FR && (await who(P)).in === true, 30000);
const fixedSaid = /Your bug report “.+” is now marked Resolved/;
const toldFixed = fixedSaid.test(early.toasts) || await until(async () => fixedSaid.test(await toasts(P)), 25000);
/* or the tester's own list, open on their page, read the change before the reload and showed it Resolved: the shim then
   counts it as told (bugsSeen), and rightly gives no second notice at the next load */
const utMs = Date.parse((await frGet('bugs/' + tid))?.fields?.ut?.timestampValue || '') || 0;
const onPage = !toldFixed && marksBefore && marksBefore.bugs === null && Number(marksBefore.seen) >= utMs && utMs > 0 && pageBefore.includes('Resolved ' + tid);
check('the tester is told theirs is fixed', toldFixed || onPage, toldFixed ? 'by a notice' : JSON.stringify({ onPage, toasts: await toasts(P), early, before: marksBefore,
  after: await bugMarks(P), ut: utMs, page: pageBefore.slice(0, 160), view: await view(P) }).slice(0, 2400));
await goTo(P, 'bugs');
await until(async () => (await view(P)) === 'bugs', 15000);
check('and their own page shows it Fixed, with the team’s note', await until(async () => { const t = await text(P, '.bg-mine'); return t.includes('Resolved ' + tid) && /The Edictum team.*Fixed in the next build/s.test(t); }, 20000), await text(P, '.bg-mine'));
await P.screenshot({ path: OUT + '/forbidden-bug-fixed.png', fullPage: true });

/* home again, and the button goes with the session */
await goTo(P, 'forbidden');
await until(async () => (await view(P)) === 'forbidden' && !!(await P.$('[data-act="fbr-leave"]')), 15000);
check('the tester goes home once more', await press(P, '[data-act="fbr-leave"]', 'the way home'));
await ready(P);
await until(async () => (await who(P)).uid === uidP, 25000);
check('and at home the button is gone again', (await bugBtn(P)) === false);

/* ───────── a report the Reach got before it numbered its own (FR-VIT-, 14a, 10 December 2026) ─────────
   It has a plain VIT- number and lives in the Reach's database. The desk knew a Reach report by its number alone, asked
   (default) for it, and Resolve said "Report not found" (VIT-FBFXN, 12 December 2026), while Fixed by, the owner and
   the priority were kept in (default)'s staff record. Now it is known by the list it came in: every call goes to the
   Reach, and the staff record kept at home comes along. (Last, so its letter is no part of the tester's notices above) */
const OLD = 'VIT-OLD9D', S_ = v => ({ stringValue: v }), T_ = ms => ({ timestampValue: new Date(ms).toISOString() });
const putDoc = (db, path, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields }) });
await putDoc('forbidden', 'bugs/' + OLD, { by: S_(frUid), ti: S_('Unable to build more than one Gold Town'), x: S_('No option on the second deposit.'), where: S_('map'), often: S_('always'),
  env: S_('Game version: test'), t: T_(Date.now() - 3 * 864e5), st: S_('new'), name: S_('Testerland'), reg: S_(FR) });
await putDoc('(default)', 'bugStaff/' + OLD, { pr: { integerValue: '1081' }, own: S_(uidO), priority: S_('High'),
  log: { arrayValue: { values: [{ mapValue: { fields: { k: S_('e'), by: S_(uidO), x: S_('linked pull request #1081'), t: { integerValue: String(Date.now() - 864e5) } } } }] } } });
await goTo(O, 'admin-bugs');
await until(async () => (await view(O)) === 'admin-bugs', 15000);
if (await O.$('.dk-win')) await O.click('.dk-back');
await O.click('[data-act="dk-view"][data-v="reach"]');
check('the portal lists the older Reach report too, wearing the Reach’s tag', await until(async () => {
  if ((await listed()).some(x => x.t === OLD && x.fr)) return true;
  const r = await O.$('[data-act="bga-refresh"]'); if (r && !(await r.isDisabled())) await r.click();
  return false;
}, 30000), JSON.stringify(await listed()));
await O.click(`#dk-rows .dk-r[data-id="${OLD}"] .dk-ti`);
await O.waitForSelector('.dk-tk');
check('its staff record kept at home is shown: Fixed by #1081 and the priority', await until(async () => (await O.$eval(`#dk-pr-${OLD}`, i => i.value).catch(() => '')) === '1081', 15000)
  && /High/.test(await text(O, '.dk-tk')), await text(O, '.dk-tk').catch(() => ''));
await O.route('https://api.github.com/repos/simmeh024/edictumgame/pulls/1081', r => r.fulfill({ status: 200, contentType: 'application/json',
  body: JSON.stringify({ number: 1081, state: 'closed', merged_at: new Date(Date.now() - 60e3).toISOString(), title: 'Gold towns', labels: [] }) }));
await O.click(`.dk-acts [data-act="dk-write"][data-st="fixed"][data-id="${OLD}"]`);
await O.click(`[data-act="dk-send"][data-id="${OLD}"]`);
check('Resolve puts it On train, in the Reach’s own database', await until(async () => (await frGet('bugs/' + OLD))?.fields?.st?.stringValue === 'train', 20000), await text(O, '.dk-act').catch(() => ''));
check('and the desk says so', await until(async () => /is now On train: the fix reaches the game/.test(await text(O, '.adm-main')), 10000), await text(O, '.dk-act').catch(() => ''));
check('the tester’s letter is written there too', (await frList(`bugLetters/${frUid}/items`)).some(d => d.fields.report?.stringValue === OLD && d.fields.st?.stringValue === 'train'));
const st9 = await until(async () => { const f = (await frGet('bugStaff/' + OLD))?.fields; return f?.res?.stringValue === 'fixed' ? f : null; }, 15000) || {};
const log9 = (st9.log?.arrayValue?.values || []).map(v => v.mapValue.fields.x.stringValue);
check('the staff record moved to the Reach with it: pull request, owner, priority, and the log with the train on it', Number(st9.pr?.integerValue) === 1081 && st9.own?.stringValue === uidO
  && st9.priority?.stringValue === 'High' && log9.includes('linked pull request #1081') && log9.some(x => /put it on the train/.test(x)), JSON.stringify({ keys: Object.keys(st9), log9 }));
check('and the real world’s records still hold no such report', !(await defGet('bugs/' + OLD)));

/* ───────── 13: scenario buttons (part 0, PR 13; #776) ─────────
   A tester sets a situation up at once with one of the Reach's computer nations, from the banner's Scenarios: a war, a
   siege of their capital and a pact (functions/fr-scenario.js; the page is game/lazy/frscen.js). The page has two more, a
   casus belli sent (#840) and one answered (#842): test/ca-casus-e2e.mjs runs those. Last, so the war it starts is no
   part of anything above */
check('the tester goes back into the Reach for the scenarios', await press(P, '.side-foot .fr-sw [data-v="fr"]', 'the switch in'));
await ready(P);
await until(async () => (await reg(P)) === FR && (await who(P)).nation === 'Testerland', 30000);
check('the banner offers every tester the scenarios', await until(async () => !!(await P.$('.fr-bar [data-act="frs-go"]')), 15000), await bar(P));
check('whose page the game has not fetched yet', await P.evaluate(() => !(window.EdictumLazy && window.EdictumLazy.frscen)));
await P.click('.fr-bar [data-act="frs-go"]');
check('a page of their own, with the twelve scenarios, “Answer my casus belli”, “Offer me a ceasefire”, “Offer me peace”, “Ask me for passage” and “Let my army fade” among them', await until(async () => (await view(P)) === 'frscen' && (await P.$$('.frs-card')).length === 12 && /Answer my casus belli[\s\S]*Offer me a ceasefire[\s\S]*Offer me peace[\s\S]*Ask me for passage[\s\S]*Let my army fade/.test(await text(P, '.frs')), 20000), await text(P, 'main'));
check('fetched from a long-cached file of its own', await P.evaluate(() => [...document.scripts].some(s => /\/assets\/lazy-frscen\.[0-9a-f]{10}\.js$/.test(s.src))));
const npcOpts = await P.$$eval('#frs-npc-war option', os => os.map(o => o.value));
check('every one of the Reach’s computer nations to choose from', npcOpts.length === 31 && npcOpts.every(v => /^npc-forbidden-/.test(v)), npcOpts.join(' '));
const foe = npcOpts[0], friend = npcOpts[npcOpts.length - 1];
await P.selectOption('#frs-npc-war', foe);
await P.click('[data-act="frs-run"][data-k="war"]');
check('Start a war with me: the page says the computer nation declares war', await until(async () => /declares war on Testerland/.test(await text(P, '[data-frs-msg="war"]')), 20000), await text(P, '.frs'));
check('and the tester’s game takes it at once: at war, declared by the computer nation, with a line in the record', await until(() => P.evaluate(id => {
  const n = G.S.nation, w = n.wars && n.wars[id]; return !!w && w.by === 1 && (n.log || []).some(l => l.k === 'npcwar' && l.a === id);
}, foe), 20000), JSON.stringify(await P.evaluate(id => G.S.nation.wars && G.S.nation.wars[id], foe)));
const scenG = ((await frGet('frGrant/' + frUid)) || {}).fields;
check('a grant in the Reach’s database, and none in the real world’s', !!scenG && scenG.g.arrayValue.values.some(v => v.mapValue.fields.k.stringValue === 'war' && v.mapValue.fields.npc.stringValue === foe)
  && (await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/frGrant/${frUid}`, { headers: OWNER })).status === 404);
await P.click('[data-act="frs-run"][data-k="war"]');
check('pressed again, it says the war is on already', await until(async () => /at war with you already/.test(await text(P, '[data-frs-msg="war"]')), 20000), await text(P, '[data-frs-msg="war"]'));
/* a test nation founded in the Reach leaves its capital's place to the first edict, as any new nation does: no capital,
   no siege, and the page says so; settled, there is one to besiege */
await P.selectOption('#frs-npc-siege', foe);
if (await P.evaluate(() => window.EDICTUM_PROBE.frScen().cap() < 0)) {
  await P.click('[data-act="frs-run"][data-k="siege"]');
  check('Besiege my capital, with no capital on the map yet: the page says so', await until(async () => /Your capital is not on the map yet/.test(await text(P, '[data-frs-msg="siege"]')), 10000), await text(P, '[data-frs-msg="siege"]'));
  await settle(P);
  await goTo(P, 'frscen');
  await until(async () => (await view(P)) === 'frscen' && !!(await P.$('#frs-npc-siege')), 15000);
  await P.selectOption('#frs-npc-siege', foe);
}
await P.click('[data-act="frs-run"][data-k="siege"]');
check('Besiege my capital: laid by the computer nation at war with them', await until(async () => /has laid siege to/.test(await text(P, '[data-frs-msg="siege"]')), 20000), await text(P, '[data-frs-msg="siege"]'));
const sieged = await until(async () => {
  const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/forbidden/documents:runQuery`, { method: 'POST', headers: OWNER,
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'sieges' }], where: { fieldFilter: { field: { fieldPath: 'd' }, op: 'EQUAL', value: { stringValue: frUid } } } } }) });
  const rows = (await r.json()).filter(x => x.document).map(x => x.document.fields);
  return rows.find(f => f.a.stringValue === foe && f.st.stringValue === 'on') || null;
}, 15000);
const capCell = await P.evaluate(() => window.EDICTUM_PROBE.frScen().cap());
check('the siege is in the Reach’s database, of the test nation’s capital as it stands', !!sieged && sieged.c.integerValue === String(capCell), JSON.stringify({ sieged, capCell }));
await goTo(P, 'nation');
check('and the game shows it, with a notice on the Overview that says it makes no final assault', await until(async () => !!(await P.$('.wr-siege-n'))
  && /has laid siege to .*makes no final assault: the siege lifts at/.test(await text(P, '.wr-siege-n')), 25000), (await text(P, 'main')).slice(0, 400));
await goTo(P, 'frscen');
await until(async () => (await view(P)) === 'frscen' && !!(await P.$('#frs-npc-pact')), 15000);
await P.selectOption('#frs-npc-pact', friend);
await P.click('[data-act="frs-run"][data-k="pact"]');
check('Offer me a pact: the computer nation offers a non-aggression pact', await until(async () => /offers you a non-aggression pact/.test(await text(P, '[data-frs-msg="pact"]')), 20000), await text(P, '[data-frs-msg="pact"]'));
await P.click('[data-act="frs-dp"]');
await until(async () => (await view(P)) === 'diplomacy', 15000);
await dpTab(P, 'treaties');
const tidP = 'nap_' + (frUid < friend ? frUid + '_' + friend : friend + '_' + frUid);
check('the offer waits on the Diplomacy page, under Treaties', await until(async () => !!(await P.$(`[data-act="dp-ty-yes"][data-id="${tidP}"]`)), 20000), (await text(P, 'main')).slice(0, 500));
await P.screenshot({ path: OUT + '/forbidden-scenario-pact.png', fullPage: true });
await P.click(`[data-act="dp-ty-yes"][data-id="${tidP}"]`);
check('and the tester signs it: in force', await until(async () => (await frGet('treaties/' + tidP))?.fields?.st?.stringValue === 'active', 20000), JSON.stringify((await frGet('treaties/' + tidP))?.fields || null));
await goTo(P, 'frscen');
await until(async () => (await view(P)) === 'frscen' && !!(await P.$('#frs-npc-war')), 15000);
await P.screenshot({ path: OUT + '/forbidden-scenarios.png', fullPage: true });
check('the computer nations now say what stands between them and the tester', await until(() => P.$eval('#frs-npc-war', (s, [a, b]) => {
  const t = v => [...s.options].find(o => o.value === v)?.textContent || ''; return /at war with you/.test(t(a)) && /a pact binds you/.test(t(b));
}, [foe, friend]), 15000), await P.$eval('#frs-npc-war', s => [...s.options].map(o => o.textContent).join(' | ')));
await goTo(P, 'forbidden');
await until(async () => (await view(P)) === 'forbidden' && !!(await P.$('[data-act="fbr-leave"]')), 15000);
check('the tester goes home after the scenarios', await press(P, '[data-act="fbr-leave"]', 'the way home'));
await ready(P);
await until(async () => (await who(P)).uid === uidP, 25000);
check('and at home there is no Scenarios button, nor the page in the menu', !(await P.$('[data-act="frs-go"]')) && !(await P.$('.nav [data-v="frscen"]')));

await finish();
