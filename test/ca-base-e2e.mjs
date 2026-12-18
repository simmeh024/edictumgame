// Found a Military Base from the map (#797; docs/ca-bases.md), in a real game page on the emulators:
//   - an admin's own test nation in the Forbidden Reach, settled, with materials from the tester tools;
//   - the page follows the nation's bases and the region's; the Cities page says where a base could stand;
//   - a hex picked on the map: the side panel offers the base, with its name, kind and price, and founds it;
//   - the server sealed it in the nation's ledger and wrote it in the Reach's own database, private and public, and
//     nothing in the real world's; the page set the price aside in its saved record first, and let it go once founded;
//     the base is drawn on the map, has its card in the panel and on the Cities page, in the light theme and the dark;
//     no city may then be founded on its hex; Show on the map goes to it (a nation still placing its first land too);
//   - a foreign base keeps the gap too: a hex beside it is refused on the page, and by the server when asked anyway;
//   - the server founds nothing for a payment the saved record does not hold.
// That nothing of it shows in a real region while ca1 is off is the suite ca-dark's; the rules for each hex are
// test/ca-bases.test.mjs's, the server's transaction test/ca-bases-store.test.mjs's.
//   npm run test:ca-base
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden';
await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

/* a document of either database, past its wall */
const dbGet = (db, path) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`, { headers: OWNER }).then(r => r.status === 200 ? r.json() : null);
const frGet = path => dbGet(FR, path), realGet = path => dbGet('(default)', path);
const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
const probe = (p, f, a) => p.evaluate(([f, a]) => window.EDICTUM_PROBE.caBases[f](a), [f, a]);
const state = p => p.evaluate(() => { const B = window.EDICTUM_PROBE.caBases; return { mine: Array.isArray(B.CAB.mine) ? B.CAB.mine.length : null, off: B.CAB.off.length, reads: B.CAB.reads, drawn: B.drawn(), err: B.CAB.err, msg: B.CAB.msg }; });
async function press(p, sel) {
  for (let i = 0; i < 2; i++) {
    const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false);
    await p.click(sel);
    if (await load) return true;
  }
  return false;
}

/* ── 1. an admin's own test nation in the Reach, settled, with materials ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const role = await O.evaluate(uid => window.claude.use('admin').then(a => a.request({ op: 'setFr', uid, on: true })), uidO);
check('the admin gives themself the Forbidden Reach role', role.fr === true, JSON.stringify(role));
await O.reload(); await ready(O);
await until(async () => (await who(O)).role, 15000);
await goTo(O, 'forbidden');
await until(async () => (await view(O)) === 'forbidden', 15000);
await O.click('.fbr-rules [data-act="fbr-ack"]');
await until(async () => !(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
check('the way in takes them in', await press(O, '.fbr-enter [data-act="fbr-enter"]'));
await ready(O);
check('the tab is in the Reach, with a test nation of its own', await until(async () => (await reg(O)) === FR, 25000) && await until(async () => (await who(O)).nation === 'Ownerland', 40000), JSON.stringify(await who(O)));
const frUid = await O.evaluate(() => G.S.uid);
await settle(O); await establish(O);
check('the test nation is settled on the map', await O.evaluate(() => !!G.S.nation.loc));
check('with the Reach’s tools, as an admin’s own test account', await until(async () => (await who(O)).adm, 30000), JSON.stringify(await who(O)));
await goTo(O, 'nation');
await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
await O.click('.fr-bar [data-act="frt-go"]');
await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-timber')), 15000);
for (const r of ['timber', 'iron', 'goods']) await O.fill('#frt-' + r, '1500');
await O.click('[data-act="frt-mat"]');
const PRICE = await probe(O, 'cabPrice', 1);
check('the first base’s price is the config’s', JSON.stringify(PRICE) === JSON.stringify({ timber: 225, iron: 145, goods: 25 }), JSON.stringify(PRICE));
check('the tester tools grant the materials for it', await until(async () => { const s = await probe(O, 'stock'); return Object.keys(PRICE).every(r => s[r] >= PRICE[r] + 50); }, 25000), JSON.stringify(await probe(O, 'stock')));

/* ── 2. the page follows the bases; the Cities page says where one could stand ── */
check('the page follows the nation’s own bases and the region’s, with none yet', await until(async () => { const s = await state(O); return s.mine === 0 && s.off === 2 && s.reads >= 2 && !s.err; }, 20000), JSON.stringify(await state(O)));
await goTo(O, 'cities');
check('the Cities page has a Military bases section, marked as Citadel Ares 1’s', await until(async () => !!(await O.$('#cab-sec[data-ca="ca1"]')), 15000), (await text(O, 'main')).slice(0, 300));
check('which says the nation has none yet, what one costs, and where it could stand', /Ownerland has no military base yet/.test(await text(O, '#cab-sec'))
  && /first base costs 225 timber, 145 iron, 25 goods/i.test((await text(O, '#cab-sec')).replace(/Timber|Iron|Goods/g, s => s.toLowerCase())) && (await O.$$('#cab-sec [data-act="cab-found"]')).length >= 1, await text(O, '#cab-sec'));
const sites = await probe(O, 'sites');
check('up to three places, each one the rules allow', sites.length >= 2 && sites.length <= 3, JSON.stringify(sites));
const [site, other] = sites;

/* ── 3. a foreign base keeps the gap too: on the page, and on the server ── */
const foreign = { fields: { v: { integerValue: '1' }, t: { integerValue: String(Date.now()) }, reg: { stringValue: FR },
  bases: { arrayValue: { values: [{ mapValue: { fields: { id: { stringValue: 'e2eForeign1' }, hex: { integerValue: String(other) }, lv: { integerValue: '1' }, nm: { stringValue: 'Fort Vigil' } } } }] } } } };
check('another nation’s base stands on the second place (its public summary, as the server writes it)',
  (await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/caPublic/e2e-foreign`, { method: 'PATCH', headers: OWNER, body: JSON.stringify(foreign) })).status === 200);
