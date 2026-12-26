// The region itself, hidden (docs/forbidden-reach.md › The pull requests of part 0, 5. The region itself, hidden), in a
// real game page on the emulators. The Forbidden Reach is in no list of regions, so no real player meets it; the one
// door into it is Admin › Forbidden Reach, and it leads to the observer's read-only view of the region:
//   - a player's game has the 39 real regions, nothing in it names the Forbidden Reach, the World page offers
//     neither a move to it nor a visit, and the door is not on their page;
//   - the admin's Forbidden Reach page says what the region is, and offers the way in;
//   - observing, the page is the Reach's: its map comes from its own baked file (maps-reach, which only a tab in the Reach
//     loads; the real maps file has no entry for it) and is drawn, and
//     its computer nations are on the map and in the region's own lists;
//   - the Reach's data is read from the database forbidden, through src/shim.js (window.__edictum.frDb), and the tab
//     asks the real database for nothing while it observes; a game not observing asks forbidden for nothing at all;
//   - and the way back leads home, to the admin's own region.
// The emulator loads firebase.json's rules for (default) only, so this puts firestore.forbidden.rules
// (tools/forbidden-rules.mjs) on forbidden, as Deploy does with firebase.forbidden.json.
//   npm run test:forbidden-region
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { player, open, ready, found, nav, until, check, finish, setClaims, text, clearEmulators, OUT, FS_HOST, PROJECT, AUTH_HOST } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', FR_NAME = 'the Forbidden Reach';

await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } })
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const O = await player('owner'), P = await player('player');
/* Which database each page asks for anything, so what the observing tab reads can be told apart. Entering the Reach
   reloads the tab, and the page it leaves behind is still listening to the real database as it goes, so every request
   is counted against the document that made it (doc, bumped when the main frame navigates): asking about the observing
   document alone is the only way to ask about the observer. */
const seen = { O: [], P: [] }, doc = { O: 0, P: 0 };
const watch = (p, k) => {
  p.on('framenavigated', f => { if (f === p.mainFrame()) doc[k]++; });
  p.on('request', r => { const m = /databases(?:\/|%2F)([-\w()]+)/.exec(r.url()); if (m) seen[k].push({ db: m[1], doc: doc[k], url: r.url().slice(0, 180) }); });
};
watch(O, 'O'); watch(P, 'P');
const asks = (k, db, d) => seen[k].filter(x => x.db === db && (d === undefined || x.doc === d));
const count = (k, db, d) => asks(k, db, d).length;
/* what a failing count was looking at, so a future failure names the request and not just the database */
const asked = (k, db, d) => asks(k, db, d).map(x => x.url).join(' | ');

const uidO = await open(O); await found(O, 'Ownerland');
const uidP = await open(P); await found(P, 'Playerland');
check('an admin and a player, each with a nation', !!uidO && !!uidP && uidO !== uidP);
await setClaims(uidO, { admin: true }); await O.reload(); await ready(O);
check('the admin’s page knows it', await until(() => O.evaluate(() => G.S.isOwner === true), 15000));

const regions = p => p.evaluate(() => G.WAKE().REGIONS.map(r => r.id));
const reg = p => p.evaluate(() => { const R = G.WAKE().REG; return { id: R.id, name: R.name }; });
const nations = p => p.evaluate(() => G.allNations().map(x => ({ id: x.id, name: x.n.name, npc: !!x.npc })));
const says = (p, sel = '.main') => text(p, sel);

/* ── 1. a real player’s game: the 39 regions, and nothing of the Reach ── */
const list = await regions(P);
check('a player’s game has the 39 real regions', list.length === 39 && !list.includes(FR), list.length + ' ' + list.filter(x => x === FR));
check('and nothing drawn in it names the Forbidden Reach', !(await P.evaluate(() => document.body.innerHTML.includes('Forbidden Reach'))));
await nav(P, 'world');
check('the World page lists the regions it always listed', await until(async () => /Meridian/.test(await says(P)), 15000), (await says(P)).slice(0, 200));
check('and offers neither a move to the Reach nor a visit', !(await P.$(`[data-act="wr-sel"][data-id="${FR}"]`)) && !(await P.$(`[data-act="obs-go"][data-id="${FR}"]`)) && !/Forbidden Reach/.test(await says(P)));
check('the player has no door to it', !(await P.$('[data-act="fbra-observe"]')));
check('and a game not observing asked the database forbidden for nothing', count('P', FR) === 0, asked('P', FR));
check('nor loaded the Reach’s map file', await P.evaluate(() => !performance.getEntriesByType('resource').some(e => /\/assets\/maps-reach\./.test(e.name)) && !(window.__edictum.maps && window.__edictum.maps.r && window.__edictum.maps.r.forbidden)));

