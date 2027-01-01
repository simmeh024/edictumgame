// Found a Military Base from the map (#797; docs/ca-bases.md), in a real game page on the emulators:
//   - an admin's own test nation in the Forbidden Reach, settled, with materials from the tester tools;
//   - the page follows the nation's bases and the region's; the Cities page says where a base could stand;
//   - a hex picked on the map: the side panel offers the base, with its name, kind and price, and founds it;
//   - the server sealed it in the nation's ledger and wrote it in the Reach's own database, private and public, and
//     nothing in the real world's; the page set the price aside in its saved record first, and let it go once founded;
//     the base is drawn on the map, has its card in the panel and on the Cities page, in the light theme and the dark;
//     no city may then be founded on its hex; Show on the map goes to it (a nation still placing its first land too);
//   - a foreign base keeps the gap too: a hex beside it is refused on the page, and by the server when asked anyway;
//   - the server founds nothing for a payment the saved record does not hold;
//   - raised a level (#798): the card shows the Outpost's level and slots and what a Camp costs; Raise to Camp sets the
//     price aside, the server starts it (a quarter of the hours in the Reach) with its due event, and once the hours are
//     up (the test moves its end to now) the page asks the region's resolver, which makes it a Camp: the card, the
//     base, its ledger and its public summary say so;
//   - the base's own buildings (#799): the Cities page's Base buildings section shows the Camp's six slots and offers the
//     Motor Pool free, as the base's first factory; Build Motor Pool starts it with no payment (a quarter of the hours),
//     and once its end is moved to now the page asks the resolver, which puts Motor Pool I in the base and seals it in
//     the ledger, in the Reach's database alone; then the Armoury, a second factory, is paid: set aside and let go.
//   - a division formed from the base's reserve (#800; docs/ca-divisions.md): the tester tools build tier I units, which
//     wait in the Camp's reserve on the Cities page; two of its battalions chosen, Form the division sends it, and the
//     server writes the army record and seals the change in the ledger, in the Reach's database and nowhere else.
//   - the division raised to readiness grade II (#802; docs/ca-readiness.md): its card shows grade I's points and what
//     grade II costs; Raise to grade II sets the price aside and the server keeps the grade in the army record, the
//     payment on the base, and seals the raise in the ledger (kind ready); grade III then waits for a Drill Ground.
//   - soldiers, manpower and crews (#803; docs/ca-manpower.md): the Camp's card says how many soldiers it houses and that
//     it has no Barracks blocks for them; the Soldiers and manpower section counts the army; an order that would pass
//     the manpower pool is warned of; more units leave the nation's people as many as before, and once the army has
//     passed the pool the section warns of it.
//   - the division's commander (#801; docs/ca-commanders.md): a Colonel with a generated name, four battalions, the raise
//     banked as training merit; once the days are there, Promote to Brigadier, kept in the army record and sealed in the
//     ledger (kind cmd), in the Reach's database alone.
// That nothing of it shows in a real region while ca1 is off is the suite ca-dark's; the rules for each hex are
// test/ca-bases.test.mjs's, the server's transaction test/ca-bases-store.test.mjs's.
//   npm run test:ca-base
import { readFileSync } from 'node:fs';
import { clickPast, player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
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
/* a part of the page brought on screen for its picture, found and scrolled in one go: a redraw in between takes the found
   one off the page, which fails a locator's scroll */
const see = (p, sel) => p.evaluate(s => document.querySelector(s)?.scrollIntoView({ block: 'nearest' }), sel);
/* a button that pays from the stock. The page sets the price aside in a save first, and when something else changed the
   nation during that save it gives the price back and asks the player to try again in a moment: then pressed again, as a
   player would (three times at most). A notice of an achievement may lie over the button, and stays while the pointer is
   on it: clickPast closes it (23 Dec 2026) */
async function pay(p, sel) {
  for (let i = 1; i <= 3; i++) {
    await clickPast(p, sel);
    const said = await until(() => p.evaluate(() => { const X = window.EDICTUM_PROBE, A = X.caBases.CAB, D = X.caDivs.CDV; return A.busy || D.busy ? null : { m: [A.msg, X.caBld.CBB.msg, D.msg].join(' ') }; }), 30000);
    if (!said || !/could not be set aside just now/.test(said.m)) return;
    console.log(`pay: asked to try again (${i})`, sel); await sleep(1500);
  }
}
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
/* the role is given to a nation the server knows: its first save may still be on its way on a slow machine */
check('the nation is saved', await until(async () => !!(await realGet('nations/' + uidO)), 30000));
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
/* settled where this suite has room, by the page's own rules: the three places for a base it can offer, and beside the
   second one a free hex of the nation's land (sections 2 and 3 need them). The first land is 16 hexes, and a river, a gold
   deposit or the sea in it may leave one place alone, which failed this suite at random (22 Dec). The land a hex would
   bring is the page's own, worked out with the nation set there for that one look */
check('the page has the config’s numbers for bases', await until(() => O.evaluate(() => !/not ready yet/.test(window.EDICTUM_PROBE.caBases.cabLimitWhy(Date.now()))), 15000));
const room = c => O.evaluate(c => {
  const B = window.EDICTUM_PROBE.caBases, n = G.S.nation, now = Date.now(), { COLS, N } = G.MAP;
  G.S.nation = { ...n, loc: { r: Math.floor(c / COLS), c: c % COLS, m: n.cv } };
  try {
    const T = G.territory(), sites = B.cabSites(T, now);
    if (sites.length < 3) return false;
    for (let x = 0; x < N; x++) if (B.dist(x, sites[1]) === 1 && !B.cabSpotWhy(x, T, now)) return true;
    return false;
  } finally { G.S.nation = n; }
}, c);
await settle(O, room); await establish(O);
check('the test nation is settled on the map', await O.evaluate(() => !!G.S.nation.loc));
check('with the Reach’s tools, as an admin’s own test account', await until(async () => (await who(O)).adm, 30000), JSON.stringify(await who(O)));
/* materials from the tester tools, up to the stockpile's room */
async function grant() {
  await goTo(O, 'nation');
  await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
  await O.click('.fr-bar [data-act="frt-go"]');
  await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-timber')), 15000);
  for (const r of ['timber', 'iron', 'goods']) await O.fill('#frt-' + r, '1500');
  await O.click('[data-act="frt-mat"]');
}
await grant();
/* a base needs 10 million people (#798): more than a new nation has. The rules let a save grow 1.35 times a day from the
   last saved figure, so the test raises that figure first, as the alliance suites do, and then the game saves 20 */
const savedPop = async () => { const d = await frGet('nations/' + frUid); const t = d && fieldsText(d.fields); return t ? JSON.parse(t).pop : null; };
let grown = false;
for (let i = 0; i < 5 && !grown; i++) {
  await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/nations/${frUid}?updateMask.fieldPaths=pop`, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { pop: { doubleValue: 20 } } }) });
  await O.evaluate(() => { const n = G.clone(G.S.nation); n.pop = 20; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); });
  grown = await until(async () => (await savedPop()) >= 19.9, 8000);
}
check('20 million people, saved', grown, String(await savedPop()));
check('with them the nation may hold one base', await until(() => O.evaluate(() => window.EDICTUM_PROBE.caBases.cabAllowed(Date.now()).may === 1), 10000), JSON.stringify(await O.evaluate(() => window.EDICTUM_PROBE.caBases.cabAllowed(Date.now()))));
const PRICE = await probe(O, 'cabPrice', 1);
check('the first base’s price is the config’s', JSON.stringify(PRICE) === JSON.stringify({ timber: 225, iron: 145, goods: 25 }), JSON.stringify(PRICE));
check('the tester tools grant the materials for it', await until(async () => { const s = await probe(O, 'stock'); return Object.keys(PRICE).every(r => s[r] >= PRICE[r] + 50); }, 25000), JSON.stringify(await probe(O, 'stock')));

/* ── 2. the page follows the bases; the Cities page says where one could stand ── */
check('the page follows the nation’s own bases and the region’s, with none yet', await until(async () => { const s = await state(O); return s.mine === 0 && s.off === 2 && s.reads >= 2 && !s.err; }, 20000), JSON.stringify(await state(O)));
await goTo(O, 'cities');
check('the Cities page has a Military bases section, marked as Citadel Ares 1’s', await until(async () => !!(await O.$('#cab-sec[data-ca="ca1"]')), 15000), (await text(O, 'main')).slice(0, 300));
check('which says how many the nation may hold', /Ownerland may hold 1 military base: one from 10 million people/.test(await text(O, '#cab-sec')), await text(O, '#cab-sec'));
check('which says the nation has none yet, what one costs, and where it could stand', /Ownerland has no military base yet/.test(await text(O, '#cab-sec'))
  && /first base costs 225 timber, 145 iron, 25 goods/i.test((await text(O, '#cab-sec')).replace(/Timber|Iron|Goods/g, s => s.toLowerCase())) && (await O.$$('#cab-sec [data-act="cab-found"]')).length >= 1, await text(O, '#cab-sec'));
const sites = await probe(O, 'sites');
check('up to three places, each one the rules allow', sites.length >= 2 && sites.length <= 3, JSON.stringify(sites));
const [site, other] = sites;

/* ── 3. a foreign base keeps the gap too: on the page, and on the server ── */
check('another nation’s base stands on the second place (its public summary and the region’s base map, as the server writes them)',
  await putSummary('e2e-foreign', { v: 1, t: Date.now(), reg: FR, bases: [{ id: 'e2eForeign1', hex: other, lv: 1, nm: 'Fort Vigil' }] }));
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
await see(O, '#map-panel .cab-panel');
await O.screenshot({ path: OUT + '/ca-base-found-light.png' });
const before = await probe(O, 'stock');
await pay(O, '#map-panel .cab-panel [data-act="cab-found"]');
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
check('sealed in its ledger: a base, at level 1', !!lv && lv.mapValue.fields[base.id].integerValue === '1' && head.fields.n.integerValue === '4', JSON.stringify(head || null).slice(0, 300));
/* its starter division (#820; functions/ca-starter.js): written by the server and sealed with the founding */
const army0 = await frGet('caForces/' + frUid), start = Object.entries((army0 && army0.fields.div.mapValue.fields) || {}), [starter, sd] = start[0] || [];
check('with its starter division: 20 Bolt-action rifles and 10 Landships at the new base, sealed as built', start.length === 1 && sd.mapValue.fields.b.stringValue === base.id && sd.mapValue.fields.n.integerValue === '1' && army0.fields.rv.integerValue === '1'
  && sd.mapValue.fields.s.arrayValue.values.map(x => x.mapValue.fields.m.stringValue + ':' + x.mapValue.fields.u.mapValue.fields['1'].integerValue).join() === 'boltRifle:20,landship:10'
  && ['boltRifle', 'landship'].map(m => head.fields.u.mapValue.fields[m].mapValue.fields['1'].mapValue.fields.b.integerValue).join() === '20,10', JSON.stringify(army0 || null).slice(0, 500));
const pub = await frGet('caPublic/' + frUid);
check('in its public summary, as everyone sees it', !!pub && pub.fields.bases.arrayValue.values.some(v => v.mapValue.fields.hex.integerValue === String(site) && v.mapValue.fields.nm.stringValue === fortName), JSON.stringify(pub || null).slice(0, 300));
/* the region's base map (#1200; functions/ca-base-map.js): one document, every nation in it, made whole by this founding */
const map1 = await frGet('caBaseMap/' + FR), onMap = map1 && map1.fields.n.mapValue.fields;
check('and on the region’s base map beside the foreign one, in one document', !!onMap && !!map1.fields.ck && JSON.stringify(onMap[frUid].mapValue.fields.bases) === JSON.stringify(pub.fields.bases) && !!onMap['e2e-foreign'], JSON.stringify(map1 || null).slice(0, 400));
check('which the page follows in place of every nation’s summary', await O.evaluate(u => { const B = window.EDICTUM_PROBE.caBases.CAB; return B.off.length === 2 && B.sum.has('e2e-foreign') && B.sum.has(u); }, frUid));
check('and nothing of it in the real world’s', !(await realGet('caBaseMap/' + FR)) && !(await realGet(`caForces/${frUid}/bas/${base.id}`)) && !(await realGet('caLedger/' + frUid)) && !(await realGet('caForces/' + frUid)) && !(await realGet('caPublic/' + frUid)));

/* ── 6. drawn on the map, a card in the panel and on the Cities page, light and dark ── */
await probe(O, 'paint');
check('drawn on the map, with the foreign one', await until(async () => (await state(O)).drawn >= 2, 10000), JSON.stringify(await state(O)));
check('the panel shows the base, the nation’s own', await until(async () => /Your military base/.test(await text(O, '#map-panel .cab-panel')) && (await text(O, '#map-panel .cab-panel')).includes(fortName), 10000), await text(O, '#map-panel .cab-panel'));
check('with its drawing: walls, barracks and a flag mast', !!(await O.$('#map-panel .cab-panel svg.cab-svg .cab-w')) && !!(await O.$('#map-panel .cab-panel svg.cab-svg .cab-b')) && !!(await O.$('#map-panel .cab-panel svg.cab-svg .cab-m')) && !!(await O.$('#map-panel .cab-panel svg.cab-svg .cab-f')));
/* read in one go, and again while a redraw leaves no colour: an element just taken off the page has none */
const wallFill = async not => await until(() => O.evaluate(not => { const el = document.querySelector('#map-panel .cab-panel svg.cab-svg .cab-w'), c = el ? getComputedStyle(el).fill : ''; return c && c !== not ? c : null; }, not), 5000) || '';
const sheet2 = () => O.evaluate(() => { const d = document.createElement('div'); d.style.color = 'var(--sheet-2)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; });
const light = await wallFill();
check('in the light theme’s colours', light === await sheet2(), light);
await O.screenshot({ path: OUT + '/ca-base-map-light.png' });
await O.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); window.EDICTUM_PROBE.caBases.paint(); });
await sleep(400);
const dark = await wallFill(light);
check('and in the dark theme’s', dark === await sheet2() && dark !== light, `${light} → ${dark}`);
await O.screenshot({ path: OUT + '/ca-base-map-dark.png' });
await goTo(O, 'cities');
check('the Cities page lists it', await until(async () => (await O.$$('#cab-sec .cab-card')).length === 1 && (await text(O, '#cab-sec .cab-card')).includes(fortName), 15000), await text(O, '#cab-sec'));
check('and, holding as many as 20 million people allow, says what brings the next (#798)', /Ownerland holds as many military bases as it may: 1\. One more comes at 25 million people, or with a General Staff\./.test(await text(O, '#cab-sec')) && !(await O.$('#cab-sec [data-act="cab-found"]')), await text(O, '#cab-sec'));
await see(O, '#cab-sec');
await O.screenshot({ path: OUT + '/ca-base-cities-dark.png' });
await O.evaluate(() => document.documentElement.removeAttribute('data-theme'));
await O.click(`#cab-sec .cab-card [data-act="cab-show"][data-c="${site}"]`);
check('Show on the map goes to it', await until(async () => (await view(O)) === 'map' && (await O.evaluate(() => G.S.mapCell)) === site, 10000), JSON.stringify({ site, ...(await O.evaluate(() => ({ view: G.S.view, mapCell: G.S.mapCell, mapSel: G.S.mapSel, mapInspect: G.S.mapInspect, mapClaim: G.S.mapClaim, cabSel: G.S.cabSel, hash: location.hash }))) }));

/* ── 7. raised a level: an Outpost to a Camp (#798) ── */
const low = t => t.replace(/Timber|Iron|Goods/g, x => x.toLowerCase());
const cardSel = `#cab-sec .cab-card[data-id="${base.id}"]`;
await goTo(O, 'cities');
check('the card shows the Outpost’s level, divisions and slots', await until(async () => /Outpost: 1 division, 5 building slots, the first factory free/.test(await text(O, cardSel)), 15000), await text(O, cardSel));
check('and what a Camp holds, costs and takes', /Next, Camp: 2 divisions, 6 building slots\. Raising it costs 300 timber, 195 iron, 35 goods and takes 4 hours\./.test(low(await text(O, cardSel))), await text(O, cardSel));
const UP = { timber: 300, iron: 195, goods: 35 };
await grant();
check('the tester tools grant the materials for it', await until(async () => { const s = await probe(O, 'stock'); return Object.keys(UP).every(r => s[r] >= UP[r] + 20); }, 25000), JSON.stringify(await probe(O, 'stock')));
await goTo(O, 'cities');
await until(async () => !!(await O.$(`${cardSel} [data-act="cab-up"]:not([disabled])`)), 15000);
const before2 = await probe(O, 'stock');
await pay(O, `${cardSel} [data-act="cab-up"]`);
check('Raise to Camp starts it: the card says it is becoming a Camp', await until(async () => /Becoming a Camp: ready in/.test(await text(O, cardSel)), 20000), await text(O, cardSel) + ' ' + JSON.stringify(await state(O)));
const upDoc = await until(async () => { const d = await frGet(`caForces/${frUid}/bas/${base.id}`); return d && d.fields.up ? d : null; }, 15000);
const up = upDoc && upDoc.fields.up.mapValue.fields;
check('on the base: to level 2, paid with a payment of its own, a quarter of 4 hours in the Reach', !!up && up.lv.integerValue === '2' && /^cb[A-Za-z0-9]{10}$/.test(up.pay.stringValue) && up.pay.stringValue !== base.pay
  && Number(up.end.integerValue) - Number(up.at.integerValue) === 3600000, JSON.stringify(up || null).slice(0, 400));
const after2 = await probe(O, 'stock');
check('the page paid its price', Object.entries(UP).every(([r, x]) => before2[r] - after2[r] >= x - 2 && before2[r] - after2[r] <= x + 0.5), JSON.stringify({ before2, after2 }));
check('set aside and let go once started', await until(() => O.evaluate(() => G.S.nation.cbe === undefined), 10000));
const dueOf = async () => { const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/caDue?pageSize=100`, { headers: OWNER }).then(r => r.json()); return (r.documents || []).find(d => d.fields.k && d.fields.k.stringValue === 'baseUp' && d.fields.x && d.fields.x.stringValue === base.id) || null; };
const due = await dueOf();
check('its due event waits for the end, in the Reach’s database alone', !!due && due.fields.at.integerValue === up.end.integerValue && due.fields.u.stringValue === frUid && due.fields.reg.stringValue === FR, JSON.stringify(due || null).slice(0, 300));
check('and the base is still an Outpost', (await frGet('caLedger/' + frUid)).fields.lv.mapValue.fields.base.mapValue.fields[base.id].integerValue === '1');
/* the hours pass: the upgrade's event and its end moved to now, the event first, as the page asks as soon as it sees the
   end (a page that asks before the event is due asks again 30 seconds later) */
const end = Date.now() - 1000;
const patch = (path, mask, fields) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/${path}?updateMask.fieldPaths=${mask}`, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields }) }).then(r => r.status);
check('time moved on: its end now', await patch(due.name.split('/documents/')[1], 'at', { at: { integerValue: String(end) } }) === 200
  && await patch(`caForces/${frUid}/bas/${base.id}`, 'up.end', { up: { mapValue: { fields: { end: { integerValue: String(end) } } } } }) === 200);
