// Warnings and the Home Guard layer (#856; docs/ca-warnings.md), in a real game page on the emulators, in the Forbidden Reach
// at 4×:
//   - an enemy nation next door (written to the Reach's database, as in test/ca-hold-e2e.mjs) has a division on its way to a
//     border hex of the player's test nation. Half way there, the page shows nothing of it, and no document anywhere names it
//     but the enemy's own and the ones no client reads;
//   - with a tenth of the way left the server, asked by the page itself, writes a warning of level 1: the card on top of the
//     map's panel, the ring round the hex, its hover and the map key; and it holds the hex, the time and the nation alone;
//   - a second tester, on the same map, sees nothing of it, and the warning is closed to them;
//   - it arrives: the battle is fought with no surprise, and the card and the ring go;
//   - an attack whose last step is no longer from the enemy's own land leaves nothing right up to its arrival, and has the
//     surprise;
//   - the Home Guard layer, off until it is ticked, hatches exactly the hexes out of range of the one division's base, and
//     the panel says so in words; in the dark theme, and at a phone's width with nothing wider than the screen.
// That none of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-warnings.test.mjs's.
//   npm run test:ca-warnings
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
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
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2, 'march.range.infantry': [1, 24, 48] }, note: 'Warnings for the e2e suite' });
check('the portal takes the battle’s numbers, and a range of one hex for infantry', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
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

/* ── 2. an enemy nation next door, a base, and three divisions of landships ── */
const place = await enemySpot(null).catch(e => ({ best: -1, err: String(e) }));
check('there is room for an enemy nation five hexes from the capital, with a way to its land', place.best >= 0, JSON.stringify(place));
const mine = await frGet('nations/' + me), rec = JSON.parse(fieldsText(mine.fields)), t0 = Date.now(), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const foe = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - 5 * 86400000, loc: at(place.best), claims: [], conq: [], log: [], cities: (rec.cities || []).slice(0, 1).map(c => ({ ...c, c: place.best, nm: 'Braskholm' })), wars: { [me]: { t: t0 - 2000, g: 'c' } } };   /* after this nation was founded: an older war is not its own */
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete foe[k];
const { z: _z, ...fields } = mine.fields;
const wrote = await fetch(root + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(foe) }, army: { doubleValue: 0.1 } } }) });
check('the enemy nation is in the Reach, at war with the test nation', wrote.status === 200, String(wrote.status));
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), sealed = (m, c) => ledgerNext(ledgerEmpty(), [{ k: 'build', m, mk: 1, c }], { now: t0, o: 'e2e' }).head;
await put('caLedger/' + me, { ...sealed('boltRifle', 30), reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot('boltRifle', 30)] } } });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.cap, lv: 5, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent' });
await put('caLedger/' + FOE, { ...sealed('landship', 47), reg: FR });
await put(`caForces/${FOE}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.best, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Brask' });
await putSummary(FOE, { v: 1, t: t0, reg: FR, title: 'militia', bases: [{ id: 'b1', hex: place.best, lv: 1, nm: 'Fort Brask' }] });
await O.reload(); await ready(O);
const X = 'window.EDICTUM_PROBE.caWarnings', W = (p = O) => p.evaluate(() => { const Q = window.EDICTUM_PROBE.caWarnings; return { here: Q.here(), war: Q.war(), key: !!Q.CWN.key, n: Q.CWN.all.size, all: Object.fromEntries(Q.CWN.all), drawn: Q.drawn() }; });
check('the page follows its warnings, and knows it is at war', await until(async () => { const w = await W(); return w.here && w.key && w.war && !!(await O.evaluate(f => G.S.world[f] && window.EDICTUM_PROBE.caMarches.CMR.all, FOE)); }, 30000), JSON.stringify(await W()));
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 15000);

/* ── 3. an attack half way there: nothing anywhere but where the enemy and the server look ── */
/* a border hex of the nation's with land of the enemy's beside it, not the capital; and another of its hexes, for the second attack */
const pair = await O.evaluate(foe => { const { MAP } = G, T = G.territory(), my = T.byId[G.S.uid], en = T.byId[foe]; for (let c = 0; c < MAP.N; c++) if (T.owner[c] === my && !T.isCap[c]) for (let d = 0; d < 6; d++) { const x = MAP.nbr[c * 6 + d]; if (x >= 0 && T.owner[x] === en) { let o = -1; for (let k = 0; k < MAP.N; k++) if (T.owner[k] === my && !T.isCap[k] && k !== c) o = k; return [x, c, o]; } } return null; }, FOE);
check('a border hex, with the enemy’s land beside it', !!pair && pair[2] >= 0, JSON.stringify(pair));
const [from, hex, other] = pair, MIN = 60000, T = 40 * MIN;
/* its division on the way for a share of 40 minutes, as the server keeps a march, its look and its arrival (functions/ca-march.js marchStart) */
async function onWay(id, share, g, div, to) {
  const now = Date.now(), t = Math.round(now - share * T), h = [from, to], at = [t, t + T];
  await put(`caForces/${FOE}/mar/${id}`, { v: 1, t: now, reg: FR, div, b: 'b1', h, g, at, dep: t, end: at[1], sp: 1, m: 1, rp: false, rd: 1, rl: 1, sea: false, due: 'arr' + id, to, fo: me, pt: 1, cs: true, cv: 1, rt: 0, st: 'go', k: 'at' });
  await put('caDue/look' + id, { reg: FR, k: 'warn', at: t + 0.9 * T, dep: t - 1, t, u: FOE, x: id }); await put('caDue/arr' + id, { reg: FR, k: 'arrive', at: at[1], dep: t, t, u: FOE, x: id, d: { h, wn: { i: 'look' + id, p: 0.9 } } });
}
/* its time put forward by ms */
async function later(id, ms) {
  const m = doc(await frGet(`caForces/${FOE}/mar/${id}`)), L = doc(await frGet('caDue/look' + id)), A = doc(await frGet('caDue/arr' + id));
  if (L) await put('caDue/look' + id, { at: L.at - ms, dep: L.dep - ms }, true); await put('caDue/arr' + id, { at: A.at - ms, dep: A.dep - ms }, true);
  await put(`caForces/${FOE}/mar/${id}`, { at: m.at.map(x => x - ms), dep: m.dep - ms, end: m.end - ms }, true); return m.end - ms;
}
await put('caForces/' + FOE, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { SECRET1: { b: 'b1', n: 1, at: t0, mr: 'MSECRET1', rd: { gr: 1, p: 2, t: t0 }, s: [slot('landship', 7)] }, SECRET2: { b: 'b1', n: 2, at: t0, mr: 'MSECRET2', rd: { gr: 1, p: 2, t: t0 }, s: [slot('landship', 40)] } } });
await onWay('MSECRET1', 0.5, 'oe', 'SECRET1', hex); await onWay('MSECRET2', 0.1, 'ee', 'SECRET2', other);
/* every document of the Reach's database that names one of its marches or divisions */
const names = async word => { const out = []; const walk = async parent => { const c = await fetch(root.slice(0, -1) + parent + ':listCollectionIds', { method: 'POST', headers: OWNER, body: '{}' }).then(r => r.json());
  await Promise.all((c.collectionIds || []).map(async id => { let next = ''; do { const l = await fetch(`${root.slice(0, -1)}${parent}/${id}?pageSize=300&showMissing=true${next && '&pageToken=' + next}`, { headers: OWNER }).then(r => r.json()); next = l.nextPageToken || '';
    await Promise.all((l.documents || []).map(async d => { const p = d.name.split('/documents')[1]; if ((p + JSON.stringify(d.fields || {})).includes(word)) out.push(p.slice(1)); await walk(p); })); } while (next); })); }; await walk(''); return out.sort(); };
/* the page asks the server to look (the page's own once a minute, at once) */
const ask = async (p = O) => { await p.evaluate(() => { const Q = window.EDICTUM_PROBE.caWarnings; Q.CWN.asked = 0; Q.cwnTick(); }); await sleep(1200); };
const card = (p = O) => p.evaluate(() => { const e = document.querySelector('#map-panel .cwn'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
await ask(); await ask();
check('half way there the server, asked, says nothing', (await W()).n === 0 && (await card()) === '' && !(await frGet(`caForces/${me}/wrn/MSECRET1`)), JSON.stringify(await W()));
const quiet = await names('MSECRET1'); check('and no document names it but the enemy’s own and those no client reads', quiet.length >= 4 && quiet.every(p => /^caDue\//.test(p) || p.startsWith('caForces/' + FOE)), JSON.stringify(quiet));

/* ── 4. a tenth of the way left ── */
/* a device of the player's that asked for notifications (the emulators keep each message in pushOutbox) */
await put('pushSubs/' + me, { s: [{ e: 'https://push.test/one', k: { p256dh: 'x', auth: 'y' }, at: 1 }] });
const pushed = async () => (((await fetch(root + 'pushOutbox?pageSize=50', { headers: OWNER }).then(r => r.json())).documents) || []).map(doc);
const zone = await O.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
check('at war, the page has told the server its time zone', await until(async () => { const d = await frGet(`caForces/${me}/tel/me`); return !!d && doc(d).z === zone; }, 15000), JSON.stringify([zone, await frGet(`caForces/${me}/tel/me`)]));
const end = await later('MSECRET1', 17 * MIN); await ask();
check('the border patrols see it: a warning, on the open map', await until(async () => (await W()).n === 1 && /Troops are coming/i.test(await card()), 20000), JSON.stringify(await W()));
const kept = doc(await frGet(`caForces/${me}/wrn/MSECRET1`)), clock = await O.evaluate(t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }), end);
check('which holds the hex, the time, the nation and its level, and nothing else', !!kept && JSON.stringify(Object.keys(kept).sort()) === '["c","end","f","l","reg","sn","t","v"]' && kept.c === hex && kept.end === end && kept.f === FOE && kept.l === 1, JSON.stringify(kept));
check('the card says whose troops, where and when, and what is not known', new RegExp(`Brask is coming to your hex .+: there at ${clock}, in [23] min\\..*Show.*They cannot tell what is coming, or how much of it\\.`).test(await card()), await card());
await O.click('#map-panel [data-act="cwn-show"]');
/* sideways alone: a nation at the map's upper or lower edge is never in the middle of it */
check('Show brings the map to the hex, with the ring round it', await until(async () => { const v = await O.evaluate(c => { const v = G.S.mapViews.main; return Math.abs(G.MAP.cx[c] - v.cx); }, hex); return v < 60 && ((await W()).drawn || { rings: [] }).rings.includes(hex); }, 8000), JSON.stringify(await W()));
const lead = await O.evaluate(() => [...document.querySelectorAll('.ml-keys [data-ca="ca1"]')].map(e => e.textContent.trim()));
check('and the map key names the ring', lead.includes('Troops are coming to this hex'), JSON.stringify(lead));
check('and the red arrow', lead.some(t => /^An attack on its way, with the time it is there/.test(t)), JSON.stringify(lead));
const arrow = async () => ((await W()).drawn || { arrows: [], times: [] });
/* zoomed out it says the time alone, and from near by all of it */
await O.evaluate(c => window.EDICTUM_PROBE.caWarnings.view(c, 12), hex);
check('a red arrow ends at the hex, from the side of the enemy’s land, with the time it is there', await until(async () => { const d = await arrow(); return d.arrows.length === 1 && d.arrows[0].c === hex && d.times.length === 1 && new RegExp(`^Attack ${clock} · [1-3] min$`).test(d.times[0].t); }, 8000), JSON.stringify(await arrow()));
const aim = await O.evaluate(([h, f, s, e]) => { const { MAP } = G, a = Math.atan2(MAP.cy[f] - MAP.cy[h], MAP.cx[f] - MAP.cx[h]), b = Math.atan2(s[1] - e[1], s[0] - e[0]); return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); }, [hex, from, (await arrow()).arrows[0].s, (await arrow()).arrows[0].e]);
/* the nearest of its hexes is one beside the target, which may be another than the one it came from */
check('it points as the enemy’s nearest land lies', aim < 2.2, String(aim));
const bell = await O.evaluate(() => { const l = window.EDICTUM_PROBE.caWarnings.bell(); return { l, n: document.querySelector('.bell-n').textContent, hidden: document.querySelector('.bell-n').hidden }; });
check('the bell has a pinned notice of it, and counts it', bell.l.length === 1 && bell.l[0].dl === 'hex:' + hex && new RegExp(`^Troops of Brask are coming to your hex .+: there at ${clock}\\.$`).test(bell.l[0].txt) && +bell.n > 0 && !bell.hidden, JSON.stringify(bell));
check('one push message says who, when and near which city, and no hex, march or troops', await until(async () => (await pushed()).length === 1, 10000), JSON.stringify(await pushed()));
const P1 = (await pushed())[0] || { payload: {} };
check('as it should', P1.to === me && P1.payload.title === 'Troops of Brask are coming' && P1.payload.url === '/#map' && P1.payload.body.includes(' at ' + clock) && !/MSECRET|SECRET1|landship/.test(JSON.stringify(P1)) && P1.ttl <= 180, JSON.stringify(P1));
const shot = async (p, n) => { await sleep(700); await p.locator('.map-wrap.map-main').screenshot({ path: `${OUT}/ca-warnings-${n}.png` }); }, pic = async (p, n) => { await p.locator('#map-panel .cwn').scrollIntoViewIfNeeded(); await sleep(300); await p.locator('#map-panel').screenshot({ path: `${OUT}/ca-warnings-${n}.png` }); };
await shot(O, 'ring'); await pic(O, 'card');

/* ── 5. the Home Guard layer ── */
const own = await O.evaluate(() => { const T = G.territory(), my = T.byId[G.S.uid], out = []; for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === my) out.push(c); return out; });
const alone = own.filter(c => marchDist(place.cap, c, place.cols) > 1).sort((a, b) => a - b), cover = () => O.evaluate(() => { const v = window.EDICTUM_PROBE.caWarnings.cover(); return v && { open: [...v.open].sort((a, b) => a - b), own: v.own }; });
check('the layer is off until it is ticked', (await cover()) === null && ((await W()).drawn || {}).hatch === 0, JSON.stringify(await W()));
const box = O.locator('input[data-mp-opt="guard"]').first(); if (!(await box.isVisible())) await O.evaluate(() => { for (const d of document.querySelectorAll('.map-wrap details, details')) if (d.querySelector('[data-mp-opt="guard"]')) d.open = true; });
await box.check();
check('ticked, it hatches the hexes more than one hex from the division’s base, and no other', await until(async () => JSON.stringify((await cover() || {}).open) === JSON.stringify(alone), 20000) && alone.length > 0 && alone.length < own.length, JSON.stringify([await cover(), alone, own.length]));
await O.evaluate(c => window.EDICTUM_PROBE.caWarnings.view(c, 12), place.cap); await sleep(500);
check('all of them drawn', ((await W()).drawn || {}).hatch === alone.length, JSON.stringify([(await W()).drawn, alone.length]));
const say = () => O.evaluate(() => { const e = document.querySelector('#map-panel .cwn-guard'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
await O.evaluate(() => { Object.assign(G.S, { mapSel: null, mapCell: null, mapTarget: null, mapInspect: null, mapClaim: null }); G.updateMapPanel(); });
check('the panel says how many', new RegExp(`Your divisions can defend ${own.length - alone.length} of your ${own.length} hexes\\.`).test(await say()), 'it says: ' + await say());
const pick = c => O.evaluate(c => { Object.assign(G.S, { mapSel: null, mapTarget: null, mapInspect: null, mapCell: c }); G.updateMapPanel(); }, c);
await pick(alone[0]); const a0 = await say(); await pick(own.find(c => !alone.includes(c))); const a1 = await say();
check('and of one hex, who can defend it', /^Who can defend it Only your Home Guard defends this hex: no division/i.test(a0) && /A division of yours can defend this hex\./.test(a1), JSON.stringify([a0, a1]));
/* the layers' own box folded again, off the map */
await O.evaluate(() => { const d = document.getElementById('ml-sheet'); if (d && d.open) d.querySelector('summary').click(); });
await shot(O, 'layer'); await O.emulateMedia({ colorScheme: 'dark' }); await shot(O, 'dark'); await pic(O, 'card-dark'); await O.emulateMedia({ colorScheme: 'light' });
await O.setViewportSize({ width: 375, height: 812 }); await sleep(700); await O.evaluate(c => window.EDICTUM_PROBE.caWarnings.view(c, 12), place.cap);
const fold = await O.evaluate(() => { const g = document.querySelector('#map-panel .mp-grab'); return [g.getAttribute('aria-expanded'), g.textContent.trim()]; });
check('on a phone the folded sheet says that troops are coming', JSON.stringify(fold) === '["false","Troops are coming · open for where and when"]', JSON.stringify(fold));
await O.screenshot({ path: `${OUT}/ca-warnings-phone-map.png` }); await O.click('#map-panel .mp-grab'); await sleep(700);
const wide = await O.evaluate(() => { const w = document.documentElement.clientWidth, l = [...document.querySelectorAll('.cwn, .cwn *, .cwn-guard, .cwn-guard *')].filter(e => e.getBoundingClientRect().width > 1); return { n: l.length, over: l.filter(e => e.getBoundingClientRect().right > w + 1).map(e => e.className || e.tagName) }; });
check('at phone width nothing of it is wider than the screen', wide.n > 8 && wide.over.length === 0, JSON.stringify(wide)); await O.screenshot({ path: `${OUT}/ca-warnings-phone.png` }); await O.setViewportSize({ width: 1280, height: 900 }); await sleep(400);

/* ── 5b. how it reaches the player: the card in Settings ── */
await goTo(O, 'settings'); await until(async () => (await view(O)) === 'settings', 10000); await O.click('#sg-tab-notif');
const warnCard = () => O.evaluate(() => { const e = document.querySelector('#set-warn'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }), kept2 = async () => doc(await frGet(`caForces/${me}/tel/me`));
check('Settings has the choices, and says that nothing is sent from the Reach', await until(async () => !!(await O.$('#set-warn [data-cwn-me="a"]')) && /Attacks on their way/i.test(await warnCard()) && /In the Forbidden Reach nothing is sent/.test(await warnCard()), 15000), await warnCard());
await O.locator('#set-warn').scrollIntoViewIfNeeded(); await O.locator('#set-warn').screenshot({ path: `${OUT}/ca-warnings-settings.png` });
await O.selectOption('#set-warn [data-cwn-me="a"]', '23'); check('quiet hours from eleven', await until(async () => JSON.stringify((await kept2()).q) === '[23,8]' && (await O.$eval('#set-warn [data-cwn-me="a"]', e => e.value)) === '23', 10000), JSON.stringify(await kept2()));
await until(async () => !(await O.$eval('#set-warn [data-cwn-me="q"]', e => e.disabled)), 5000); await O.click('#set-warn [data-cwn-me="q"]'); check('and none', await until(async () => (await kept2()).q === 0 && !(await O.$('#set-warn [data-cwn-me="a"]')), 10000), JSON.stringify(await kept2()));
await O.setViewportSize({ width: 375, height: 812 }); await sleep(500); const cw = await O.evaluate(() => [...document.querySelectorAll('#set-warn, #set-warn *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length); check('the card fits a phone', cw === 0, String(cw));
await O.setViewportSize({ width: 1280, height: 900 }); await sleep(400);
/* the notice in the bell opens the map at the hex */
await O.click('.bell'); await until(async () => !!(await O.$('.nt[data-dl="hex:' + hex + '"]')), 8000); await O.locator('.nt-item', { has: O.locator('.nt[data-dl="hex:' + hex + '"]') }).first().screenshot({ path: `${OUT}/ca-warnings-bell.png` }).catch(() => {});
await O.click('.nt[data-dl="hex:' + hex + '"]'); check('the notice opens the map', await until(async () => (await view(O)) === 'map', 10000), await view(O));

/* ── 6. a second tester, on the same map ── */
const P = await player('peer'), uidP = await open(P); await found(P, 'Peerland'); await setClaims(uidP, { dc: 'e2e-peer', dcn: 'Peer' }); await admin({ op: 'setFr', uid: uidP, on: true });
await P.reload(); await ready(P); await until(async () => (await who(P)).role, 15000); await goTo(P, 'forbidden'); await until(async () => (await view(P)) === 'forbidden', 15000);
await P.click('.fbr-rules [data-act="fbr-ack"]'); await until(async () => !(await P.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000); await press(P, '.fbr-enter [data-act="fbr-enter"]'); await ready(P);
check('a second tester is in the Reach', await until(async () => (await reg(P)) === FR && (await who(P)).nation === 'Peerland', 45000), JSON.stringify(await who(P)));
await goTo(P, 'map'); await until(async () => (await view(P)) === 'map', 10000); await sleep(1500);
const w2 = await W(P); check('and sees nothing of the warning', w2.n === 0 && w2.war === false && (w2.drawn === null || w2.drawn.rings.length === 0) && (await P.evaluate(() => window.EDICTUM_PROBE.caWarnings.bell().length)) === 0 && (await card(P)) === '', JSON.stringify(w2));
const NO = `(x, e) => (/permission|insufficient|false for '(get|list)'|No matching allow/i.test((e && e.code) + ' ' + (e && e.message)) ? 'closed' : x + ': ' + (e && e.message))`;
const shut = await P.evaluate(([me, foe, no]) => { const f = (0, eval)(no), D = x => G.S.db.doc(x).get().then(() => x + ': read', e => f(x, e)), C = x => G.S.db.collection(x).get().then(() => x + ': read', e => f(x, e)); return Promise.all([D(`caForces/${me}/wrn/MSECRET1`), C(`caForces/${me}/wrn`), D(`caForces/${me}/tel/me`), D('caDue/arrMSECRET1'), D(`caForces/${foe}/mar/MSECRET1`)]); }, [me, FOE, NO]);
check('the warning, the list of them, the server’s own note and the march are closed to them', shut.every(x => x === 'closed'), JSON.stringify(shut));
const mineSees = await O.evaluate(([foe, no]) => { const f = (0, eval)(no), D = x => G.S.db.doc(x).get().then(() => x + ': read', e => f(x, e)); return Promise.all([D(`caForces/${foe}/mar/MSECRET1`), D('caForces/' + foe)]); }, [FOE, NO]);
/* (this one is an admin, who may read the resolver's events: closed to the peer above) */
check('and to the nation warned the march and the army are', mineSees.every(x => x === 'closed'), JSON.stringify(mineSees));

/* ── 7. it arrives: no surprise, and the warning goes ── */
const battles = async () => (((await fetch(root + 'caBattles?pageSize=50', { headers: OWNER }).then(r => r.json())).documents) || []).map(doc);
const left = doc(await frGet(`caForces/${FOE}/mar/MSECRET1`)).end - Date.now(); if (left > -500) await later('MSECRET1', left + 700); await ask();
check('the battle is fought, and it was no surprise', await until(async () => { if (!(await battles()).length) await ask(); return (await battles()).length >= 1; }, 30000) && (await battles())[0].su === undefined && (await battles())[0].sn > 0, JSON.stringify(await battles()).slice(0, 400));
check('the card and the ring are gone, and so is the warning', await until(async () => (await W()).n === 0 && (await W()).drawn.rings.length === 0 && (await arrow()).arrows.length === 0 && (await O.evaluate(() => window.EDICTUM_PROBE.caWarnings.bell().length)) === 0 && (await card()) === '' && !(await frGet(`caForces/${me}/wrn/MSECRET1`)), 15000), JSON.stringify(await W()));

/* ── 8. the other attack: its last step is not from the enemy's own land any more, so no patrol sees it ── */
await later('MSECRET2', 34 * MIN); await ask(); await ask();
const silent = await names('MSECRET2'); check('with a twentieth of its way left there is nothing of it: no warning, and no document that names it', (await W()).n === 0 && (await card()) === '' && silent.length >= 3 && silent.every(p => /^(caDue|caRes)\//.test(p) || p.startsWith('caForces/' + FOE)), JSON.stringify([await W(), silent]));
const l2 = doc(await frGet(`caForces/${FOE}/mar/MSECRET2`)).end - Date.now(); await later('MSECRET2', l2 + 700); await ask();
check('it arrives unseen, and has the surprise', await until(async () => { const b = (await battles()).find(x => x.x === 'MSECRET2' || x.ad === 'SECRET2'); if (!b) await ask(); return !!b && b.su === 0.2; }, 30000), JSON.stringify(await battles()).slice(0, 700));

await finish();