/* ── 2. the admin’s Forbidden Reach page offers the way in ── */
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('the page has a section for the region', await until(async () => !!(await O.$('.fbra-obs')) && /The region/.test(await says(O, '.fbra-obs h2')), 20000), await says(O, '.adm-main'));
const facts = await says(O, '.fbra-facts');
check('with its computer nations named', /31 computer nations/.test(facts) && /Nullmark/.test(facts) && /Overleaf/.test(facts) && /Graticule/.test(facts) && /Kerning/.test(facts), facts);
check('what the region is', /appears on no map/.test(facts), facts);
check('and the room it has', /Room for 350 active nations/.test(facts), facts);
check('the way in is a button', !!(await O.$('[data-act="fbra-observe"]')));
await O.locator('.fbra-obs').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-region-admin.png' });
check('and the admin’s own game, before observing, asked the database forbidden for nothing', count('O', FR) === 0, asked('O', FR));

/* ── 2b. the go-live switch (part 0, PR 15): a dry run that changes nothing, and no press for a part that is not ready ── */
check('the go-live switch sits below the switches', await until(async () => /Put a part live/.test(await says(O, '#cag h2')) && /No part has been pressed yet/.test(await says(O, '#cag')), 20000), await says(O, '#cag'));
check('every part is still dark, so each can be ticked', (await O.$$('#cag [data-cag="pick"]')).length === 14);
check('the dry run waits for a part', await O.$eval('[data-act="cag-dry"]', b => b.disabled));
await O.check('#cag [data-cag="pick"][value="ca1"]');
check('ticked, it can be run', await until(async () => O.$eval('[data-act="cag-dry"]', b => !b.disabled && /1 part/.test(b.textContent)), 5000));
await O.click('[data-act="cag-dry"]');
check('the dry run says what it found, and that it changed nothing', await until(async () => /Nothing was changed/.test(await says(O, '.cag-dry')), 20000), await says(O, '#cag'));
const dry = await says(O, '.cag-dry');
check('the nations of the 39 real regions are counted, and the computer nations', /nations in the 39 real regions, and \d+ computer nations/.test(dry), dry);
check('and the Forbidden Reach afterwards: it stays open, its test nations and would-be Veterans counted (#780)', /The Forbidden Reach afterwards/.test(dry) && /It stays open/.test(dry)
  && /0 test nations in it now/.test(dry) && /0 testers with a nation of their own would become Forbidden Reach Veterans/.test(dry) && !(await O.$('#cag-fr')), dry);
check('ca1 is not ready yet, so it cannot go live: no press, no time', /Not ready/.test(dry) && /These parts cannot go live/.test(dry) && !(await O.$('[data-act="cag-press"]')) && !(await O.$('[data-cag="when"]')), dry);
check('and nothing was pressed', /No part has been pressed yet/.test(await says(O, '#cag')) && /All of them are off in the real regions/.test(await says(O, '#ca-adm-sum')));
await O.locator('.cag-dry').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-golive-dry.png' });

/* ── 2c. turning a part back (#778). No part can go live yet (none is ready), so the switches are set here, past the
   rules, as a press would leave them: ca1 live for an hour, then ca2 live for 49 hours ── */