const lvOf = () => O.evaluate(id => (window.EDICTUM_PROBE.caBases.cabMine().find(b => b.id === id) || {}).lv, base.id);
const raised = await until(async () => (await lvOf()) === 2, 60000);
const askedRes = raised ? '' : await O.evaluate(() => window.claude.use('referee').then(a => a.caResolve()).then(r => JSON.stringify(r), e => 'refused: ' + ((e && e.message) || e)));
check('the page asks the region’s resolver, which makes it a Camp', raised, JSON.stringify({ lv: await lvOf(), state: await state(O), asked: askedRes, run: await frGet('caRes/' + FR) }));
check('the card says so, with what a Fort would cost', await until(async () => /Camp: 2 divisions, 6 building slots/.test(await text(O, cardSel)) && /Next, Fort/.test(await text(O, cardSel)), 10000), await text(O, cardSel));
const done = await frGet(`caForces/${frUid}/bas/${base.id}`);
check('the base: level 2, the upgrade in its history, none under way', done.fields.lv.integerValue === '2' && !done.fields.up && done.fields.ups.arrayValue.values.length === 1
  && done.fields.ups.arrayValue.values[0].mapValue.fields.pay.stringValue === up.pay.stringValue, JSON.stringify(done.fields).slice(0, 400));
const head2 = await frGet('caLedger/' + frUid);
check('sealed in its ledger at level 2', head2.fields.lv.mapValue.fields.base.mapValue.fields[base.id].integerValue === '2' && head2.fields.n.integerValue === '5', JSON.stringify(head2.fields).slice(0, 300));
const pub2 = await frGet('caPublic/' + frUid);
check('its public summary says Camp’s level too', pub2.fields.bases.arrayValue.values.some(v => v.mapValue.fields.id.stringValue === base.id && v.mapValue.fields.lv.integerValue === '2'), JSON.stringify(pub2.fields).slice(0, 300));
check('its due event is gone', !(await dueOf()));
await see(O, cardSel);
await O.screenshot({ path: OUT + '/ca-base-camp.png' });