check('the page hears of it', await until(() => O.evaluate(c => !!window.EDICTUM_PROBE.caBases.cabAt(c), other), 15000));
const beside = await O.evaluate(c => { const B = window.EDICTUM_PROBE.caBases; for (let d = 1; d < 4000; d++) for (const x of [c + d, c - d]) if (B.dist(x, c) === 1 && /too close/.test(B.why(x))) return x; return -1; }, other);
check('a hex of the nation’s land beside it is refused on the page', beside >= 0 && /That is too close to Fort Vigil\. Bases stand at least 3 hexes apart, foreign ones too\./.test(await probe(O, 'why', beside)), String(beside));
const ask = c => O.evaluate(c => window.claude.use('civic').then(a => a.request({ op: 'caBase', c, k: 'camp', w: 'Marrow', pay: 'cbE2eAsked01' })).then(r => 'founded ' + JSON.stringify(r), e => String((e && e.message) || e)), c);
const asked = await ask(beside);
check('and by the server, asked anyway', /too close to another base/.test(asked), asked);
const unpaid = await ask(site);
check('the server founds nothing for a price the saved record does not hold', /not set aside in your saved nation/.test(unpaid), unpaid);

/* ── 4. founded from the map ── */
await goTo(O, 'map');
await until(async () => (await view(O)) === 'map' && !!(await O.$('canvas.map-cv[data-map="main"]')), 15000);
await sleep(600);
check('a hex of the nation’s land is picked on the map', await probe(O, 'click', site));
check('the side panel offers a base there, marked as Citadel Ares 1’s', await until(async () => !!(await O.$('#map-panel .cab-panel[data-ca="ca1"] [data-act="cab-found"]:not([disabled])')), 15000), await text(O, '#map-panel'));
const panel = await text(O, '#map-panel .cab-panel');
const name = await text(O, '#map-panel .cab-form .cab-nm b');
check('with a name by its kind, the kinds to choose, and the price', /^(Fort|Camp) [A-Z][a-z]+$/.test(name) && /Its kind/.test(panel) && /Your first base costs/.test(panel) && /does not count as one of your cities/.test(panel), panel);
await O.click('#map-panel .cab-panel [data-act="cab-name"]');
const name2 = await until(async () => { const n = await text(O, '#map-panel .cab-form .cab-nm b'); return n && n !== name ? n : null; }, 5000);
check('Another name gives another', !!name2 && /^(Fort|Camp) [A-Z][a-z]+$/.test(name2), String(name2));
await O.click('#map-panel .cab-panel input[data-act="cab-kind"][value="fort"]');
const fortName = await until(async () => { const n = await text(O, '#map-panel .cab-form .cab-nm b'); return /^Fort /.test(n) ? n : null; }, 5000);
check('and the kind chosen names it', !!fortName, String(fortName));
await O.locator('#map-panel .cab-panel').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/ca-base-found-light.png' });
const before = await probe(O, 'stock');
await O.click('#map-panel .cab-panel [data-act="cab-found"]');
check('founded', await until(async () => (await state(O)).mine === 1, 25000), JSON.stringify(await state(O)));
const base = await O.evaluate(() => window.EDICTUM_PROBE.caBases.cabMine()[0]);
check('where it was picked, with the name shown', base.c === site && base.nm === fortName && base.k === 'fort' && base.lv === 1, JSON.stringify(base));
const after = await probe(O, 'stock');
check('the page paid its price', Object.entries(PRICE).every(([r, x]) => before[r] - after[r] >= x - 2 && before[r] - after[r] <= x + 0.5), JSON.stringify({ before, after }));
check('set aside in its saved record, and let go once founded', /^cb[A-Za-z0-9]{10}$/.test(base.pay || '') && await until(() => O.evaluate(() => G.S.nation.cbe === undefined), 10000), JSON.stringify({ pay: base.pay, cbe: await O.evaluate(() => G.S.nation.cbe || null) }));
/* the game's own reason comes first (ca-bases.test.mjs): a base within 4 hexes of a city gets that city's, which the
   first suggested site may be (CI, 18 Dec: 'That is too close to Port Alder'); any other hex names the base */
