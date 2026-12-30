// A computer nation's army (#810; docs/ca-npc-armies.md), in a real game page on the emulators, in the Forbidden Reach:
//   - an admin's reset of the Reach musters its computer nations, before any test nation is there;
//   - the page shows them where the server put them: every base on land the page gives that nation too, on no city or capital,
//     and the ground baked for the server is the page's own;
//   - its factbook has its Military Power title; war is declared on it as today; a hex of its land lists the divisions with
//     their odds, and one sent there fights what defends it, at a chance inside the range shown;
//   - won, the hex is the nation's own: in its record, and on its map; and the computer nation's losses are in its ledger.
// Every rule is test/ca-npc.test.mjs's and test/ca-npc-war.test.mjs's.
//   npm run test:ca-npc
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import LAND from '../functions/ca-npc-land.json' with { type: 'json' };

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden';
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
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2 }, note: 'Battles for the e2e suite' });
check('the portal takes the battle’s numbers', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
/* the Reach's reset, with no test nation yet: it musters the computer nations (on the server its own tick does, functions/
   forbidden-tick.js; the emulator runs no clock) */
const dry = await admin({ op: 'frResetDry', start: 'fresh' }), reset = await admin({ op: 'frReset', start: 'fresh', digest: dry.digest });
check('the Reach’s reset musters its computer nations', reset.reset && reset.reset.npcs === Object.keys(LAND.regions[FR]).length, JSON.stringify([dry, reset]).slice(0, 500));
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
/* a capital whose own first land borders a computer nation's: from the capital over one's own land to a hex of theirs that is
   neither its capital nor one of its cities. → that nation's id, or '' */
const npcBy = at => O.evaluate(at => {
  const { MAP } = G, n = G.S.nation, cap = at === null ? n.loc.r * MAP.COLS + n.loc.c : at, nbrs = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0);
  try {
    if (at !== null) G.S.nation = { ...n, loc: { ...(n.loc || { m: n.cv }), r: Math.floor(cap / MAP.COLS), c: cap % MAP.COLS } };
    const T = G.territory(), my = T.byId[G.S.uid], been = new Set([cap]), todo = [cap]; if (my === undefined) return '';
    while (todo.length) for (const y of nbrs(todo.pop())) {
      const o = T.owner[y]; if (o >= 0 && o !== my && /^npc-/.test(T.list[o].id) && !T.isCap[y] && MAP.T[y] >= 2) return T.list[o].id;
      if (o === my && !been.has(y)) { been.add(y); todo.push(y); }
    }
    return '';
  } finally { G.S.nation = n; }
}, at);
/* "Suggest" keeps well away from every capital, so the hex is chosen here, as a player's own tap on the map would: free land with
   land all round, five hexes or more from every capital and close to a computer nation's land. Settle asks the game's own rules */