const caPatch = (fields, mask) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/regionStatus/_ca?${mask.map(m => 'updateMask.fieldPaths=' + encodeURIComponent(m)).join('&')}`,
  { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
const caMap = o => ({ mapValue: { fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'boolean' ? { booleanValue: v } : { integerValue: String(v) }])) } });
const caDoc = async () => (await (await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/regionStatus/_ca`, { headers: { authorization: 'Bearer owner' } })).json()).fields || {};
check('with no part live, none can be turned back', /Live in the real regions/.test(await says(O, '#cag')) && /No part is live in the real regions/.test(await says(O, '#cag')) && !(await O.$('[data-act="cag-bk-dry"]')), await says(O, '#cag'));
const went = Date.now() - 3600e3;
check('ca1 marked live an hour ago', (await caPatch({ parts: caMap({ ca1: true }), since: caMap({ ca1: went }), t: { integerValue: String(went) } }, ['parts.ca1', 'since.ca1', 't'])).ok);
await O.click('[data-act="fbra-reload"]');
check('it is listed live, with Turn back… for the hours left', await until(async () => !!(await O.$('[data-cag-live="ca1"] [data-act="cag-bk-dry"]:not([disabled])')), 20000) && /4[67] h \d+ min left/.test(await says(O, '[data-cag-live="ca1"]')), await says(O, '#cag'));
await O.click('[data-cag-live="ca1"] [data-act="cag-bk-dry"]');
check('the turn-back’s dry run changes nothing and offers one confirmation', await until(async () => /Nothing was changed/.test(await says(O, '.cag-bk')), 20000)
  && /Live in the real regions since/.test(await says(O, '.cag-bk')) && /No turn-back steps of its own/.test(await says(O, '.cag-bk')) && !!(await O.$('#cag-bk-ask')) && !(await O.$('#cag-bk-go')), await says(O, '.cag-bk'));
check('and the switch is still on after it', (await caDoc()).parts?.mapValue?.fields?.ca1?.booleanValue === true);
await O.click('#cag-bk-ask');
await O.waitForSelector('#cag-bk-go');
check('it asks once', /Turn ca1 back off in every real region now\?/.test(await says(O, '.cag-bk')));
await O.click('#cag-bk-go');
check('turned back: listed in the presses, and no part live', await until(async () => /No part is live in the real regions/.test(await says(O, '#cag')) && /Turned back/.test(await says(O, '.cag-t') || ''), 20000), await says(O, '#cag'));
const bk = await caDoc();
check('its switch is off, with when and which turn-back', bk.parts?.mapValue?.fields?.ca1?.booleanValue === false && /^b[0-9a-f]{19}$/.test(bk.back?.mapValue?.fields?.ca1?.stringValue || '') && Number(bk.off?.mapValue?.fields?.ca1?.integerValue) > went, JSON.stringify(bk));
check('and the switches above say so', await until(async () => /All of them are off in the real regions/.test(await says(O, '#ca-adm-sum')), 20000), await says(O, '#ca-adm-sum'));
/* past its 48 hours: the button is there, disabled */
const old = Date.now() - 49 * 3600e3;
check('ca2 marked live 49 hours ago', (await caPatch({ parts: caMap({ ca2: true }), since: caMap({ ca2: old }) }, ['parts.ca2', 'since.ca2'])).ok);
await O.click('[data-act="fbra-reload"]');
check('after 48 hours Turn back… is disabled', await until(async () => !!(await O.$('[data-cag-live="ca2"] [data-act="cag-bk-dry"][disabled]')), 20000) && /Its 48 hours are over/.test(await says(O, '[data-cag-live="ca2"]')), await says(O, '#cag'));
await O.locator('#cag-live-h').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-golive-back.png' });
check('ca2 put back off for the rest of the suite', (await caPatch({ parts: caMap({ ca2: false }) }, ['parts.ca2'])).ok);

/* ── 2d. the rollback export (#779). No press can run yet, so two exports are set here as a press would leave them (with
   no nation in them, so nothing of the suite's nations changes): one for ca1, turned back above, which can be restored,
   and one for pa1, live, which cannot until it is turned back ── */
