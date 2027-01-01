// A base besieged, taken, lost and rebuilt (#832; docs/ca-sieges.md), in a real game page on the emulators, in the Forbidden
// Reach at 4×:
//   - an admin sets the battle's and the siege's numbers in the portal (CI's stand-in set, tools/ca-balance.mjs);
//   - their own test nation, with a base and two divisions (written to the Reach's database: founding a base is
//     test/ca-base-e2e.mjs's), presses "Besiege and take a base" on the Scenarios page: a computer nation gets a base, and
//     the 1st Division besieges it. Its card, the map and the bell say so, with the time to the final storm;
//   - the storm: its time up, the page asks the server, and the base falls. The division holds the hex, which stays the
//     computer nation's land;
//   - the other side: an enemy nation's division besieges the test nation's own base. The base's card, the notice on the
//     first page and the map say who and until when; it falls, the division inside has no base, and the ruin is offered for
//     rebuilding at half price;
//   - rebuilt: refused while the enemy stands there, then the base stands again under its name, and the division moves in;
//   - the phone's width, with nothing wider than the screen.
// That none of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-siege.test.mjs's.
//   npm run test:ca-siege
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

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
/* a section off screen is not drawn (content-visibility): the card is brought on screen, and drawn, before its picture */
const shot = async (sel, name) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(600); await l.screenshot({ path: `${OUT}/ca-siege-${name}.png` }); };
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'siege.fort': [0.1, 0.1, 0.1, 0.1, 0.1], 'siege.rest': 8 }, note: 'Battles and sieges for the e2e suite' });
check('the portal takes the battle’s numbers', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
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
const P = (f, ...a) => O.evaluate(([f, a]) => window.EDICTUM_PROBE.caSieges[f](...a), [f, a]), B = f => O.evaluate(f => window.EDICTUM_PROBE.caBases[f](), f);
/* a capital from which one can walk to the land of a computer nation, 40 hexes away at most */
const npcNear = at => O.evaluate(at => {
  const { MAP } = G, T = G.territory(), n = G.S.nation, from = at === null ? n.loc.r * MAP.COLS + n.loc.c : at; let ring = [from]; const seen = new Set(ring);
  for (let k = 0; k < 40 && ring.length; k++) { const next = []; for (const c of ring) for (let d = 0; d < 6; d++) { const x = MAP.nbr[c * 6 + d]; if (x < 0 || seen.has(x) || MAP.T[x] < 2) continue; seen.add(x); const o = T.owner[x]; if (o >= 0 && /^npc-/.test(T.list[o].id) && !T.isCap[x]) return T.list[o].id; next.push(x); } ring = next; }
  return ''; }, at);
await settle(O, async c => !!(await npcNear(c))); await establish(O);
await until(async () => (await who(O)).adm, 30000);
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);

/* ── 2. a base and two divisions, on a hex of its own land ── */
await until(async () => { const s = await B('sites').catch(() => []); return s.length > 0; }, 30000);
const home = (await B('sites'))[0], t0 = Date.now(), foeNpc = await npcNear(null);
check('there is a hex for a base, and a computer nation within a walk', Number.isInteger(home) && /^npc-forbidden-/.test(foeNpc), JSON.stringify([home, foeNpc]));
const slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 }), army = async (u = me) => doc(await frGet('caForces/' + u)), mar = async (id, u = me) => doc(await frGet(`caForces/${u}/mar/${id}`));
await put('caLedger/' + me, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 44 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(40)] }, D2: { b: 'b1', n: 2, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(4)] } } });
/* Muster Day's own (mu), which no size of the nation limits, in no week of free moves any more */
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: home, lv: 2, at: t0, n: 0, k: 'fort', w: 'Vigil', nm: 'Fort Vigil', mu: true });
await putSummary(me, { v: 1, t: t0, reg: FR, bases: [{ id: 'b1', hex: home, lv: 2, nm: 'Fort Vigil' }] });
await until(() => O.evaluate(() => window.EDICTUM_PROBE.caBases.cabMine().length === 1), 20000);