const sites = await O.evaluate(() => {
  const { MAP } = G, T = G.territory(), { hexDist } = window.EDICTUM_PROBE.FADE(), nbrs = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0), out = [];
  for (let c = 0; c < MAP.N; c++) {
    if (T.owner[c] >= 0 || MAP.T[c] < 2 || MAP.T[c] === 4 || nbrs(c).length < 6 || nbrs(c).some(x => MAP.T[x] < 2) || T.list.some(x => hexDist(c, x.cap) < 6)) continue;
    let ring = [c]; const seen = new Set(ring); let near = 0;
    for (let k = 0; k < 3; k++) { const next = []; for (const y of ring) for (const x of nbrs(y)) if (!seen.has(x)) { seen.add(x); next.push(x); const o = T.owner[x]; if (o >= 0 && /^npc-/.test(T.list[o].id)) near++; } ring = next; }
    if (near >= 3) out.push([c, near + Math.random() * 6]);
  }
  return out.sort((a, b) => b[1] - a[1]).map(x => x[0]);
});
let tried = 0;
await settle(O, async () => { while (tried < sites.length && !(await npcBy(sites[tried]))) tried++; if (tried >= sites.length) return true; await O.evaluate(c => { G.S.mapPick = c; G.S.mapMsg = ''; G.updateMapPanel(); }, sites[tried++]); return true; });
console.log(`a site next to a computer nation: number ${tried} of ${sites.length}`); await establish(O);
await until(async () => (await who(O)).adm, 30000);
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);
/* people enough for war, as test/ca-casus-e2e.mjs grows them: a save may grow 1.35 times a day from the last saved figure */
const popNow = async () => { const d = await frGet('nations/' + me); return d ? JSON.parse(fieldsText(d.fields) || '{}').pop : 0; };
const grow = async pop => { for (let i = 0; i < 5; i++) { await put('nations/' + me, { pop }, true); await O.evaluate(p => { const n = G.clone(G.S.nation); n.pop = p; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop); if (await until(async () => (await popNow()) >= pop - 0.1, 8000)) return true; } return false; };
check('the test nation grows to 40 million people', await grow(40));
const NPC = await npcBy(null), name = await O.evaluate(id => { const T = G.territory(), x = T.list[T.byId[id]]; return x ? x.n.name : ''; }, NPC);
check('a computer nation next door', /^npc-forbidden-/.test(NPC) && !!name, JSON.stringify([NPC, name]));
if (!NPC) { await finish(); process.exit(1); }

/* ── 2. their armies, as the page has them ── */
await until(() => O.evaluate(() => window.EDICTUM_PROBE.caSend && window.EDICTUM_PROBE.caBases), 20000);
const cap = await O.evaluate(() => G.S.nation.loc.r * G.MAP.COLS + G.S.nation.loc.c);
/* the page's land without the test nation's: near it a computer nation gives way, as to any player */
/* Of two hexes equally far from its capital, the last decimals of a sum decide which one a nation's land takes in, and that sum
   moves with its people, so with the clock (grow, 0050): the Reach's Cadastre, Portolan, Graticule and Mappamundi each trade one
   to three hexes at their edge for as many others and back, all day long (30 Dec 2026: this check failed on two branches that
   touch no land). A hex traded is nobody's, and the nation holds as many as the server's file gives it; anything else is wrong */
const seenAll = () => O.evaluate(([land, cap]) => {
  const T = G.territory(), C = G.CX.cityState(T), { hexDist } = window.EDICTUM_PROBE.FADE(), far = c => hexDist(c, cap) > 25, all = window.EDICTUM_PROBE.caBases.cabAll(), out = { nations: 0, bases: all.length, hexes: 0, wrong: [], none: [], swapped: [] };
  const swapped = (i, own, gone) => { if (gone.length > 3 || gone.some(c => T.owner[c] !== -1)) return false; let held = 0; for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === i && G.MAP.T[c] >= 2) held++; return held >= own.length; };
  for (const [id, [at, cities, own]] of Object.entries(land)) {
    const i = T.byId[id], bs = all.filter(b => b.uid === id); out.nations++;
    if (!bs.length) out.none.push(id);
    if (!T.isCap[at] || T.owner[at] !== i) out.wrong.push([id, 'capital', at]);
    const gone = own.filter(c => far(c) && T.owner[c] !== i); out.hexes += own.filter(far).length;
    if (gone.length && swapped(i, own, gone)) out.swapped.push([id, ...gone]); else for (const c of gone) out.wrong.push([id, 'land', c, T.owner[c]]);
    for (const c of cities) if (far(c) && !C.byCell.has(c)) out.wrong.push([id, 'city', c]);
    for (const b of bs) if ((far(b.hex) && T.owner[b.hex] !== i) || T.isCap[b.hex] || C.byCell.has(b.hex)) out.wrong.push([id, 'base', b.hex]);
  }
  return out;
}, [LAND.regions[FR], cap]);
await until(async () => (await seenAll()).bases > 30, 30000);
const S1 = await seenAll();
check('every one has a base on the map', S1.nations === Object.keys(LAND.regions[FR]).length && S1.none.length === 0, JSON.stringify(S1).slice(0, 500));
check('on its own land, no city and no capital; and the server’s ground is the page’s', S1.hexes > 300 && S1.wrong.length === 0, JSON.stringify(S1).slice(0, 700));
const F0 = doc(await frGet('caForces/' + NPC)), L0 = doc(await frGet('caLedger/' + NPC)), P0 = doc(await frGet('caPublic/' + NPC)), units = L => Object.values(L.u).reduce((t, m) => t + Object.values(m).reduce((a, x) => a + (typeof x === 'number' ? x : (x.b || 0) + (x.y || 0) + (x.g || 0) + (x.ri || 0) - (x.l || 0) - (x.s || 0) - (x.a || 0) - (x.d || 0) - (x.ro || 0)), 0), 0);
check('its army is in the Reach’s database: divisions, a ledger, a title', Object.keys(F0.div).length >= 1 && units(L0) === F0.np.u && !!P0.title, JSON.stringify([Object.keys(F0.div).length, units(L0), F0.np, P0.title]));

