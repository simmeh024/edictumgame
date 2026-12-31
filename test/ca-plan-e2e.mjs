// Standing orders and the alert (#860; docs/ca-plan.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - the player's test nation has two bases, each with a division, and is at war with a stronger enemy next door (written to
//     the Reach's database, as in test/ca-warnings-e2e.mjs). Both bases are on Hold, though no document says so;
//   - the Defence plan on the Cities page recommends that the smaller base falls back on the larger. One press confirms it;
//   - an enemy division sets out for a border hex. When the server sees it, the division of the base on Fall back leaves for the
//     other base, and the page says so: on the division, in the plan and in the bell;
//   - the alert, from the warning's card: paid once from the stock, the hexes on alert on the map, in the key and on a card;
//     none of it in any document the enemy can read;
//   - the battle: the base on Hold defends or the Home Guard, stronger by the alert; the player's report says so, the enemy's
//     does not; then the division is ordered home;
//   - in the dark theme, and at a phone's width with nothing wider than the screen.
// That none of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-plan.test.mjs's.
//   npm run test:ca-plan
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { marchDist } from '../functions/ca-march-core.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', FOE = 'e2e-foe';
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
/* a document written, whole or only the fields named */
const put = (path, o, some) => fetch(root + path + (some ? '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&') : ''), { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
async function press(p, sel) {
  for (let i = 0; i < 2; i++) {
    const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false);
    await p.click(sel);
    if (await load) return true;
  }
  return false;
}

/* ── 1. an admin, who sets the battle's numbers in the portal, and their own test nation in the Reach ── */
const O = await player('owner'); await pastBattles(O);
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
/* a second admin, who stays in the real world: a test nation's account has no console */
const A = await player('admin');
await setClaims(await open(A), { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
const admin = q => A.evaluate(q => window.claude.use('admin').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e) })), q);
await until(async () => !(await admin({ op: 'caCfg' })).err, 20000);
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2, 'alert.bonus': 0.25 }, note: 'The Defence Plan for the e2e suite' });
check('the portal takes the battle’s numbers, and what an alert adds', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
const role = await admin({ op: 'setFr', uid: uidO, on: true });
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
const me = await O.evaluate(() => G.S.uid);
/* an enemy capital five steps from one's own (at: a hex to look from, or the nation's own capital) whose land one can march
   to: over one's own land to a hex of theirs that is not their capital. Each nation's first land is 16 hexes round its
   capital, and the sea, a mountain or another nation's land can keep the two apart, which failed this suite at random ("no
   route", 22 Dec 2026). The land is the page's own, worked out with the enemy set there for that one look */
const enemySpot = at => O.evaluate(([foe, at]) => {
  const { MAP } = G, n = G.S.nation, w = G.S.world, loc = c => ({ ...(n.loc || { m: n.cv }), r: Math.floor(c / MAP.COLS), c: c % MAP.COLS });
  const cap = at === null ? n.loc.r * MAP.COLS + n.loc.c : at, nbrs = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0);
  try {
    if (at !== null) G.S.nation = { ...n, loc: loc(at) };
    const T0 = G.territory(); let ring = new Set([cap]); const seen = new Set(ring);
    for (let k = 0; k < 5; k++) { const next = new Set(); for (const c of ring) for (const x of nbrs(c)) if (!seen.has(x)) { seen.add(x); next.add(x); } ring = next; }
    for (const c of ring) {
      if (MAP.T[c] < 2 || T0.owner[c] >= 0 || nbrs(c).length < 6 || nbrs(c).some(x => MAP.T[x] < 2)) continue;
      const e = { ...G.clone(n), name: 'Brask', loc: loc(c), claims: [], conq: [], log: [], cities: [] };
      for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete e[k];
      G.S.world = { ...w, [foe]: e };
      const T = G.territory(), my = T.byId[G.S.uid], en = T.byId[foe]; if (my === undefined || en === undefined) continue;
      const been = new Set([cap]), todo = [cap], near = new Set(nbrs(cap));
      while (todo.length) for (const y of nbrs(todo.pop())) {
        if (T.owner[y] === en && !T.isCap[y] && !near.has(y)) return { cap, best: c, cols: MAP.COLS, loc: loc(cap) };
        if (T.owner[y] === my && !been.has(y)) { been.add(y); todo.push(y); }
      }
    }
    return { cap, best: -1, cols: MAP.COLS, ring: ring.size };
  } finally { G.S.nation = n; G.S.world = w; }
}, [FOE, at]);
await settle(O, async c => (await enemySpot(c)).best >= 0); await establish(O);
await until(async () => (await who(O)).adm, 30000);
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);