/* ── 3. the scenario button: a siege of one's own ── */
await goTo(O, 'frscen');
await until(async () => (await view(O)) === 'frscen' && !!(await O.$('#frs-npc-basesiege')), 20000);
await O.selectOption('#frs-npc-basesiege', foeNpc);
await O.click('[data-act="frs-run"][data-k="basesiege"]');
check('Besiege and take a base: the page says which base, and that a war came with it', await until(async () => /Your division besieges Camp Ember of .+, which declared war first\. The final storm comes in two minutes\./.test(await text(O, '[data-frs-msg="basesiege"]')), 30000), await text(O, '[data-frs-msg="basesiege"]'));
await until(async () => (await P('mine')).length === 1, 20000);
const [S1] = await P('mine'), id1 = (await army()).div.D1.mr, M1 = await mar(id1);
check('the server has the 1st Division on the base’s hex, besieging it', M1.st === 'in' && M1.hd === true && M1.ls === 'base' && M1.to === S1.c && M1.sg.nm === 'Camp Ember' && M1.sg.end - M1.sg.t === 120000, JSON.stringify(M1).slice(0, 400));
const hold = async c => doc(await frGet(`caHex/${FR}_${c}`)), H1 = await hold(S1.c);
check('the hold names the base and its nation', H1.u === me && H1.sg.o === foeNpc && !!H1.sg.due, JSON.stringify(H1));
await goTo(O, 'cities');
const div = id => text(O, `.cdv-div[data-id="${id}"]`);
check('its card: it besieges Camp Ember, and when the final storm comes', await until(async () => /In the field Besieges Camp Ember, .*: the final storm comes (in |any moment)/.test(await div('D1')), 20000), await div('D1'));
await shot('.cdv-div[data-id="D1"]', 'besieger');
const lookAt = async c => { await goTo(O, 'map'); await until(async () => (await view(O)) === 'map' && !!(await O.$('canvas.map-cv[data-map="main"]')), 15000); await O.evaluate(c => window.EDICTUM_PROBE.caBases.click(c), c); await sleep(700); };
await lookAt(S1.c);
check('the map: a ring at the siege, and the base’s card says it is besieged', await until(async () => (await P('drawn')).sieges >= 1 && /You besiege it\. Your final storm comes/.test(await text(O, '#map-panel')), 20000), JSON.stringify(await P('drawn')) + (await text(O, '#map-panel')).slice(0, 500));
await O.screenshot({ path: OUT + '/ca-siege-map.png' });

/* ── 4. the final storm. Its time is put forward: the records of the siege and its due event ── */
const soon = async (H, u, m, o, b) => { const end = Date.now() + 1500; await put('caDue/' + H.sg.due, { at: end }, true); await put(`caHex/${FR}_${H.c}`, { sg: { ...H.sg, end } }, true); const x = doc(await frGet(`caForces/${o}/bas/${b}`)); await put(`caForces/${o}/bas/${b}`, { sg: { ...x.sg, end } }, true); const y = await mar(m, u); await put(`caForces/${u}/mar/${m}`, { sg: { ...y.sg, end } }, true); };
await soon(H1, me, id1, foeNpc, H1.sg.b);
check('the page asks the server when it is due, and the base falls', await until(async () => { const m = await mar(id1); return !!m.se && m.se.how === 'fell'; }, 60000), JSON.stringify(await mar(id1)).slice(0, 400));
check('it is gone from the computer nation and from the map', !(await frGet(`caForces/${foeNpc}/bas/${H1.sg.b}`)) && await until(() => O.evaluate(c => !window.EDICTUM_PROBE.caBases.cabAt(c), S1.c), 20000));
await goTo(O, 'cities');
check('the division holds the hex, which stays its owner’s land', await until(async () => /Holds a hex .*, which stays its owner’s land\./.test(await div('D1')), 20000), await div('D1'));
check('and the siege is over on the map', await until(async () => (await P('mine')).length === 0, 10000));

/* ── 5. the other side: an enemy division besieges the nation's own base ── */
/* a capital of its own, on free land 14 hexes away or more: made as a copy of the test nation, it had that nation's place too, and
   of two capitals on one hex the first by id gets all the land. A player's id is drawn at random, so in about a third of the runs
   the test nation had no land left to rebuild on (26 Dec 2026) */
