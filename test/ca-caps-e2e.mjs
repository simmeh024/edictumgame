// What a nation can lose at most (#849; docs/ca-caps.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - battered units: on their battalion's line and in what the division's card says of them, among the refits due in the War Room,
//     and whole again after a refit at the price shown, with nothing sealed in the ledger and Keep current's designs untouched;
//   - an attack of today's game on a nation that has lost all the land a day may cost it: the server refuses it, the page says why and
//     until when, and the army keeps its readiness; with room for one hex the attack is won and counted, by the server;
//   - the War Room: both limits beside what was lost, by the server's own count, and a change of it with no reload;
//   - a battle's report with battered units; a second attacker, who wears both down faster;
//   - the count is closed to every other nation; in the dark, and at a phone's width with nothing wider than the screen.
// The test nation, its enemy next door and their counts are written to the Reach's database (as in test/ca-war-room-e2e.mjs). Every rule is
// test/ca-caps.test.mjs's; that nothing of it is in a real region is the suite ca-dark's.
//   npm run test:ca-caps
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, clickPast, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { ordUnit } from '../functions/ca-order-core.js';
import { rfPrice } from '../functions/ca-refit-core.js';
import { blueprintOf } from '../functions/ca-designs.js';
import { ENTRIES } from '../functions/ca-config-core.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, FR = 'forbidden', FOE = 'e2e-foe', RES = ['iron', 'oil', 'goods'], HOUR = 3600000;
await clearEmulators();
const root = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/`;
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const frGet = path => fetch(root + path, { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = d => (d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null);
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encAll(v) } };
const encAll = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
const put = (path, o) => fetch(root + path, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
const view = p => p.evaluate(() => G.S.view), reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
async function press(p, sel) {
  for (let i = 0; i < 2; i++) { const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false); await p.click(sel); if (await load) return true; }
  return false;
}

/* ── 1. an admin, who makes refits short ones, and their own test nation in the Reach ── */
const O = await player('owner'); await pastBattles(O);
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const ask = (api, q) => O.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
const page0 = await ask('admin', { op: 'caCfg' }), CAPS = ['caps.land', 'caps.units', 'caps.weak', 'caps.gang'];
check('the portal has the four numbers', JSON.stringify(CAPS.map(k => page0.vals && page0.vals[k])) === '[28,0.25,0.2,0.25]', JSON.stringify(page0).slice(0, 300));
const TIMES = { 'refit.minutes': 1, 'refit.perMark': 0.0625 }, set = await ask('admin', { op: 'caCfgSet', base: page0.v, set: TIMES, note: 'Quick refits for the e2e suite' });
check('and takes short refits', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 200));
const role = await ask('admin', { op: 'setFr', uid: uidO, on: true });
check('the admin gives themself the Forbidden Reach role', role.fr === true, JSON.stringify(role));
await O.reload(); await ready(O);
await until(async () => (await who(O)).role, 15000);
await goTo(O, 'forbidden'); await until(async () => (await view(O)) === 'forbidden', 15000);
await O.click('.fbr-rules [data-act="fbr-ack"]');
await until(async () => !(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
check('the way in takes them in', await press(O, '.fbr-enter [data-act="fbr-enter"]'));
await ready(O);
check('the tab is in the Reach, with a test nation of its own', await until(async () => (await reg(O)) === FR, 25000) && await until(async () => (await who(O)).nation === 'Ownerland', 40000), JSON.stringify(await who(O)));
const me = await O.evaluate(() => G.S.uid);
await settle(O); await establish(O);
await until(async () => (await who(O)).adm, 30000);
async function grant() {
  await goTo(O, 'nation'); await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
  await O.click('.fr-bar [data-act="frt-go"]'); await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-iron')), 15000);
  for (const r of RES) await O.fill('#frt-' + r, '400');
  await O.click('[data-act="frt-mat"]');
}
await grant();
const stock = () => O.evaluate(() => window.EDICTUM_PROBE.caOrders.stock()), granted = () => until(async () => { const s = await stock(); return s.iron >= 300 && s.oil >= 100 && s.goods >= 100; }, 25000);
let has = await granted(); if (!has) { await O.reload(); await ready(O); has = await granted(); }
check('the tester tools grant the materials', has, JSON.stringify(await stock()));
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);

/* ── 2. an enemy next door, at war with it; a base, two divisions with battered units, and what each side lost today ── */
const t0 = Date.now();
const place = await O.evaluate(() => { const { MAP, territory } = G, l = G.S.nation.loc, cap = l.r * MAP.COLS + l.c, T = territory(), out = [];
  let ring = new Set([cap]); const seen = new Set(ring);
  for (let k = 0; k < 14 && !out.length; k++) { const next = new Set(); for (const c of ring) for (let d = 0; d < 6; d++) { const x = MAP.nbr[c * 6 + d]; if (x >= 0 && !seen.has(x)) { seen.add(x); next.add(x); } } ring = next;
    if (k >= 5) for (const c of ring) if (MAP.T[c] >= 2 && T.owner[c] < 0 && [0, 1, 2, 3, 4, 5].every(d => MAP.T[MAP.nbr[c * 6 + d]] >= 2)) { out.push(c); break; } }
  return { cap, out, cols: MAP.COLS }; });
check('there is room for a neighbour', place.out.length === 1, JSON.stringify(place));
const src = await frGet('nations/' + me), rec = JSON.parse(fieldsText(src.fields)), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const foe = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - 5 * 86400000, loc: at(place.out[0]), claims: [], conq: [], log: [], cities: (rec.cities || []).slice(0, 1).map(c => ({ ...c, c: place.out[0], nm: 'Braskholm' })), wars: { [me]: { t: t0 - 2000, g: 'c' } } };
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete foe[k];
const { z: _z, ...fields } = src.fields;
const wrote = await fetch(root + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(foe) }, army: { doubleValue: 0.1 } } }) });
check('the enemy nation is in the Reach, at war with the test nation', wrote.status === 200, String(wrote.status));
const bat = (m, c, bt) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0, ...(bt ? { bt } : {}) });
await put('caLedger/' + me, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 30 }, { k: 'build', m: 'boltRifle', mk: 1, c: 60 }], { now: t0, o: 'e2e' }).head, reg: FR });
for (const m of ['landship', 'boltRifle']) await put(`caForces/${me}/des/${m}`, { v: 1, t: t0, ...blueprintOf(m), reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [bat('landship', 20, 12), bat('boltRifle', 40)] }, D2: { b: 'b1', n: 2, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [bat('landship', 10), bat('boltRifle', 20, 1)] } } });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.cap, lv: 1, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', bb: { motor: { lv: 1, at: t0 }, armoury: { lv: 1, at: t0 } } });
/* hexes of nobody's, far from here: n of them, lost an hour ago */
const hexes = (n, by, t = t0 - HOUR) => Object.fromEntries(Array.from({ length: n }, (_, i) => [String(200000 + i), { t: t + i, u: by }])), day = (u, d) => put(`caForces/${u}/cap/day`, { v: 1, t: Date.now(), reg: FR, ...d });
await day(me, { h: hexes(26, FOE), u: [{ t: t0 - 60000, c: 20 }] }); await day(FOE, { h: hexes(28, me) });
/* a battle in which the limit held */
await put(`caForces/${me}/rep/repCap1`, { v: 1, reg: FR, k: 'at', s: 'd', o: FOE, c: place.cap, at: t0 - 60000, t: t0 - 60000, w: false, p: 70, q: 40, ls: '', g: { terrain: 'plains', forest: false },
  me: { d: 'D1', n: 1, ty: 'tanks', u: [{ i: 0, m: 'landship', mk: 1, c: 32, l: 12, b: 12, sc: [0, 0, 0, 0, 0, 0] }], k: 9, w: 15, xg: 0.1, rd: { p: 3, m: 3 }, f: {} }, him: { n: 1, ty: 'tanks', u: [{ b: 'tanks', m: ['landship'], lo: 1, hi: 4 }] } });
await O.reload(); await ready(O);
await until(() => O.evaluate(id => !!G.S.world[id], FOE), 20000);
const VALS = { ...Object.fromEntries(Object.entries(ENTRIES).filter(([, e]) => e.def !== undefined).map(([k, e]) => [k, e.def])), ...TIMES };
check('the page has the numbers, from the Reach’s copy', await until(() => O.evaluate(() => { const V = window.EDICTUM_PROBE.caCaps.vals(); return V['caps.land'] === 28 && V['caps.gang'] === 0.25 && window.EDICTUM_PROBE.caCfg.caCfg('refit.perMark') === 0.0625; }), 30000));
const flat = async sel => { const l = O.locator(sel).first(); if (!(await l.count())) return ''; await l.scrollIntoViewIfNeeded(); return (await l.innerText()).replace(/\s+/g, ' ').trim(); };
const shot = async (sel, name) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-caps-${name}.png` }); };
const army = async () => doc(await frGet('caForces/' + me)), cap = async u => doc(await frGet(`caForces/${u}/cap/day`));