/* ── 8. the base's own buildings (#799): a Motor Pool, the base's first factory, free; then a paid one ── */
const bldSel = `#cbb-sec .cbb-base[data-id="${base.id}"]`, bldState = () => O.evaluate(id => { const b = window.EDICTUM_PROBE.caBases.cabMine().find(x => x.id === id) || {}; return { bb: b.bb || null, bu: b.bu || null }; }, base.id);
await goTo(O, 'cities');
check('the Cities page has a Base buildings section, marked as Citadel Ares 1’s', await until(async () => !!(await O.$('#cbb-sec[data-ca="ca1"]')), 20000), (await text(O, 'main')).slice(-400));
check('the Camp’s six slots, none taken, and the Motor Pool free', await until(async () => /0 of 6 building slots taken/.test(await text(O, bldSel)) && /Free, the base’s first factory; 2 hours/.test(await text(O, bldSel)), 15000), await text(O, bldSel));
const stock8 = await probe(O, 'stock');
await O.click(`${bldSel} [data-cbb="go"][data-k="motor"]`);
check('Build Motor Pool starts it: the section says it is being built', await until(async () => /Building Motor Pool I: ready in/.test(await text(O, bldSel)), 20000), await text(O, bldSel) + ' ' + JSON.stringify(await O.evaluate(() => window.EDICTUM_PROBE.caBld.CBB)));
const buDoc = await until(async () => { const d = await frGet(`caForces/${frUid}/bas/${base.id}`); return d && d.fields.bu ? d : null; }, 15000);
const bu = buDoc && buDoc.fields.bu.mapValue.fields;
check('on the base: a Motor Pool I, free, a quarter of 2 hours in the Reach', !!bu && bu.k.stringValue === 'motor' && bu.lv.integerValue === '1' && bu.free.booleanValue === true && !bu.pay
  && Number(bu.end.integerValue) - Number(bu.at.integerValue) === 1800000, JSON.stringify(bu || null).slice(0, 400));