const away = await O.evaluate(home => {
  const { MAP } = G, n = G.S.nation, T = G.territory(), cap = n.loc.r * MAP.COLS + n.loc.c, nbrs = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0), free = c => MAP.T[c] >= 2 && T.owner[c] < 0;
  let ring = [cap]; const seen = new Set(ring), near = new Set([home]);
  for (let k = 1, L = [home]; k <= 10; k++) { const N = []; for (const c of L) for (const x of nbrs(c)) if (!near.has(x)) { near.add(x); N.push(x); } L = N; }
  for (let k = 1; k < 120 && ring.length; k++) {
    const next = []; for (const c of ring) for (const x of nbrs(c)) if (!seen.has(x)) { seen.add(x); next.push(x); } ring = next;
    if (k >= 14) for (const c of ring) if (!near.has(c) && free(c) && nbrs(c).length === 6 && nbrs(c).every(x => free(x) && nbrs(x).every(y => T.owner[y] < 0))) return { c, r: Math.floor(c / MAP.COLS), q: c % MAP.COLS, far: k };
  }
  return null;
}, home);
check('there is free land for an enemy nation, away from the test nation', !!away, JSON.stringify(away));
const mine = await frGet('nations/' + me), rec = JSON.parse(fieldsText(mine.fields)), t1 = Date.now(), foe = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t1 - 5 * 86400000, loc: { ...rec.loc, r: away.r, c: away.q }, cities: (rec.cities || []).slice(0, 1).map(c => ({ ...c, c: away.c, nm: 'Braskholm' })), claims: [], conq: [], log: [], wars: { [me]: { t: t1 - 3600000, g: 'c' } } };
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs', 'peace', 'surr']) delete foe[k];
const { z: _z, ...fields } = mine.fields;
await fetch(root + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(foe) }, army: { doubleValue: 0.1 } } }) });
await put('caLedger/' + FOE, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 400 }], { now: t1, o: 'e2e' }).head, reg: FR });
await put(`caForces/${FOE}/bas/e1`, { v: 1, t: t1, reg: FR, c: S1.c, lv: 1, at: t1, k: 'fort', w: 'Onyx', nm: 'Fort Onyx' });
/* the siege as the server writes one: the hold, the base's and the march's own word, and the due event. The odds are 95% at
   most, so a last stand that holds is besieged again */
const lay = async n => { const at = Date.now(), end = at + 40 * 60000, m = 'f' + n, due = 'storm' + n, sg = { by: FOE, m, t: at, end, due };
  await put('caDue/' + due, { reg: FR, k: 'siege', at: end, dep: at, t: at, u: FOE, x: 'b1', d: { c: home, o: me } });
  await put('caForces/' + FOE, { v: 1, t: at, reg: FR, rv: n, rs: {}, div: { E1: { b: 'e1', n: 1, at: t1, mr: m, rd: { gr: 1, p: 3, t: t1 }, s: [slot(400)] } } });
  await put(`caForces/${FOE}/mar/${m}`, { v: 1, t: at, reg: FR, div: 'E1', b: 'e1', h: M1.h.slice().reverse(), g: 'o'.repeat(M1.h.length - 1) + 'e', at: M1.h.map((_, i) => at - (M1.h.length - 1 - i) * 10000), dep: at - 60000, end: at, sp: 1, k: 'at', to: home, fo: me, pt: 0, cs: true, st: 'in', w: true, hd: true, ls: 'base', sg: { nm: 'Fort Vigil', lv: 2, t: at, end }, cv: 1 });
  await put(`caHex/${FR}_${home}`, { reg: FR, c: home, u: FOE, d: me, m, t: at, ps: false, sg: { o: me, b: 'b1', nm: 'Fort Vigil', lv: 2, t: at, end, due } });
  await put(`caForces/${me}/bas/b1`, { sg, sl: null }, true); return { m, due }; };
check('the base stands on the test nation’s own land, with the enemy on the map', await until(() => O.evaluate(([foe, me, home]) => { const T = G.territory(), i = T.byId[foe], o = T.owner[home]; return i !== undefined && o >= 0 && T.list[o].id === me; }, [FOE, me, home]), 25000), me);
let L = await lay(1);
const card = '.cab-card[data-id="b1"]';
check('the base’s card: who besieges it, and until when', await until(async () => /Under siege by Brask\. The final storm comes in (39|40) min/.test(await text(O, card)), 25000), await text(O, card));
await shot(card, 'besieged');
await goTo(O, 'nation');
check('the first page has a notice, with the way to the map', await until(async () => /Siege\s*Brask besieges Fort Vigil\. The final storm comes in \d+ min/.test(await text(O, '.cbg-n')), 20000), await text(O, 'main'));
await shot('.cbg-n', 'notice');
await O.click('.cbg-n');
check('which opens the map at the base, ringed', await until(async () => (await view(O)) === 'map' && (await P('drawn')).sieges === 1 && /Under siege by Brask/.test(await text(O, '#map-panel')), 20000), (await text(O, '#map-panel')).slice(0, 400));
await O.screenshot({ path: OUT + '/ca-siege-map-own.png' });