/* ── 3. six divisions of landships, and a war declared as today ── */
const t0 = Date.now(), ids = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'], slot = c => ({ m: 'landship', x: 1, pk: c, u: { 1: c }, wc: 0 });
await put('caLedger/' + me, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 1440 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: Object.fromEntries(ids.map((id, i) => [id, { b: 'b1', n: i + 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(60), slot(60), slot(60), slot(60)] }])) });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: cap, lv: 5, at: t0, k: 'fort', w: 'Vigil', nm: 'Fort Vigil' });
await O.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = id; document.querySelector('.layout').appendChild(b); b.click(); b.remove(); }, NPC);
const rel = () => O.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
await until(async () => !!(await O.$('.rel-card [data-act="war-ask"]')), 25000);
check('its factbook has its Military Power title', await until(async () => !!(await O.evaluate(() => { const e = document.querySelector('.cpw-fb dd'); return e && e.textContent; })), 15000), (await rel()).slice(0, 400));
await O.click('.rel-card [data-act="war-ask"]'); await O.waitForSelector('.rel-card [data-act="war-declare"]', { timeout: 10000 }); await O.click('.rel-card [data-act="war-declare"]');
check('war is declared on it as today', await until(() => O.evaluate(id => !!(G.S.nation.wars && G.S.nation.wars[id]), NPC), 15000), (await rel()).slice(0, 400));
await until(async () => { const d = await frGet('nations/' + me); return !!(JSON.parse(fieldsText(d.fields) || '{}').wars || {})[NPC]; }, 30000);