/* ── 3. an attack of today's game on land that cannot pass, and one on land that can ── */
const pick = () => O.evaluate(id => { const T = G.territory(), mi = T.byId[G.myId()], P = window.EDICTUM_PROBE.csg; let best = null;
  for (const [cell, reach] of G.frontier(T)) { const bi = T.owner[cell], o = T.list[bi]; if (!o || o.id !== id || T.isCap[cell] || (P && P.csgCity(T, cell))) continue; const p = G.battle(T, cell, mi, bi, reach).p; if (!best || p > best.p) best = { cell, p }; } return best; }, FOE);
const goal = await until(pick, 20000);
check('the enemy’s land borders its own', !!goal, JSON.stringify(place));
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 10000);
const target = c => O.evaluate(c => { G.S.mapTarget = c; G.S.warMsg = ''; G.updateMapPanel(); }, c);
async function attack(c) {
  await target(c); if (!(await O.$('#map-panel [data-act="attack"]:not([disabled])'))) return 'no button: ' + await text(O, '#map-panel');
  await clickPast(O, '#map-panel [data-act="attack"]');
  return await until(() => O.evaluate(() => (/Victory|held the line|not ready|could not be reached|referee|lost as much land/.test(G.S.warMsg || '') ? G.S.warMsg : '')), 20000) || await O.evaluate(() => G.S.warMsg);
}
const rests = () => O.evaluate(() => JSON.stringify([G.S.nation.army, (G.S.nation.conq || []).length])), r0 = await rests();
/* a server that has just started may answer too late the first time: the page says so, and to press Attack again */
let said = await attack(goal.cell); for (let i = 0; i < 3 && /could not be reached/.test(said); i++) said = await attack(goal.cell);
check('refused: the page says why, and until when', /^Brask has lost as much land as it can in 21 hours, to all its enemies together\. You can attack its land again in (19 h|20 h|19 hours|20 hours)[^.]*\. Your army lost no readiness\.$/.test(said), said);
check('and so it is: the same readiness, no hex, and nothing counted', (await rests()) === r0 && Object.keys((await cap(FOE)).h).length === 28, JSON.stringify([r0, await rests()]));
await shot('#map-panel', 'refused');
await day(FOE, { h: hexes(27, me) });
let msg = '', n = 0; while (n < 10 && !/^Victory/.test(msg) && !/^no button/.test(msg)) { n++; msg = await attack(goal.cell); }
check('with room for one hex more the attack is won', /^Victory/.test(msg), n + ': ' + msg);
const F = await cap(FOE); check('and counted by the server: by whom, and when', Object.keys(F.h).length === 28 && F.h[goal.cell] && F.h[goal.cell].u === me && F.h[goal.cell].t > t0, JSON.stringify(F.h[goal.cell]));
const next = await until(pick, 10000), full = await attack(next.cell); check('the next one is refused again', /^Brask has lost as much land/.test(full), full);