const xDoc = (id, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/caExport/${id}`,
  { method: fields ? 'PATCH' : 'DELETE', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, ...(fields ? { body: JSON.stringify({ fields }) } : {}) });
const xOf = (parts, at) => ({ press: { stringValue: '' }, parts: { arrayValue: { values: parts.map(k => ({ stringValue: k })) } }, state: { stringValue: 'ready' },
  at: { integerValue: String(at) }, done: { integerValue: String(at + 5000) }, until: { integerValue: String(at + 48 * 3600e3) }, n: { integerValue: '0' }, docs: { integerValue: '0' } });
check('no rollback export is kept yet', /Rollback exports/.test(await says(O, '#cag')) && !!(await O.$('#cag-none-x')), await says(O, '#cag'));
const xA = 'g' + 'a1'.repeat(9) + 'a', xB = 'g' + 'b2'.repeat(9) + 'b', xAt = Date.now() - 2 * 3600e3;
check('two exports set, and pa1 marked live', (await xDoc(xA, xOf(['ca1'], xAt))).ok && (await xDoc(xB, xOf(['pa1'], xAt - 60e3))).ok
  && (await caPatch({ parts: caMap({ pa1: true }), since: caMap({ pa1: xAt }) }, ['parts.pa1', 'since.pa1'])).ok);
await O.click('[data-act="fbra-reload"]');
check('ca1’s export can be restored, its hours left said', await until(async () => !!(await O.$(`[data-cag-x="${xA}"] [data-act="cag-rs-dry"]:not([disabled])`)), 20000) && /4[56] h \d+ min left/.test(await says(O, `[data-cag-x="${xA}"]`)), await says(O, '#cag'));
check('pa1’s cannot until pa1 is turned back', !!(await O.$(`[data-cag-x="${xB}"] [data-act="cag-rs-dry"][disabled]`)) && /Turn pa1 back first/.test(await says(O, `[data-cag-x="${xB}"]`)), await says(O, `[data-cag-x="${xB}"]`));
await O.click(`[data-cag-x="${xA}"] [data-act="cag-rs-dry"]`);
check('the restore’s dry run changes nothing and warns that it is the emergency way back', await until(async () => /Nothing was changed/.test(await says(O, '.cag-rs')), 20000)
  && /0 nations would be put back as they were then/.test(await says(O, '.cag-rs')) && /The emergency way back/.test(await says(O, '.cag-rs')) && !!(await O.$('#cag-rs-ask')) && !(await O.$('#cag-rs-go')), await says(O, '.cag-rs'));
await O.click('#cag-rs-ask');
await O.waitForSelector('#cag-rs-word');
check('it waits for RESTORE to be typed', await O.$eval('#cag-rs-go', b => b.disabled));
await O.fill('#cag-rs-word', 'restore');
check('in small letters it is not the word', await O.$eval('#cag-rs-go', b => b.disabled));
await O.fill('#cag-rs-word', 'RESTORE');
check('typed, it can go', await until(async () => O.$eval('#cag-rs-go', b => !b.disabled), 5000));
await O.locator('#cag-x-h').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-golive-restore-ask.png' });
await O.click('#cag-rs-go');
check('restored: the export says so, and offers no second restore', await until(async () => /Restored/.test(await says(O, `[data-cag-x="${xA}"]`)) && !(await O.$(`[data-cag-x="${xA}"] [data-act="cag-rs-dry"]`)), 20000), await says(O, '#cag'));
const xR = (await (await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/caExport/${xA}`, { headers: { authorization: 'Bearer owner' } })).json()).fields || {};
check('the restore is recorded on the export, with who did it', xR.restore?.mapValue?.fields?.state?.stringValue === 'done' && xR.restore?.mapValue?.fields?.by?.stringValue?.length > 0, JSON.stringify(xR.restore));
await O.locator('#cag-x-h').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-golive-restore.png' });
check('the exports taken away and pa1 put back off for the rest of the suite', (await xDoc(xA)).ok && (await xDoc(xB)).ok && (await caPatch({ parts: caMap({ pa1: false }) }, ['parts.pa1'])).ok);

/* ── 2e. the Reach after go-live (#780): each part's switch region by region; and the reset at any other time, with a
   tester set here past the rules (a third player, Veteranland, with a test nation in the Reach): a dry run, the reset to
   a head start, then, once a part is live, the Veteran badge, which that player's game puts on their real nation and the
   server keeps. A player of its own, so the player above still meets nothing of the Reach ── */