const cityWhy = await probe(O, 'cityWhy', site);
check('no city may be founded on its hex', /stands on this hex/.test(cityWhy) || /^That is too close to .+\. Cities must be at least 4 hexes apart\.$/.test(cityWhy), cityWhy);

/* ── 5. in the Reach's own database, sealed; nothing in the real world's ── */
const priv = await until(() => frGet(`caForces/${frUid}/bas/${base.id}`), 15000);
check('the base is the nation’s own, in the Reach’s database, with the payment that founded it', !!priv && priv.fields.nm.stringValue === fortName && priv.fields.c.integerValue === String(site) && priv.fields.reg.stringValue === FR && priv.fields.pay.stringValue === base.pay, JSON.stringify(priv || null).slice(0, 300));
const head = await frGet('caLedger/' + frUid);
const lv = head && head.fields.lv && head.fields.lv.mapValue.fields.base;
check('sealed in its ledger: a base, at level 1', !!lv && lv.mapValue.fields[base.id].integerValue === '1' && head.fields.n.integerValue === '1', JSON.stringify(head || null).slice(0, 300));
const pub = await frGet('caPublic/' + frUid);
check('in its public summary, as everyone sees it', !!pub && pub.fields.bases.arrayValue.values.some(v => v.mapValue.fields.hex.integerValue === String(site) && v.mapValue.fields.nm.stringValue === fortName), JSON.stringify(pub || null).slice(0, 300));
check('and nothing of it in the real world’s', !(await realGet(`caForces/${frUid}/bas/${base.id}`)) && !(await realGet('caLedger/' + frUid)) && !(await realGet('caPublic/' + frUid)));

/* ── 6. drawn on the map, a card in the panel and on the Cities page, light and dark ── */
await probe(O, 'paint');
check('drawn on the map, with the foreign one', await until(async () => (await state(O)).drawn >= 2, 10000), JSON.stringify(await state(O)));
check('the panel shows the base, the nation’s own', await until(async () => /Your military base/.test(await text(O, '#map-panel .cab-panel')) && (await text(O, '#map-panel .cab-panel')).includes(fortName), 10000), await text(O, '#map-panel .cab-panel'));
check('with its drawing: walls, barracks and a flag mast', !!(await O.$('#map-panel .cab-panel svg.cab-svg .cab-w')) && !!(await O.$('#map-panel .cab-panel svg.cab-svg .cab-b')) && !!(await O.$('#map-panel .cab-panel svg.cab-svg .cab-m')) && !!(await O.$('#map-panel .cab-panel svg.cab-svg .cab-f')));
const wallFill = () => O.$eval('#map-panel .cab-panel svg.cab-svg .cab-w', el => getComputedStyle(el).fill);
const sheet2 = () => O.evaluate(() => { const d = document.createElement('div'); d.style.color = 'var(--sheet-2)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; });
const light = await wallFill();
check('in the light theme’s colours', light === await sheet2(), light);
await O.screenshot({ path: OUT + '/ca-base-map-light.png' });
await O.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); window.EDICTUM_PROBE.caBases.paint(); });
await sleep(400);
const dark = await wallFill();
check('and in the dark theme’s', dark === await sheet2() && dark !== light, `${light} → ${dark}`);
await O.screenshot({ path: OUT + '/ca-base-map-dark.png' });
await goTo(O, 'cities');
check('the Cities page lists it', await until(async () => (await O.$$('#cab-sec .cab-card')).length === 1 && (await text(O, '#cab-sec .cab-card')).includes(fortName), 15000), await text(O, '#cab-sec'));
check('and prices the second', /second base costs 325 timber, 195 iron, 50 goods/i.test((await text(O, '#cab-sec')).replace(/Timber|Iron|Goods/g, s => s.toLowerCase())), await text(O, '#cab-sec'));
await O.locator('#cab-sec').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/ca-base-cities-dark.png' });
await O.evaluate(() => document.documentElement.removeAttribute('data-theme'));
await O.click(`#cab-sec .cab-card [data-act="cab-show"][data-c="${site}"]`);
check('Show on the map goes to it', await until(async () => (await view(O)) === 'map' && (await O.evaluate(() => G.S.mapCell)) === site, 10000), JSON.stringify({ site, ...(await O.evaluate(() => ({ view: G.S.view, mapCell: G.S.mapCell, mapSel: G.S.mapSel, mapInspect: G.S.mapInspect, mapClaim: G.S.mapClaim, cabSel: G.S.cabSel, hash: location.hash }))) }));

await finish();