/* ── 4. the War Room ── */
await goTo(O, 'war'); await until(async () => (await view(O)) === 'war' && !!(await O.$('#cwm-losses')), 25000);
check('the hexes lost of the 28, by the server’s own count, with who took them', await until(async () => /Hexes lost 26 of 28 Brask: 26\. The most you can lose in 21 hours, to all your enemies together\. A hex you win back does not count\./.test(await flat('#cwm-losses')), 20000), await flat('#cwm-losses'));
check('and what more can be destroyed: a quarter of 90 left and 20 lost, rounded up, less those 20', /In your defence 8 more units can be destroyed for now\. Beyond that yours are battered, not lost\./.test(await flat('#cwm-losses')), await flat('#cwm-losses'));
/* the designs come after the page (ca.refit-designs), so a fast machine sees the muster without them first */
check('the refits due name the battered units', await until(async () => /Refits due 2 battalions In 2 divisions, with 13 battered units\. Refit your divisions/i.test(await flat('#cwm-muster')), 20000), await flat('#cwm-muster'));
await shot('#cwm-losses', 'war-room');
await day(me, { h: hexes(28, FOE), u: [{ t: t0 - 60000, c: 30 }] });
check('more lost: it is there with no reload, with when the next hex can be taken', await until(async () => /Hexes lost 28 of 28 Brask: 28\. That is the most you can lose in 21 hours, to all your enemies together\. The next hex can be taken in (19|20) h/.test(await flat('#cwm-losses')) && /You have lost as many units in your defence as a day can cost you\./.test(await flat('#cwm-losses')), 15000), await flat('#cwm-losses'));
check('the page follows its own count, and only here', await O.evaluate(() => window.__edictum.listeners().list.some(l => l.name === 'ca.cap-day')));
const other = await O.evaluate(async id => { try { await G.S.db.doc('caForces/' + id + '/cap/day').get(); return 'read'; } catch (e) { return String(e && (e.code || e.message)); } }, FOE); check('nobody may read another nation’s', /permission|not_granted/.test(other), other);
await O.click('#cwm-losses details[data-uxk="fights"] > summary'); await until(async () => !!(await O.$('#cwm-losses [data-crp="see"]')), 15000); await O.locator('#cwm-losses [data-crp="see"]').first().click();
const rep = () => text(O, '#crp-dlg').catch(() => ''); check('a battle’s report: how many were lost, how many battered, and why', await until(async () => /Landship Mk 1\s*lost 12 of 32, 12 battered[\s\S]*12 units were battered, not destroyed: you had lost as many units as a day of defence can cost you\./.test(await rep()), 15000), await rep());
await sleep(600); await O.screenshot({ path: `${OUT}/ca-caps-report.png` }); await O.keyboard.press('Escape'); await until(async () => !(await O.$('#crp-dlg')), 5000);