const fsUrl = (db, path) => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`;
const fsGet = async (db, path) => (await (await fetch(fsUrl(db, path), { headers: { authorization: 'Bearer owner' } })).json()).fields || null;
const fsSet = (db, path, fields) => fetch(fsUrl(db, path), { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) }).then(r => r.ok);
const fsDel = (db, path) => fetch(fsUrl(db, path), { method: 'DELETE', headers: { authorization: 'Bearer owner' } }).then(r => r.ok);
const sv = v => ({ stringValue: v }), iv = v => ({ integerValue: String(v) });
await O.click('.ca-adm-by summary');
check('the switches region by region: the Reach and the 39 real regions', await until(async () => (await O.$$('.ca-adm-m tr[data-ca-reg]')).length === 40, 10000), String((await O.$$('.ca-adm-m tr[data-ca-reg]')).length));
check('every part on in the Reach, which stays open until the last part ships', (await O.$$('.ca-adm-m tr[data-ca-reg="forbidden"] td.ca-m.on')).length === 14 && /stays open until the last part ships/.test(await says(O, '.ca-adm-by')));
check('and none in a real region yet', (await O.$$('.ca-adm-m tr[data-ca-reg="meridian"] td.ca-m.on')).length === 0 && (await O.$$('.ca-adm-m tbody td.ca-m.on')).length === 14);
await O.locator('.ca-adm-by').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-switches-by-region.png' });
/* the feature switches (#794): just below the part switches, eight groups (six of Citadel Ares, Doctrina's two, #960)
   with three states each; a change is asked first,
   then logged with its note and written beside the part switches; and turned on again for the rest of the suite */
check('the feature switches sit below the part switches: eight groups, all on', await until(async () => (await O.$$('#clv tr[data-clv-g]')).length === 8, 20000)
  && (await O.$$('#clv tr[data-clv-st="on"]')).length === 8 && (await O.$$('#clv [data-act="clv-pick"]')).length === 24
  && !!(await O.$('#clv tr[data-clv-g="gov"]')) && !!(await O.$('#clv tr[data-clv-g="doc"]')), await says(O, '#clv'));
await O.click('#clv tr[data-clv-g="camp"] [data-to="off"]');
check('turning one off asks first', await until(async () => /Campaigns: On → Off everywhere/.test(await says(O, '#clv-ask')), 5000));
await O.fill('#clv-note', 'checked by the suite');
await O.click('#clv-go');
check('then it is off, and logged with its note', await until(async () => !!(await O.$('#clv tr[data-clv-g="camp"][data-clv-st="off"]')) && /checked by the suite/.test(await says(O, '#clv .clv-log')), 20000), await says(O, '#clv'));
const lvOf = async db => { const f = await fsGet(db, 'regionStatus/_ca'); return f && f.lv && f.lv.mapValue && f.lv.mapValue.fields || {}; };
check('beside the part switches, and in the Reach’s copy', ((await lvOf('(default)')).camp || {}).stringValue === 'off' && ((await lvOf('forbidden')).camp || {}).stringValue === 'off');
await O.locator('#clv').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/forbidden-feature-switches.png' });
await O.click('#clv tr[data-clv-g="camp"] [data-to="on"]');
await O.click('#clv-go');
check('and turned on again', await until(async () => !!(await O.$('#clv tr[data-clv-g="camp"][data-clv-st="on"]')), 20000) && !(await lvOf('(default)')).camp, await says(O, '#clv'));
check('Reset the Forbidden Reach sits below the presses, a new founding first', /Reset the Forbidden Reach/.test(await says(O, '#frr h2')) && await O.$eval('#frr-start', s => s.value === 'fresh'));
await O.click('[data-act="frr-dry"]');
check('with no tester, its dry run has nothing to reset, and no badge before a part is live', await until(async () => /Nothing was changed/.test(await says(O, '.frr-dry')), 20000)
  && /0 test nations would be reset/.test(await says(O, '.frr-dry')) && /There is no test nation to reset/.test(await says(O, '.frr-dry'))
  && /given once a part has gone live/.test(await says(O, '.frr-dry')) && !(await O.$('[data-act="frr-ask"]')), await says(O, '#frr'));
const V = await player('veteran'), uidV = await open(V);
await found(V, 'Veteranland');
const testV = 'fr-e2e-test-v';
check('a tester set: the role, the pair and a test nation in the Reach', await fsSet('(default)', 'frRole/' + uidV, { t: iv(1), name: sv('Veteranland'), ok: { timestampValue: new Date().toISOString() } })
  && await fsSet('(default)', 'frAcct/' + uidV, { uid: sv(testV), t: iv(1), at: iv(1) }) && await fsSet('(default)', 'frOf/' + testV, { uid: sv(uidV), t: iv(1) })
  && await fsSet(FR, 'nations/' + testV, { reg: sv(FR), name: sv('Test Veteranland'), pop: { doubleValue: 1 }, j: sv('{}') }));
await O.selectOption('#frr-start', 'head');
await O.click('[data-act="frr-dry"]');
check('its dry run names the tester and says what a head start gives', await until(async () => /1 test nation would be reset/.test(await says(O, '.frr-dry')), 20000)
  && /research up to era 2, 20,000 of each material and 50 gold bars/.test(await says(O, '.frr-dry')), await says(O, '#frr'));
await O.click('.frr-dry details summary');
check('in its list, with the tester’s own nation', /Test Veteranland · Veteranland/.test(await says(O, '.frr-dry details')), await says(O, '.frr-dry details'));
await O.click('[data-act="frr-ask"]');
await O.waitForSelector('#frr-go');
check('it asks once', /Reset 1 test nation/.test(await says(O, '#frr-go')));
await O.click('#frr-go');
const grantsV = async () => ((await fsGet(FR, 'frGrant/' + testV))?.g?.arrayValue?.values || []).map(v => ({ id: v.mapValue.fields.id.stringValue, k: v.mapValue.fields.k.stringValue, s: v.mapValue.fields.s?.stringValue || '', af: v.mapValue.fields.af?.stringValue || '' }));
check('reset: the reset, then a head start that names it, in the test nation’s grants', await until(async () => (await grantsV()).length === 4, 20000)
  && JSON.stringify((await grantsV()).map(x => x.k)) === '["reset","era","mat","gold"]', JSON.stringify(await grantsV()));
const gV = await grantsV();
check('the start’s grants name the reset', gV[0].s === 'head' && gV.slice(1).every(x => x.af === gV[0].id), JSON.stringify(gV));
check('the test nation is still there: reset, not wiped', (await fsGet(FR, 'nations/' + testV))?.name?.stringValue === 'Test Veteranland');
check('pa1 marked live', (await caPatch({ parts: caMap({ pa1: true }), since: caMap({ pa1: Date.now() }) }, ['parts.pa1', 'since.pa1'])).ok);
await O.click('[data-act="frr-dry"]');
check('with a part live, the badge can be given from here', await until(async () => !!(await O.$('#frr-vet')), 20000) && /Veterans: 1 would be/.test(await says(O, '.frr-dry')), await says(O, '#frr'));
await O.check('#frr-vet');
await O.click('[data-act="frr-ask"]');
await O.waitForSelector('#frr-go');
await O.click('#frr-go');
check('the Veteran’s record, written once by the server', await until(async () => !!(await fsGet('(default)', 'frVet/' + uidV)), 20000)
  && (await fsGet('(default)', 'frVet/' + uidV)).name?.stringValue === 'Veteranland');
/* the server writes the record first and the claim after it (CI, 23 Dec 2026: read in between, the claim was not there yet) */
const claimsV = async () => JSON.parse((await (await fetch(`http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ localId: [uidV] }) })).json()).users[0].customAttributes || '{}');
check('and the claim on the tester’s own account', await until(async () => (await claimsV()).frv === 1, 15000), JSON.stringify(await claimsV()));
await V.reload(); await ready(V);
check('the Veteran’s game knows it from the sign-in token', await until(() => V.evaluate(() => G.S.frVet === true), 20000));
check('and puts the badge on their real nation', await until(() => V.evaluate(() => G.S.nation && G.S.nation.frv === 1), 20000));
const savedV = async () => { const f = await fsGet('(default)', 'nations/' + uidV); if (!f) return null;
  const j = f.j ? f.j.stringValue : f.z ? inflateRawSync(Buffer.from(f.z.bytesValue, 'base64')).toString('utf8') : '{}'; return JSON.parse(j); };