const stock8b = await probe(O, 'stock');
check('nothing paid for it', ['timber', 'iron', 'goods'].every(r => stock8b[r] >= stock8[r] - 1), JSON.stringify({ stock8, stock8b }));
const bldDue = async () => { const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/caDue?pageSize=100`, { headers: OWNER }).then(r => r.json()); return (r.documents || []).find(d => d.fields.k && d.fields.k.stringValue === 'bldUp' && d.fields.x && d.fields.x.stringValue === base.id) || null; };
const due8 = await bldDue();
check('its due event waits for the end, in the Reach’s database alone', !!due8 && due8.fields.at.integerValue === bu.end.integerValue && due8.fields.d.mapValue.fields.k.stringValue === 'motor', JSON.stringify(due8 || null).slice(0, 300));
const end8 = Date.now() - 1000;
check('time moved on: its end now', await patch(due8.name.split('/documents/')[1], 'at', { at: { integerValue: String(end8) } }) === 200
  && await patch(`caForces/${frUid}/bas/${base.id}`, 'bu.end', { bu: { mapValue: { fields: { end: { integerValue: String(end8) } } } } }) === 200);
const built = await until(async () => { const s = await bldState(); return !!(s.bb && s.bb.motor && s.bb.motor.lv === 1 && !s.bu); }, 75000);
check('the page asks the region’s resolver, which finishes it', built, JSON.stringify({ s: await bldState(), run: await frGet('caRes/' + FR) }).slice(0, 500));
check('the section shows the Motor Pool I and what it does', await until(async () => /Motor Pool\s*I\b/.test(await text(O, bldSel)) && /1 production line for tanks/.test(await text(O, bldSel)) && /1 of 6 building slots taken/.test(await text(O, bldSel)), 10000), await text(O, bldSel));
const headB = await frGet('caLedger/' + frUid), lvs = headB.fields.lv.mapValue.fields;
check('sealed in its ledger: the Motor Pool at level 1', lvs.bld && lvs.bld.mapValue.fields[base.id + '_motor'].integerValue === '1' && headB.fields.n.integerValue === '6', JSON.stringify(headB.fields).slice(0, 400));
check('its due event is gone', !(await bldDue()));
check('nothing of it in the real world’s database', !(await realGet(`caForces/${frUid}/bas/${base.id}`)) && !(await realGet('caLedger/' + frUid)));
/* a paid one: the price set aside first and let go once started (the Armoury, now a second factory) */
await grant();
await goTo(O, 'cities');
check('the Armoury is paid: level I’s price', await until(async () => /Build Armoury\s*60 timber, 40 iron, 10 goods; 2 hours/i.test(await text(O, bldSel)), 15000), await text(O, bldSel));
await until(async () => !!(await O.$(`${bldSel} [data-cbb="go"][data-k="armoury"]:not([disabled])`)), 15000);
await pay(O, `${bldSel} [data-cbb="go"][data-k="armoury"]`);
check('Build Armoury starts it', await until(async () => /Building Armoury I: ready in/.test(await text(O, bldSel)), 20000), await text(O, bldSel));
const buDoc2 = await until(async () => { const d = await frGet(`caForces/${frUid}/bas/${base.id}`); return d && d.fields.bu && d.fields.bu.mapValue.fields.k.stringValue === 'armoury' ? d : null; }, 15000);
const bu2 = buDoc2 && buDoc2.fields.bu.mapValue.fields;
check('paid with a payment of its own, set aside and let go', !!bu2 && /^cb[A-Za-z0-9]{10}$/.test(bu2.pay.stringValue) && bu2.pay.stringValue !== up.pay.stringValue && await until(() => O.evaluate(() => G.S.nation.cbe === undefined), 10000), JSON.stringify(bu2 || null).slice(0, 300));
await see(O, bldSel);
await O.screenshot({ path: OUT + '/ca-base-buildings.png' });
/* ── 9. a division formed from the base's reserve (#800): one entry more in the ledger, the Motor Pool's (8.) ── */
const divs = () => O.evaluate(() => { const D = window.EDICTUM_PROBE.caDivs.CDV; return { army: D.army, n: D.head && D.head.n, reads: D.reads, on: D.off.length, err: D.err, msg: D.msg, busy: D.busy }; });
check('the page follows the army record and the ledger head', await until(async () => { const d = await divs(); return d.on === 2 && d.reads >= 2 && d.n === 6 && !d.err; }, 20000), JSON.stringify(await divs()));
await goTo(O, 'nation');
await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
await O.click('.fr-bar [data-act="frt-go"]');
await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-u-boltRifle')), 15000);
await O.fill('#frt-u-boltRifle', '80');
await O.fill('#frt-u-landship', '40');
await O.click('[data-act="frt-units"]');
check('the tester tools build 80 rifle squads and 40 landships', await until(async () => /They are in its army ledger now/.test(await text(O, 'main')), 20000), (await text(O, 'main')).slice(0, 400));
const unitsOf = h => { const u = h && h.fields.u && h.fields.u.mapValue.fields, b = m => u && u[m] ? u[m].mapValue.fields['1'].mapValue.fields.b.integerValue : null; return [b('boltRifle'), b('landship')].join(); };
const head3 = await frGet('caLedger/' + frUid);
check('built in its army ledger, Mk 1, beside the starter’s', unitsOf(head3) === '100,50' && head3.fields.n.integerValue === '8', JSON.stringify(head3 && head3.fields).slice(0, 400));
check('and the page has them', await until(async () => (await divs()).n === 8, 15000), JSON.stringify(await divs()));
check('the game marks the grant taken, in the nation’s log', await until(() => O.evaluate(() => (G.S.nation.log || []).some(l => l.k === 'frgift' && /120 Citadel Ares units/.test(l.a))), 15000));
await goTo(O, 'cities');
const secOf = () => text(O, '#cdv-sec');
check('the Cities page has a Divisions section, marked as Citadel Ares 1’s', await until(async () => !!(await O.$('#cdv-sec[data-ca="ca1"]')), 20000), (await text(O, 'main')).slice(-400));
const baseSel = `#cdv-sec .cdv-base[data-b="${base.id}"]`;
check('the starter is the 1st Division, and the units wait in the Camp’s reserve, a Green battalion a model', await until(async () => { const t = await text(O, baseSel); return /1st Division/.test(t) && /20 of 60 squads/.test(t) && /10 of 40 tanks/.test(t) && /80 squads/.test(t) && /(?<!of )40 tanks/.test(t) && /Green \(OR-1\)/.test(t); }, 15000), await secOf());
await O.click(`${baseSel} [data-cdv="form"]`);
check('Form a division offers the reserve’s battalions', await until(async () => (await O.$$(`${baseSel} .cdv-take li`)).length === 2, 10000), await secOf());
/* ticking a battalion re-draws the page, so each box is found again */
const picked = () => O.evaluate(() => Object.values(window.EDICTUM_PROBE.caDivs.CDV.ui.take || {}).sort((a, b) => a - b).join());
for (const [m, n] of [['Bolt-action rifle', '60'], ['Landship', '40,60']]) {
  await O.locator(`${baseSel} .cdv-take li`, { hasText: m }).locator('input[data-cdv="take"]').click();
  await until(async () => (await picked()) === n, 5000);
}
check('each at a battalion’s limit at most: 60 squads, 40 tanks', (await picked()) === '40,60', JSON.stringify(await O.evaluate(() => window.EDICTUM_PROBE.caDivs.CDV.ui)));
await see(O, `${baseSel} .cdv-form`);
await O.screenshot({ path: OUT + '/ca-div-form.png' });
await O.click(`${baseSel} [data-cdv="form-go"]:not([disabled])`);
const formed = await until(async () => { const d = await divs(); const ids = Object.keys((d.army && d.army.div) || {}).filter(id => id !== starter); return ids.length === 1 && d.army.rv === 2 && !d.busy ? ids[0] : null; }, 25000);
check('formed', !!formed, JSON.stringify(await divs()));
check('the 2nd Division, mechanised, with its battalions, and 20 squads left in the reserve', await until(async () => { const t = await text(O, baseSel); return /2nd Division/.test(t) && /Mechanised/.test(t) && /60 of 60 squads/.test(t) && /40 of 40 tanks/.test(t) && /20 squads/.test(t); }, 15000), await secOf());
const rec = await frGet('caForces/' + frUid);
const slotsOf = v => v.arrayValue.values.map(x => { const f = x.mapValue.fields; return f.m.stringValue + ':' + f.u.mapValue.fields['1'].integerValue; }).join();
const dv = rec && rec.fields.div && rec.fields.div.mapValue.fields[formed];
check('the server wrote the army record, in the Reach’s database: the division at the base, the rest in its reserve', !!dv && dv.mapValue.fields.b.stringValue === base.id && dv.mapValue.fields.n.integerValue === '2'
  && slotsOf(dv.mapValue.fields.s) === 'boltRifle:60,landship:40' && slotsOf(rec.fields.rs.mapValue.fields[base.id]) === 'boltRifle:20' && rec.fields.rv.integerValue === '2' && rec.fields.reg.stringValue === FR, JSON.stringify(rec && rec.fields).slice(0, 500));
const head4 = await frGet('caLedger/' + frUid), page0 = await frGet(`caLedger/${frUid}/p/0`);
const last = page0 && page0.fields.e.arrayValue.values.at(-1).mapValue.fields;
check('and sealed the change in its ledger, its counts as they were', !!head4 && head4.fields.n.integerValue === '9' && unitsOf(head4) === '100,50' && !!last && last.k.stringValue === 'div' && last.x.stringValue === formed && last.v.stringValue === 'form' && last.o.stringValue === 'caDivNew',
  JSON.stringify({ head: head4 && head4.fields.n, last }).slice(0, 400));
check('nothing of it in the real world’s', !(await realGet('caForces/' + frUid)) && !(await realGet('caLedger/' + frUid)));
await see(O, baseSel);
await O.screenshot({ path: OUT + '/ca-div-formed.png' });
/* ── 10. the division raised to readiness grade II (#802; docs/ca-readiness.md): paid as a building is, the raise kept in
   the army record and sealed in the ledger, the payment kept on its base ── */
await grant();
await goTo(O, 'cities');
const divSel = `${baseSel} .cdv-div[data-id="${formed}"]`, rdBtn = `${divSel} [data-cdv="rd-up"]`;
check('the division’s card shows its readiness: grade I, and what grade II costs and holds', await until(async () => { const t = await text(O, divSel); return /Readiness\s*Grade I\b/.test(t) && /of 3 points/.test(t) && /Raise to grade II/.test(t) && /100 timber, 70 iron, 20 goods; 4 points, one back every/.test(t); }, 15000), await text(O, divSel).catch(() => '') || await secOf());
await until(async () => !!(await O.$(`${rdBtn}:not([disabled])`)), 15000);
await pay(O, rdBtn);
const rdRaised = await until(async () => { const d = await divs(); const x = d.army && d.army.div && d.army.div[formed]; return x && x.rd && x.rd.gr === 2 && d.army.rv === 3 && !d.busy ? x.rd : null; }, 25000);
check('raised: the page has it, the record’s revision one up', !!rdRaised, JSON.stringify(await divs()));
check('the card says grade II, and offers III only with a Drill Ground', await until(async () => { const t = await text(O, divSel); return /Grade II\b/.test(t) && /of 4 points/.test(t) && /Grade III needs a Drill Ground at the division’s base/.test(t); }, 10000), await text(O, divSel));
const rec10 = await frGet('caForces/' + frUid), dv10 = rec10 && rec10.fields.div.mapValue.fields[formed].mapValue.fields;
check('the server kept it in the army record, its battalions as they were', !!dv10 && dv10.rd.mapValue.fields.gr.integerValue === '2' && slotsOf(dv10.s) === 'boltRifle:60,landship:40' && rec10.fields.rv.integerValue === '3', JSON.stringify(dv10 || null).slice(0, 400));
const head5 = await frGet('caLedger/' + frUid), page5 = await frGet(`caLedger/${frUid}/p/0`);
const last5 = page5 && page5.fields.e.arrayValue.values.at(-1).mapValue.fields;
check('and sealed it in its ledger: kind ready, the division, grade 2', head5.fields.n.integerValue === '10' && last5.k.stringValue === 'ready' && last5.x.stringValue === formed && last5.v.integerValue === '2' && last5.o.stringValue === 'caReadyUp', JSON.stringify(last5 || null).slice(0, 300));
const bas10 = await frGet(`caForces/${frUid}/bas/${base.id}`), rdp = bas10 && bas10.fields.rdp ? bas10.fields.rdp.arrayValue.values.map(v => v.stringValue) : [];
check('paid with a payment of its own, kept on the base, set aside and let go', rdp.length === 1 && /^cb[A-Za-z0-9]{10}$/.test(rdp[0]) && rdp[0] !== bu2.pay.stringValue && await until(() => O.evaluate(() => G.S.nation.cbe === undefined), 10000), JSON.stringify(rdp));
check('nothing of it in the real world’s', !(await realGet('caForces/' + frUid)) && !(await realGet(`caForces/${frUid}/bas/${base.id}`)));
await see(O, divSel);
await O.screenshot({ path: OUT + '/ca-div-ready.png' });
/* ── 11. the division's commander (#801; docs/ca-commanders.md): a Colonel with a generated name, who commands four
   battalions; the raise to grade II was training, banked as merit; once the days of service are there (the test moves
   the rank's start back two of the Reach's days), Promote to Brigadier: the server keeps the rank and seals it ── */
const cmdOf = r => { const c = r && r.fields.div.mapValue.fields[formed].mapValue.fields.c; return c ? Object.fromEntries(Object.entries(c.mapValue.fields).map(([k, v]) => [k, v.stringValue ?? Number(v.integerValue ?? v.doubleValue)])) : null; };
const c10 = cmdOf(rec10);
check('the server gave the division a commander at its forming: a Colonel, named from the word lists, with the raise’s training banked', !!c10 && c10.r === 5 && /^\S+ \S+$/.test(c10.nm) && c10.m === 3, JSON.stringify(c10));
const cmdBtn = `${divSel} [data-cdv="cmd-up"]`;
check('the card shows the commander, the battalions the rank allows, and the merit: 3 of 5 days for Brigadier', await until(async () => { const t = await text(O, divSel); return t.includes('Colonel ' + c10.nm) && /OF-5/.test(t) && /commands up to 4 battalions/.test(t) && /Merit 3 of 5 days for Brigadier/.test(t); }, 15000), await text(O, divSel));
check('Promote to Brigadier waits for the merit', !!(await O.$(`${cmdBtn}[disabled]`)));
/* two of the Reach's days of service (half a real day): the rank's start moved back, in the Reach's database */
const back = Date.now() - 2 * 86400000 / 4 - 60000;
const moved = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/caForces/${frUid}?updateMask.fieldPaths=${encodeURIComponent('div.`' + formed + '`.c.t')}`, {
  method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { div: { mapValue: { fields: { [formed]: { mapValue: { fields: { c: { mapValue: { fields: { t: { integerValue: String(back) } } } } } } } } } } } }),
});
check('the test moves the rank’s start back two of the Reach’s days', moved.status === 200, String(moved.status));
check('the card offers Promote to Brigadier: 5 of 5 days', await until(async () => /Merit 5 of 5 days for Brigadier/.test(await text(O, divSel)) && !!(await O.$(`${cmdBtn}:not([disabled])`)), 15000), await text(O, divSel));
await O.click(cmdBtn);
const promoted = await until(async () => { const d = await divs(); const x = d.army && d.army.div && d.army.div[formed]; return x && x.c && x.c.r === 6 && d.army.rv === 4 && !d.busy ? x.c : null; }, 25000);
check('promoted: the page has it, the record’s revision one up', !!promoted && promoted.nm === c10.nm, JSON.stringify(await divs()));
check('the card says Brigadier, five battalions (the division’s own four slots for now), and what Major General needs', await until(async () => { const t = await text(O, divSel); return t.includes('Brigadier ' + c10.nm) && /OF-6/.test(t) && /commands up to 5 battalions; the division has 4 slots/.test(t) && /Merit 0 of 10 days for Major General/.test(t); }, 10000), await text(O, divSel));
const rec11 = await frGet('caForces/' + frUid), c11 = cmdOf(rec11);
check('the server kept the rank in the army record, from now, nothing left over', !!c11 && c11.r === 6 && c11.nm === c10.nm && c11.m === 0 && c11.t > back && rec11.fields.rv.integerValue === '4', JSON.stringify(c11));
const page11 = await frGet(`caLedger/${frUid}/p/0`), last11 = page11 && page11.fields.e.arrayValue.values.at(-1).mapValue.fields;
check('and sealed it in its ledger: kind cmd, the division, OF-6', !!last11 && last11.k.stringValue === 'cmd' && last11.x.stringValue === formed && last11.v.integerValue === '6' && last11.o.stringValue === 'caCmdUp', JSON.stringify(last11 || null).slice(0, 300));
check('nothing of it in the real world’s', !(await realGet('caForces/' + frUid)) && !(await realGet('caLedger/' + frUid)));
await see(O, divSel);
await O.screenshot({ path: OUT + '/ca-div-commander.png' });

/* ── 12. soldiers, manpower and crews (#803; docs/ca-manpower.md): counted from the ledger, shown on the base's card and
   in a section of their own; nobody moves, and the manpower pool is only ever a warning ── */
const rv11 = (await frGet('caForces/' + frUid)).fields.rv.integerValue;
const crew = (f, a) => O.evaluate(([f, a]) => { const C = window.EDICTUM_PROBE.caCrews; if (f === 'warn') return C.cmpOrderWarn(a); const u = C.mods().ui; return u ? JSON.parse(JSON.stringify(u[f]() || null)) : null; }, [f, a]);
await goTo(O, 'cities');
const cmpSel = '#cmp-sec[data-ca="ca1"]';
check('the Camp’s card says how many soldiers it houses, as a city’s says its people: 100 rifle squads × 800 and 50 landships × 200', await until(async () => /· 90,000 soldiers/.test(await text(O, cardSel)), 20000), await text(O, cardSel));
check('and that it has no Barracks blocks to house them yet', /No Barracks blocks to house them yet\./.test(await text(O, cardSel)), await text(O, cardSel));
check('the Soldiers and manpower section counts the army, and says they still count among the people of their home cities', await until(async () => { const t = await text(O, cmpSel); return /90,000 soldiers in 150 units/.test(t) && /still count among the people of their home cities/.test(t); }, 15000), await text(O, cmpSel) || (await text(O, 'main')).slice(-400));
const pool = await until(() => crew('pool'), 10000);
check('the manpower pool: the people of fighting age × the mobilisation rate', !!pool && pool.pool > 0 && pool.people === Math.round(pool.people) && pool.fight > 0.2 && pool.fight < 0.5 && pool.rate === (pool.consc ? 0.03 : 0.01) && pool.pool === Math.floor(pool.people * pool.fight * pool.rate + 1e-9), JSON.stringify(pool));
check('shown only as a warning, and only once the army passes it', (90000 > pool.pool) === /Your army has passed your manpower pool/.test(await text(O, cmpSel)), await text(O, cmpSel));
/* an order: within the pool no word of it; one more squad past it, the warning */
const over = Math.max(1, Math.floor((pool.pool - 90000) / 800) + 1);
check('an order that would take the army past the pool is warned of, and still may go', /^This order needs [\d,]+ soldiers, and your manpower pool holds [\d,]+: .* It is only a warning: the order can still go\.$/.test(await crew('warn', { boltRifle: over })), await crew('warn', { boltRifle: over }));
if (over > 1) check('one squad fewer is within it: no warning', (await crew('warn', { boltRifle: over - 1 })) === '', await crew('warn', { boltRifle: over - 1 }));
/* the units come (from the tester tools, as an order's would): the people are as many as before */
const T0 = Date.now() + 10 * 60000, people = () => O.evaluate(T => G.NPX().popNow(G.S.nation, T) * 1e6, T0);
const pop0 = await people(), n0 = (await divs()).n, added = Math.max(over, 10);
await goTo(O, 'nation');
await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
await O.click('.fr-bar [data-act="frt-go"]');
await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-u-boltRifle')), 15000);
await O.fill('#frt-u-boltRifle', String(added));
await O.fill('#frt-u-landship', '0');
await O.click('[data-act="frt-units"]');
check(`the tester tools build ${added} rifle squads more`, await until(async () => /They are in its army ledger now/.test(await text(O, 'main')) && (await divs()).n === n0 + 1, 20000), (await text(O, 'main')).slice(0, 300));
const soldiers = 90000 + added * 800, shown = soldiers.toLocaleString('en-GB');
await goTo(O, 'cities');
check(`the card and the section count them: ${shown} soldiers`, await until(async () => new RegExp(`· ${shown} soldiers`).test(await text(O, cardSel)) && new RegExp(`${shown} soldiers in ${150 + added} units`).test(await text(O, cmpSel)), 15000), await text(O, cardSel) + ' | ' + await text(O, cmpSel));
const pop1 = await people();
check(`the nation’s people are as many as before: none of the ${(added * 800).toLocaleString('en-GB')} new soldiers left them`, Math.abs(pop1 - pop0) < Math.min(1000, added * 200), `${pop0} → ${pop1}`);
check('the army has passed the manpower pool now, and the section warns of it, with the pool and why it is so large', await until(async () => { const t = await text(O, cmpSel); return /Your army has passed your manpower pool\. It has [\d,]+ soldiers; the pool holds [\d,]+: \d+% of your .* people of fighting age \(18 to 40\)/.test(t) && /It is only a warning: nothing is refused for it\./.test(t); }, 15000), await text(O, cmpSel));
check('nothing of it was written: the army record is as it was', (await frGet('caForces/' + frUid)).fields.rv.integerValue === rv11, JSON.stringify((await frGet('caForces/' + frUid)).fields.rv));
await see(O, cmpSel);
await O.screenshot({ path: OUT + '/ca-manpower.png' });

await finish();