/* ── 5. another attacker beside it: the war wears both down faster ── */
const gang = await O.evaluate(([foe, me]) => { const keep = [G.S.nation, G.S.world], P = window.EDICTUM_PROBE.caCaps, t = Date.now() - 60000, ask = more => { const mine = { ...G.clone(keep[0]), wars: { [foe]: { t, g: 'c' } } }, his = { ...G.clone(keep[1][foe]), wars: {} }, w = { ...keep[1], [foe]: his }; if (keep[1][me]) w[me] = mine; if (more) w['e2e-third'] = { ...G.clone(his), name: 'Corvin', loc: { ...his.loc, r: his.loc.r + 40 }, wars: { [foe]: { t, g: 'c' } } }; G.S.nation = mine; G.S.world = w; const W = P.weary(Date.now()); return [P.gang(foe), W.rate, W.wars.map(x => x.m)]; };
  try { return [ask(false), ask(true)]; } finally { [G.S.nation, G.S.world] = keep; } }, [FOE, me]);
check('one attacker: as it was; two: 25% faster', gang[0][0] === 1 && gang[1][0] === 1.25 && Math.abs(gang[1][1] / gang[0][1] - 1.25) < 1e-9, JSON.stringify(gang));

/* ── 6. battered units on the Cities page, and a refit ── */
await goTo(O, 'cities'); await until(async () => !!(await O.$('.cdv-div[data-id="D1"]')), 20000);
const D1 = () => text(O, '.cdv-div[data-id="D1"]').catch(() => ''), says = p => RES.filter(r => p[r]).map(r => `${p[r]} ${r}`).join(', '), P1 = rfPrice(VALS, { 1: 20 }, 1, ordUnit(VALS, 'tanks', 1), 12);
check('their battalion says how many, and the card what it means and what a refit costs', await until(async () => { const t = await D1(); return /12 battered/.test(t) && new RegExp(`Refit 1 battalion to make battered units whole: ${says(P1)} · done in`).test(t) && /12 units are battered: they fight 20% less well until a refit makes them whole\./.test(t); }, 30000), says(P1) + ' | ' + (await D1()).slice(0, 1200));
await shot('.cdv-div[data-id="D1"]', 'card');
const s1 = await stock(), before = doc(await frGet('caLedger/' + me)).n;
await O.click('.cdv-div[data-id="D1"] [data-crf="go"]');
let A = null; check('refitted: the server keeps the units it makes whole, at that price', await until(async () => { A = await army(); return !!A.div.D1.s[0].rf; }, 25000) && A.div.D1.s[0].rf.bt === 12 && A.div.D1.s[0].bt === 12 && says(A.div.D1.s[0].rf.p) === says(P1) && !A.div.D1.s[1].rf, JSON.stringify(A.div.D1).slice(0, 600));
check('and the page paid it', await until(async () => { const s = await stock(); return RES.every(r => Math.abs(s1[r] - s[r] - (P1[r] || 0)) <= 1.5); }, 15000), JSON.stringify([s1, await stock(), P1]));
check('done: whole again, the same units at the same mark, and nothing sealed', await until(async () => { A = await army(); return !A.div.D1.s[0].rf; }, 90000) && A.div.D1.s[0].bt === undefined && JSON.stringify(A.div.D1.s[0].u) === '{"1":20}' && doc(await frGet('caLedger/' + me)).n === before, JSON.stringify(A.div.D1).slice(0, 600));
check('the card says nothing of battered units any more', await until(async () => { const t = await D1(); return !/\d battered|(is|are) battered/.test(t) && /Every unit has the current mark\./.test(t); }, 20000), (await D1()).slice(0, 900));

/* ── 7. the dark, and a phone ── */
await O.setViewportSize({ width: 375, height: 812 }); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(600);
const wide = sel => O.evaluate(sel => { const W = document.documentElement.clientWidth, l = [...document.querySelectorAll(sel + ', ' + sel + ' *')].filter(e => e.getBoundingClientRect().width > 1); return { n: l.length, over: l.filter(e => e.getBoundingClientRect().right > W + 1).map(e => String(e.className || e.tagName)).slice(0, 5) }; }, sel);
let W = await wide('.cdv-div[data-id="D2"]'); check('at phone width nothing of a card with battered units is wider than the screen', W.n > 10 && !W.over.length && /1 unit is battered: it fights 20% less well until a refit makes it whole\./.test(await text(O, '.cdv-div[data-id="D2"]')), JSON.stringify(W)); await shot('.cdv-div[data-id="D2"]', 'card-phone-dark');
await goTo(O, 'war'); await until(async () => !!(await O.$('#cwm-shut')), 25000); await flat('#cwm-losses'); await sleep(400);
W = await wide('#cwm-losses'); check('nor of the losses in the War Room', W.n > 10 && !W.over.length, JSON.stringify(W)); await shot('#cwm-losses', 'war-room-phone-dark');

await finish();