check('which the server keeps on the saved record', await until(async () => (await savedV())?.frv === 1, 20000), JSON.stringify(await savedV())?.slice(0, 200));
await nav(V, 'nation');
check('worn beside the nation’s name', await until(async () => !!(await V.$('.club-seal.fr-vet')), 15000) && /Forbidden Reach Veteran/.test(await text(V, '.club-seal.fr-vet')));
await V.locator('.club-seal.fr-vet').first().scrollIntoViewIfNeeded();
await V.screenshot({ path: OUT + '/forbidden-veteran-badge.png' });
check('the tester, the Veteran and pa1 taken away for the rest of the suite', await fsDel('(default)', 'frRole/' + uidV) && await fsDel('(default)', 'frAcct/' + uidV) && await fsDel('(default)', 'frOf/' + testV)
  && await fsDel('(default)', 'frVet/' + uidV) && await fsDel(FR, 'nations/' + testV) && await fsDel(FR, 'frGrant/' + testV) && (await caPatch({ parts: caMap({ pa1: false }) }, ['parts.pa1'])).ok);
await V.close();

/* ── 3. observing: the region’s own page, read from its own database ── */
await Promise.all([O.waitForEvent('load'), O.click('[data-act="fbra-observe"]')]);
await ready(O);
const obsDoc = doc.O; /* the document that is observing: not the nation page it replaced */
check('the tab reloads into the Reach', await until(async () => (await reg(O)).id === FR, 25000), JSON.stringify(await reg(O)));
check('under its name', (await reg(O)).name === FR_NAME, (await reg(O)).name);
check('read-only, with the way home in the banner', await until(async () => /Observing the Forbidden Reach/.test(await says(O, '.obs-bar')) && !!(await O.$('.obs-bar [data-act="obs-exit"]')), 20000), await says(O, '.obs-bar'));
check('and the region is still in no list of regions', (await regions(O)).length === 39 && !(await regions(O)).includes(FR));