/* ── 6. it falls ── */
let after0 = null;
for (let n = 1; n < 6; n++) {
  if (n > 1) L = await lay(n);
  await until(async () => (await P('on')).length === 1, 20000);
  await soon(await hold(home), FOE, L.m, me, 'b1');
  /* the base first, then the army with its ruin: the other way round, a fall between the two reads looked like a last stand that
     held, and a second siege was laid on a hex the first division still held (26 Dec 2026) */
  await until(async () => { const b = doc(await frGet(`caForces/${me}/bas/b1`)); after0 = await army(); return !!(after0.ru && after0.ru.b1) || !b || !b.sg; }, 60000);
  if (after0.ru && after0.ru.b1) break;
  console.log('the last stand held; besieged again', n);
}
check('the base falls to the enemy, and leaves a ruin in its nation’s record', !!(after0.ru && after0.ru.b1 && after0.ru.b1.nm === 'Fort Vigil' && after0.ru.b1.by === FOE), JSON.stringify(after0.ru));
check('its division was inside: it has no base, and no readiness; the one away has none either', after0.div.D2.b === '' && after0.div.D2.rd.p === 0 && after0.div.D1.b === '' && after0.div.D1.mr === id1, JSON.stringify(after0.div).slice(0, 600));
await goTo(O, 'cities');
const low = s => s.replace(/Timber|Iron|Goods/g, x => x.toLowerCase()), sec = () => text(O, '#cab-sec').then(low);
check('the Cities page: the base in ruins, who took it, and half the price to rebuild it', await until(async () => /Bases in ruins\s*Fort Vigil In ruins[\s\S]*once a Camp, it fell to Brask on [\s\S]*Rebuilding it costs 113 timber, 73 iron, 13 goods, 50% of a new base’s price/.test(await sec()), 25000), (await sec()).slice(0, 1500));
check('the divisions with no base wait at the capital', await until(async () => /At the capital 2 divisions with no base/.test(await text(O, '.cdv-cap')), 15000) && !(await O.$('.cdv-cap [data-cdv="dis"], .cdv-cap [data-cdv="mv"], .cdv-cap [data-cdv="rd-up"]:not([disabled])')) && /cannot march on while it has no base/.test(await text(O, '.cdv-cap')) && !(await O.$('.cdv-cap .cdv-ask')) && !!(await O.$('.cdv-cap [data-cdv="home"][data-id="D1"]')), await text(O, '#cdv-sec'));
await shot('.cbg-ruin', 'ruin'); await shot('.cdv-cap', 'capital');

/* ── 7. a phone's width ── */
await O.setViewportSize({ width: 375, height: 812 }); await sleep(500); await O.locator('.cbg-ruin').scrollIntoViewIfNeeded(); await sleep(500);
const wide = await O.evaluate(() => { const W = document.documentElement.clientWidth, seen = [...document.querySelectorAll('#cab-sec, #cab-sec *, .cdv-cap, .cdv-cap *')].filter(e => e.getBoundingClientRect().width > 0); return { seen: seen.length, over: seen.filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName).slice(0, 5) }; });
check('at phone width nothing of it is wider than the screen', wide.seen > 30 && wide.over.length === 0, JSON.stringify(wide));
await O.screenshot({ path: OUT + '/ca-siege-phone.png' }); await O.setViewportSize({ width: 1280, height: 900 });

/* ── 8. rebuilt ── */
await goTo(O, 'frtools');
await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-timber')), 15000);
for (const r of ['timber', 'iron', 'goods']) await O.fill('#frt-' + r, '500');
await O.click('[data-act="frt-mat"]');
await until(async () => { const s = await B('stock'); return s.timber >= 200 && s.iron >= 150 && s.goods >= 40; }, 25000);
await goTo(O, 'cities');
const press1 = async () => { await until(async () => !!(await O.$('[data-act="cbg-build"]:not([disabled])')), 20000); await O.click('[data-act="cbg-build"]'); };
await press1();
check('refused while the enemy’s division stands there, and nothing is paid', await until(async () => /Another nation’s division holds that hex\. Win it back first\./.test(await text(O, '.cbg-ruin')), 25000) && (await B('stock')).timber >= 200, (await text(O, '#cab-sec')).slice(0, 900));
/* the enemy goes home */
await put(`caForces/${FOE}/mar/${L.m}`, { st: 'home', hd: false }, true);
const before = await B('stock');
await press1();
check('then the base stands again under its old name, an Outpost', await until(async () => (await P('ruins')).length === 0 && /Fort Vigil Outpost/.test(await sec()), 25000), (await sec()).slice(0, 900));
const after = await B('stock'), BAS = await O.evaluate(() => window.EDICTUM_PROBE.caBases.cabMine());
check('for half the price of a base', Math.abs(before.timber - after.timber - 113) < 8 && BAS.length === 1 && BAS[0].c === home && BAS[0].lv === 1, JSON.stringify([before, after, BAS]).slice(0, 600));
const Z = await army();
check('one division has moved in, up to its room, and the ruin is gone from the record', Z.div.D1.b === BAS[0].id && Z.div.D2.b === '' && !(Z.ru && Z.ru.b1), JSON.stringify(Z.div).slice(0, 500));
check('and the page has them so', await until(async () => /At the capital 1 division with no base/.test(await text(O, '.cdv-cap')), 15000), await text(O, '#cdv-sec'));

await finish();