/* ── 2. two bases, an enemy nation next door and its division ── */
const place = await enemySpot(null).catch(e => ({ best: -1, err: String(e) }));
check('there is room for an enemy nation five hexes from the capital, with a way to its land', place.best >= 0, JSON.stringify(place));
/* the second base: a land hex of the nation's own three hexes or fewer from the capital, by land, away from the enemy */
const second = await O.evaluate(([cap, foe]) => { const { MAP } = G, T = G.territory(), my = T.byId[G.S.uid], nb = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0), at = new Map([[cap, 0]]), q = [cap]; while (q.length) { const c = q.shift(); for (const x of nb(c)) if (!at.has(x) && MAP.T[x] >= 2 && T.owner[x] === my) { at.set(x, at.get(c) + 1); q.push(x); } }
  const far = c => Math.hypot(MAP.cx[c] - MAP.cx[foe], MAP.cy[c] - MAP.cy[foe]); return [...at].filter(([c, d]) => d >= 1 && !T.isCap[c]).sort((a, b) => far(b[0]) - far(a[0]))[0]?.[0] ?? -1; }, [place.cap, place.best]);
check('and a second hex of the nation’s own for its other base', second >= 0, String(second));
const mine = await frGet('nations/' + me), rec = JSON.parse(fieldsText(mine.fields)), t0 = Date.now(), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const foe = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - 5 * 86400000, loc: at(place.best), claims: [], conq: [], log: [], cities: (rec.cities || []).slice(0, 1).map(c => ({ ...c, c: place.best, nm: 'Braskholm' })), wars: { [me]: { t: t0 - 2000, g: 'c' } } };
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete foe[k];
const { z: _z, ...fields } = mine.fields;
const wrote = await fetch(root + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(foe) }, army: { doubleValue: 0.1 } } }) });
check('the enemy nation is in the Reach, at war with the test nation', wrote.status === 200, String(wrote.status));
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), sealed = (m, c) => ledgerNext(ledgerEmpty(), [{ k: 'build', m, mk: 1, c }], { now: t0, o: 'e2e' }).head, div = (b, n, m, c, more = {}) => ({ b, n, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(m, c)], ...more });
await put('caLedger/' + me, { ...sealed('boltRifle', 50), reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: div('b1', 1, 'boltRifle', 30), D2: div('b2', 2, 'boltRifle', 20) } });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.cap, lv: 1, at: t0, k: 'camp', w: 'Vigil', nm: 'Camp Vigil' });
await put(`caForces/${me}/bas/b2`, { v: 1, t: t0, reg: FR, c: second, lv: 3, at: t0 + 1, k: 'fort', w: 'Aquila', nm: 'Fort Aquila' });
await put('caPublic/' + me, { v: 1, t: t0, reg: FR, title: 'militia', bases: [{ id: 'b1', hex: place.cap, lv: 1, nm: 'Camp Vigil' }, { id: 'b2', hex: second, lv: 3, nm: 'Fort Aquila' }] });
await put('caLedger/' + FOE, { ...sealed('landship', 7), reg: FR });
await put(`caForces/${FOE}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.best, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Brask' });
await put('caPublic/' + FOE, { v: 1, t: t0, reg: FR, title: 'great', bases: [{ id: 'b1', hex: place.best, lv: 1, nm: 'Fort Brask' }] });
await O.reload(); await ready(O);
const war = () => O.evaluate(() => { const Q = window.EDICTUM_PROBE.caWarnings; return { here: Q.here(), war: Q.war(), n: Q.CWN.all.size }; });
check('the page knows it is at war', await until(async () => { const w = await war(); return w.here && w.war && !!(await O.evaluate(f => G.S.world[f] && window.EDICTUM_PROBE.caMarches.CMR.all, FOE)); }, 30000), JSON.stringify(await war()));

/* ── 3. the plan ── */
const text = (sel, p = O) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel), base = async id => doc(await frGet(`caForces/${me}/bas/${id}`)), army = async (u = me) => doc(await frGet('caForces/' + u));
const pressed = () => O.evaluate(() => Object.fromEntries([...document.querySelectorAll('#cdp-sec .cdp-base')].map(e => [e.dataset.base, e.querySelector('[aria-pressed="true"]').dataset.o])));
/* scrolled to first: a section the browser has not drawn yet has no text to read */
await goTo(O, 'cities'); await until(async () => !!(await O.$('#cdp-sec')), 25000); await O.locator('#cdp-sec').scrollIntoViewIfNeeded();
check('the Cities page has the Defence plan, under the divisions', await until(async () => /Recommended plan/.test(await text('#cdp-sec')) && !!(await O.$('#cdv-sec ~ #cdp-sec')), 25000), (await text('#cdp-sec')).slice(0, 500));
check('both bases are on Hold, though no document says so', JSON.stringify(await pressed()) === '{"b1":"h","b2":"h"}' && !('so' in await base('b1')) && !('so' in await base('b2')), JSON.stringify(await pressed()));
check('at war with a stronger nation it recommends that the smaller base falls back on the larger', await until(async () => /Recommended plan Camp Vigil falls back to Fort Aquila\. The other one holds\. You are at war with Brask \(Great Power\), stronger than you \(Militia\)\./.test(await text('.cdp-rec')), 15000), await text('.cdp-rec'));
await O.locator('#cdp-sec').scrollIntoViewIfNeeded(); await O.locator('#cdp-sec').screenshot({ path: `${OUT}/ca-plan-section.png` });
await O.click('[data-cdp="use"]');
check('one press confirms it: the order is on the base, and the page says so', await until(async () => (await base('b1')).so === 'f' && JSON.stringify(await pressed()) === '{"b1":"f","b2":"h"}' && /Your plan is the recommended one\./.test(await text('.cdp-rec')), 15000), JSON.stringify([await base('b1'), await pressed(), await text('#cdp-sec')]));
check('with where its division would go, and how long that takes', /Its division leaves for Fort Aquila, there in .+\. Your Home Guard defends, with the bases that hold\./.test(await text('.cdp-base[data-base="b1"]')), await text('.cdp-base[data-base="b1"]'));
await O.click('.cdp-base[data-base="b2"] [data-o="f"]'); check('one base alone, with one press', await until(async () => (await base('b2')).so === 'f', 10000)); await O.click('.cdp-base[data-base="b2"] [data-o="h"]'); check('and back', await until(async () => (await base('b2')).so === 'h' && JSON.stringify(await pressed()) === '{"b1":"f","b2":"h"}', 10000), JSON.stringify(await pressed()));
/* the price of an alert, from the tester's tools */
await goTo(O, 'frtools'); await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-timber')), 15000); for (const r of ['timber', 'iron']) await O.fill('#frt-' + r, '300'); await O.click('[data-act="frt-mat"]');
const stock = () => O.evaluate(() => { const s = G.stockNow ? G.stockNow(G.S.nation, Date.now()) : G.S.nation.stock; return { timber: s.timber, iron: s.iron, goods: s.goods, esc: !!G.S.nation.cbe, ach: Object.keys(G.S.nation.ach || {}) }; });
check('there is timber and iron', await until(async () => { const s = await stock(); return s.timber >= 200 && s.iron >= 200; }, 25000), JSON.stringify(await stock()));

/* ── 4. an attack is seen ── */
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 15000);
const pair = await O.evaluate(foe => { const { MAP } = G, T = G.territory(), my = T.byId[G.S.uid], en = T.byId[foe]; for (let c = 0; c < MAP.N; c++) if (T.owner[c] === my && !T.isCap[c]) for (let d = 0; d < 6; d++) { const x = MAP.nbr[c * 6 + d]; if (x >= 0 && T.owner[x] === en) return [x, c]; } return null; }, FOE);
check('a border hex, with the enemy’s land beside it', !!pair, JSON.stringify(pair));
const [from, hex] = pair, MIN = 60000, T = 40 * MIN, now0 = Date.now(), dep = Math.round(now0 - 0.8 * T), h = [from, hex];
await put('caForces/' + FOE, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { SECRET1: div('b1', 1, 'landship', 7, { mr: 'MSECRET1' }) } });
await put(`caForces/${FOE}/mar/MSECRET1`, { v: 1, t: now0, reg: FR, div: 'SECRET1', b: 'b1', h, g: 'oe', at: [dep, dep + T], dep, end: dep + T, sp: 1, m: 1, rp: false, rd: 1, rl: 1, sea: false, due: 'arr1', to: hex, fo: me, pt: 1, cs: true, cv: 1, rt: 0, st: 'go', k: 'at' });
await put('caDue/look1', { reg: FR, k: 'warn', at: dep + 0.9 * T, dep: dep - 1, t: dep, u: FOE, x: 'MSECRET1' }); await put('caDue/arr1', { reg: FR, k: 'arrive', at: dep + T, dep, t: dep, u: FOE, x: 'MSECRET1', d: { h, wn: { i: 'look1', p: 0.9 } } });
const ask = async () => { await O.evaluate(() => { const Q = window.EDICTUM_PROBE.caWarnings; Q.CWN.asked = 0; Q.cwnTick(); }); await sleep(1200); };
/* a march's time put forward, with its due events */
async function later(u, id, ms, ids) { const m = doc(await frGet(`caForces/${u}/mar/${id}`)); for (const i of ids) { const D = doc(await frGet('caDue/' + i)); if (D) await put('caDue/' + i, { at: D.at - ms, dep: D.dep - ms }, true); } await put(`caForces/${u}/mar/${id}`, { at: m.at.map(x => x - ms), dep: m.dep - ms, end: m.end - ms }, true); }
await ask(); check('not seen yet: the division is at home', !(await army()).div.D1.mr && (await war()).n === 0, JSON.stringify(await army()));
await later(FOE, 'MSECRET1', 5 * MIN, ['look1', 'arr1']); await ask();
const own1 = async () => { const a = (await army()).div; return a.D1.mr ? { id: a.D1.mr, d2: a.D2.mr || '', ...doc(await frGet(`caForces/${me}/mar/${a.D1.mr}`)) } : null; };
check('seen: the division of the base on Fall back leaves for the other base, and the other stays', await until(async () => { const m = await own1(); return !!m && m.k === 'mv' && m.to === second && m.h[0] === place.cap && m.fl && m.fl.nm === 'Camp Vigil' && m.d2 === ''; }, 25000), JSON.stringify(await own1()));
const M1 = await own1();
check('the bell has a notice of it', await until(async () => O.evaluate(() => window.EDICTUM_PROBE.caPlan.bell().some(x => x.txt === 'A division fell back from Camp Vigil to Fort Aquila. Order it home when the danger is over.')), 10000), JSON.stringify(await O.evaluate(() => window.EDICTUM_PROBE.caPlan.bell())));

/* ── 5. the alert ── */
const card = () => text('#map-panel .cwn'), clock = t => O.evaluate(t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }), t);
check('the warning’s card offers the alert, with its price and what it does', await until(async () => /Troops are coming.*Raise the alert 60 timber, 40 iron\. For 30 min, whoever defends for you within 3 hexes of it is 25% stronger\./i.test(await card()), 20000), await card());
await O.locator('#map-panel .cwn').scrollIntoViewIfNeeded(); await O.locator('#map-panel').screenshot({ path: `${OUT}/ca-plan-warning.png` });
const s0 = await stock(); await O.click('[data-cdp="alert"]');
check('raised: it is in the army record, for half an hour in the Reach', await until(async () => ((await army()).al || []).length === 1, 25000), await card()); const A1 = (await army()).al[0], s1 = await stock();
check('round the hex the troops are coming to', A1.c === hex && A1.r === 3 && A1.b === 0.25 && A1.end - A1.t === 30 * MIN, JSON.stringify(A1));
/* the same save may earn an achievement, and a new rank pays 15 iron and 15 goods (RANK_GIFT; CI, 31 December 2026: iron 340 → 315).
   The alert takes no goods, so what goods gained is that gift, and only a new achievement explains one */
const earned = s1.ach.filter(a => !s0.ach.includes(a)), gift = 15 * Math.round((s1.goods - s0.goods) / 15), brief = ({ ach, ...x }) => x;
check('paid once: sixty timber and forty iron less, and nothing set aside any more', await until(async () => !(await stock()).esc, 10000) && Math.abs(s0.timber - s1.timber - 60) < 5 && Math.abs(s0.iron - s1.iron + gift - 40) < 5 && (gift === 0 || gift > 0 && earned.length > 0), JSON.stringify([brief(s0), brief(s1), brief(await stock()), { gift, earned }]));
const till = await clock(A1.end); check('the card says until when', await until(async () => new RegExp(`On alert until ${till}: your defence here is 25% stronger\\.`).test(await card()) && !(await O.$('[data-cdp="alert"]')), 10000), await card());
check('and there is one that stays when the warning goes', new RegExp(`On alert Your hex .+, until ${till}: whoever defends for you within 3 hexes`, 'i').test(await text('#map-panel .mpr-alert.cdp')), await text('#map-panel .mpr-alert.cdp'));
const ownNear = (await O.evaluate(() => { const T = G.territory(), my = T.byId[G.S.uid], out = []; for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === my) out.push(c); return out; })).filter(c => marchDist(hex, c, place.cols) <= 3).sort((a, b) => a - b);
await O.evaluate(c => window.EDICTUM_PROBE.caWarnings.view(c, 10), hex); check('the map draws the nation’s own hexes within three of it, and no other', await until(async () => JSON.stringify(((await O.evaluate(() => window.EDICTUM_PROBE.caPlan.drawn())) || { area: [] }).area.sort((a, b) => a - b)) === JSON.stringify(ownNear), 10000) && ownNear.length > 3, JSON.stringify([await O.evaluate(() => window.EDICTUM_PROBE.caPlan.drawn()), ownNear]));
const key = () => O.evaluate(() => [...document.querySelectorAll('.ml-keys [data-ca="ca1"]:not([hidden])')].map(e => e.textContent.trim()));
check('and names them in the key', await until(async () => (await key()).includes('Yours, on alert: whoever defends it is stronger'), 15000), JSON.stringify(await key()));
await sleep(500); await O.locator('.map-wrap.map-main').screenshot({ path: `${OUT}/ca-plan-map.png` }); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(600); await O.locator('.map-wrap.map-main').screenshot({ path: `${OUT}/ca-plan-map-dark.png` }); await O.locator('#map-panel').screenshot({ path: `${OUT}/ca-plan-panel-dark.png` }); await O.emulateMedia({ colorScheme: 'light' });
/* the enemy's own documents, and the public ones */
const seenBy = JSON.stringify([await army(FOE), await frGet(`caForces/${FOE}/mar/MSECRET1`), await frGet('caPublic/' + me), await frGet('nations/' + FOE)]); check('nothing of the plan or the alert is in what the enemy can read', !/"al"|"so"|"fl"|"alp"/.test(seenBy), seenBy.slice(0, 300));

/* ── 6. on the Cities page, and at a phone's width ── */
await goTo(O, 'cities'); check('the division says that it fell back, where to and from whom', await until(async () => /Fell back from Camp Vigil to Fort Aquila as troops of Brask were coming: there in /.test(await text('#cdv-sec')), 15000), (await text('#cdv-sec')).slice(0, 900));
check('and so does the plan', /A division of it fell back to Fort Aquila\. It stays there until you order it home, under Divisions\./.test(await text('.cdp-base[data-base="b1"]')) && /Troops are coming now\./.test(await text('#cdp-sec')), await text('#cdp-sec'));
await O.emulateMedia({ colorScheme: 'dark' }); await sleep(400); await O.locator('#cdp-sec').scrollIntoViewIfNeeded(); await O.locator('#cdp-sec').screenshot({ path: `${OUT}/ca-plan-section-dark.png` }); await O.emulateMedia({ colorScheme: 'light' });
const wide = sel => O.evaluate(sel => { const w = document.documentElement.clientWidth, l = [...document.querySelectorAll(sel)].flatMap(e => [e, ...e.querySelectorAll('*')]).filter(e => e.getBoundingClientRect().width > 1); return { n: l.length, over: l.filter(e => e.getBoundingClientRect().right > w + 1).map(e => e.className || e.tagName) }; }, sel);
await O.setViewportSize({ width: 375, height: 812 }); await sleep(700); await O.locator('#cdp-sec').scrollIntoViewIfNeeded(); const w1 = await wide('#cdp-sec'); check('at phone width the plan is no wider than the screen', w1.n > 12 && w1.over.length === 0, JSON.stringify(w1)); await O.locator('#cdp-sec').screenshot({ path: `${OUT}/ca-plan-phone.png` });
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 10000); await sleep(700); if ((await O.getAttribute('#map-panel .mp-grab', 'aria-expanded')) === 'false') await O.click('#map-panel .mp-grab'); await sleep(700); const w2 = await wide('.cwn, .mpr-alert.cdp'); check('nor are the cards on the map', w2.n > 8 && w2.over.length === 0, JSON.stringify(w2)); await O.screenshot({ path: `${OUT}/ca-plan-phone-map.png` });
await O.setViewportSize({ width: 1280, height: 900 }); await sleep(400);

/* ── 7. the battle ── */
const battles = async () => (((await fetch(root + 'caBattles?pageSize=50', { headers: OWNER }).then(r => r.json())).documents) || []).map(doc);
const left = doc(await frGet(`caForces/${FOE}/mar/MSECRET1`)).end - Date.now(); if (left > -500) await later(FOE, 'MSECRET1', left + 700, ['arr1']); await ask();
check('it arrives: whoever defends has the alert, and it is not the division that left', await until(async () => { if (!(await battles()).length) await ask(); const [b] = await battles(); return !!b && b.al === 0.25 && b.dd !== 'D1'; }, 30000), JSON.stringify(await battles()).slice(0, 600));
const reps = async u => (((await fetch(`${root}caForces/${u}/rep?pageSize=20`, { headers: OWNER }).then(r => r.json())).documents) || []).map(doc);
check('the player’s report says so, the enemy’s does not', await until(async () => (await reps(me)).length === 1 && (await reps(FOE)).length === 1, 10000) && (await reps(me))[0].me.al === true && !/"al"/.test(JSON.stringify(await reps(FOE))), JSON.stringify([await reps(me), await reps(FOE)]).slice(0, 700));
const [B1] = await battles(); check('the division that left lost nothing', !(B1.lost && JSON.stringify(B1.lost).includes('D1')) && (await army()).div.D1.s[0].u['1'] === 30, JSON.stringify((await army()).div.D1));

/* ── 8. there, and ordered home ── */
const l1 = doc(await frGet(`caForces/${me}/mar/${M1.id}`)).end - Date.now(); if (l1 > -500) await later(me, M1.id, l1 + 700, [M1.due]); await ask();
check('it is at the other base', await until(async () => { const m = await own1(); if (m && m.st === 'go') await ask(); return !!m && m.st === 'in'; }, 30000), JSON.stringify(await own1()));
await O.evaluate(() => { for (const b of document.querySelectorAll('dialog[open]')) b.close(); }); await goTo(O, 'cities');
check('where it waits for an order', await until(async () => /Fell back from Camp Vigil to Fort Aquila as troops of Brask were coming: it stands there, defends that hex, and waits for your order\./.test(await text('#cdv-sec')), 15000), (await text('#cdv-sec')).slice(0, 900));
await O.click('[data-cdv="home"][data-id="D1"]'); await O.click('[data-cdv="home-go"][data-id="D1"]'); check('ordered home, it goes, and the notice in the bell with it', await until(async () => (await own1()).st === 'back' && (await O.evaluate(() => window.EDICTUM_PROBE.caPlan.bell().length)) === 0, 20000), JSON.stringify(await own1()));

await finish();