/* the map: baked into a file of its own (scripts/bake-maps.mjs reachScript, build.py maps-reach), which only a tab in the
   Reach loads. Each real region's map is a file of its own too (14 Dec 2026, '@map' in build.py's loader): a tab in the
   Reach loads none of them, and none has an entry for the Reach */
const map = await O.evaluate(async () => {
  const B = window.__edictum && window.__edictum.maps, names = performance.getEntriesByType('resource').map(e => e.name);
  const real = names.filter(n => /\/assets\/maps-[a-z0-9-]+\.[0-9a-f]+\.js$/.test(n) && !/\/maps-reach\./.test(n)), reach = names.find(n => /\/assets\/maps-reach\.[0-9a-f]+\.js$/.test(n));
  const U = window.__edictum.mapUrls || {}, texts = await Promise.all(Object.values(U).map(u => fetch(u).then(r => r.text())));
  let land = 0; for (const t of G.MAP.T) if (t) land++;
  return { land, baked: !!(B && B.r && Object.prototype.hasOwnProperty.call(B.r, 'forbidden')), keys: B && B.r ? Object.keys(B.r).join() : '',
    reachLoaded: !!reach, realLoaded: real.length, files: texts.length, withReach: texts.filter(s => s.includes('"forbidden"')).length };
});
check('the tab loads no real region’s map file', map.realLoaded === 0 && map.keys === 'forbidden', JSON.stringify(map));
check('and no real region’s file holds the Reach, whose map comes from its own file', map.files >= 39 && map.withReach === 0, JSON.stringify(map));
check('which the observing tab loaded, so its map is decoded, not generated', map.reachLoaded && map.baked);
check('with land enough for a region', map.land > 40000, String(map.land));
check('and the map is drawn', await until(() => O.evaluate(() => {
  const c = document.querySelector('canvas[data-map="main"]');
  if (!c || !c.width) return false;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, set = new Set();
  for (let i = 0; i < d.length; i += 4 * 211) set.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4);
  return set.size > 6;
}), 25000));
await O.locator('canvas[data-map="main"]').screenshot({ path: OUT + '/forbidden-region-map.png' });