/* ── 4. a hex of its land: the divisions and their odds ── */
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 15000); await until(() => O.evaluate(() => !!window.EDICTUM_PROBE.caSend.mod()), 20000);
const sec = () => O.evaluate(() => { const e = document.querySelector('#map-panel .csn'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
const target = () => O.evaluate(id => { const M = window.EDICTUM_PROBE.caSend.mod(); if (!M) return -1; const T = G.territory(), C = G.CX.cityState(T), en = T.byId[id]; let best = -1, ms = Infinity;
  for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === en && !T.isCap[c] && !C.byCell.has(c) && !window.EDICTUM_PROBE.caBases.cabAt(c)) { const Z = M.choices(T, c, id); if (Z.rows.length && Z.rows[0].w.ms < ms) { ms = Z.rows[0].w.ms; best = c; } } return best; }, NPC);
await until(async () => (await target()) >= 0, 20000);
const to = await target(); check('a hex of its that the divisions can reach', to >= 0, String(to));
await O.evaluate(c => window.EDICTUM_PROBE.caMarchMap.view(c), to); await O.evaluate(c => window.EDICTUM_PROBE.caSend.pick(c), to);
check('the panel lists them, each with its odds, as on a player’s land', await until(async () => ((await sec()).match(/\d+ to \d+%|\b\d+%/g) || []).length >= 6, 25000), (await sec()).slice(0, 700));
const list = await sec(); check('in a war: nothing holds the order back; its title and Home Guard in words', !/not at war|truce/.test(list) && list.includes(name + ' is a ') && /Its Home Guard here is worth \d+/.test(list), list.slice(0, 500));
await O.locator('#map-panel .csn').scrollIntoViewIfNeeded(); await sleep(400); await O.locator('#map-panel .csn').screenshot({ path: OUT + '/ca-npc-list.png' });
const answer = await O.evaluate(() => { const q = [...window.EDICTUM_PROBE.caSend.CSN.q.values()].pop(); return q && q.r; });
check('the server’s answer names no division of its', !!answer && answer.ok && !Object.keys(F0.div).some(d => JSON.stringify(answer).includes(d)));

/* ── 5. sent, until one wins: each battle's time put forward to now ── */
const army = async () => doc(await frGet('caForces/' + me)), mar = async id => doc(await frGet(`caForces/${me}/mar/${id}`));
let won = null, fought = 0;
for (const id of ids) {
  await O.evaluate(c => window.EDICTUM_PROBE.caSend.pick(c), to); const D = `#map-panel .csn-div[data-id="${id}"]`;
  await until(async () => !!(await O.$(D)), 15000); if (!(await O.$(`${D} [data-csn="send"]`))) await O.click(`${D} [data-csn="div"]`);
  await until(async () => !!(await O.$(`${D} [data-csn="send"]:not([disabled])`)), 15000);
  const range = await O.evaluate(id => { const q = [...window.EDICTUM_PROBE.caSend.CSN.q.values()].filter(x => x.r).pop(); return q.r.d[id] && q.r.d[id].p; }, id);
  await O.click(`${D} [data-csn="send"]`); let m = '';
  await until(async () => { m = (await army()).div[id].mr || ''; return !!m; }, 15000);
  const M = await mar(m); if (!fought) check('the server has the march: an attack on that hex of the computer nation’s', !!M && M.k === 'at' && M.to === to && M.fo === NPC, JSON.stringify(M).slice(0, 400));
  const by = M.end - Date.now() + 500, look = ((doc(await frGet('caDue/' + M.due)).d || {}).wn || {}).i, L = look && doc(await frGet('caDue/' + look));
  if (L) await put('caDue/' + look, { at: L.at - by }, true); await put('caDue/' + M.due, { at: M.end - by }, true); await put(`caForces/${me}/mar/${m}`, { at: M.at.map(x => x - by), dep: M.dep - by, end: M.end - by }, true);
  let r = null; const ok = await until(async () => { r = await mar(m); return !!r.bt && r.st !== 'go'; }, 60000); fought++;
  check(`battle ${fought} is fought, at a chance inside the range shown`, ok && !!range && r.p >= range[0] - 1e-9 && r.p <= range[1] + 1e-9, JSON.stringify([r && r.p, range, r && r.w]));
  if (!ok || r.w) { won = r; break; }
}
check('one of them wins', !!won && won.w === true, JSON.stringify(won).slice(0, 300));
check('the land passes, sealed', !!won && !!won.cq && won.cq.d === NPC && won.cq.c === to, JSON.stringify(won && won.cq));
const L1 = doc(await frGet('caLedger/' + NPC)); check('what it lost is in its own ledger', units(L1) <= units(L0) && L1.n >= L0.n, JSON.stringify([units(L0), units(L1)]));
check('no save was written for it', !(await frGet('nations/' + NPC)));
check('the hex is the nation’s own: on its map and in its record', await until(() => O.evaluate(c => { const T = G.territory(); return T.owner[c] === T.byId[G.S.uid] && (G.S.nation.conq || []).some(e => e.c === c); }, to), 30000));
check('and its history names the computer nation', await O.evaluate(([c, nm]) => G.S.nation.log.some(e => e.k === 'conq' && e.c === c && e.b === nm), [to, name]), JSON.stringify(await O.evaluate(() => G.S.nation.log.slice(0, 3))));
await O.screenshot({ path: OUT + '/ca-npc-map.png' });

await finish();