/* the computer nations: the region's own, and no real region's */
const npcs = await nations(O);
check('the region’s computer nations are on the map', npcs.length === 31 && npcs.every(x => x.npc), JSON.stringify(npcs.map(x => x.name)));
check('each one the Reach’s own', npcs.every(x => /^npc-forbidden-/.test(x.id)), npcs.map(x => x.id).join(' '));
/* the second wave (PR 10): two great powers of 200 hexes, nations of several cities joined by roads, and bridges
   across straits, all drawn from the land as the page grows it */
const wave = await O.evaluate(() => {
  const P = window.EDICTUM_PROBE.frNet, T = G.territory(), CS = P.cityState(T), held = id => { const i = T.byId[id]; let k = 0; for (let c = 0; c < T.owner.length; c++) if (T.owner[c] === i) k++; return k; };
  const routes = T.list.flatMap((x, hi) => x.npc ? (x.n.infra || []).map(r => ({ id: x.id, k: r.k, ok: !!P.mpRouteShape(r), st: P.mpRouteStatus(r, T, hi, CS.byCell) })) : []);
  const cities = id => CS.all.filter(c => c.fid === id).length;
  return { big: ['npc-forbidden-graticule', 'npc-forbidden-mappamundi'].map(held), cities: ['npc-forbidden-graticule', 'npc-forbidden-cartouche', 'npc-forbidden-portolan', 'npc-forbidden-kerning'].map(cities),
    roads: routes.filter(r => r.k === 'road').length, bridges: routes.filter(r => r.k === 'bridge').length, bad: routes.filter(r => !r.ok || r.st !== 'Active'), who: [...new Set(routes.map(r => r.id))].length,
    real: T.list.filter(x => x.npc && !/^npc-forbidden-/.test(x.id)).length };
});
check('the two great powers hold 200 hexes each', wave.big.every(k => k >= 195 && k <= 200), JSON.stringify(wave.big));
check('the larger nations have several cities, the small ones one', wave.cities[0] >= 6 && wave.cities[1] >= 3 && wave.cities[2] >= 3 && wave.cities[3] === 1, JSON.stringify(wave.cities));
check('eight of them have roads between their cities, and bridges across straits', wave.who === 8 && wave.roads >= 25 && wave.bridges >= 4, JSON.stringify(wave));
check('every road and bridge is whole and open', wave.bad.length === 0, JSON.stringify(wave.bad.slice(0, 5)));
check('and no real region’s nation is among them', wave.real === 0, String(wave.real));
await nav(O, 'region');
check('and in the region’s own lists', await until(async () => {
  const t = await says(O);
  return npcs.every(x => t.includes(x.name));
}, 20000), (await says(O)).slice(0, 300));
await O.screenshot({ path: OUT + '/forbidden-region-nations.png' });

/* where the region's data comes from */
check('the observing tab reads the Reach from the database forbidden', count('O', FR, obsDoc) > 0);
/* src/shim.js points the whole tab at the Reach's database, and prepares no cache of the real one, so the observing
   document asks the real database for nothing at all: not a document of it, not a channel to it */
check('and asks the real database for nothing while it observes', count('O', '(default)', obsDoc) === 0, asked('O', '(default)', obsDoc));

/* ── 4. the way home ── */
await Promise.all([O.waitForEvent('load'), O.click('.obs-bar [data-act="obs-exit"]')]);
await ready(O);
check('the way back leads home, to the admin’s own region', await until(async () => (await reg(O)).id === 'meridian' && !(await O.$('.obs-bar')), 25000), JSON.stringify(await reg(O)));
check('and the player’s game never went near any of it', count('P', FR) === 0 && !(await P.evaluate(() => document.body.innerHTML.includes('Forbidden Reach'))));

await finish();
