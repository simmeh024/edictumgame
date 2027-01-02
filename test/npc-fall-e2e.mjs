// A computer nation falls (emulators; docs/npc-falls.md): player A, at war of conquest with the smallest of them, takes the hexes
// round its capital, lays siege from the war box and storms it a day later with the game's own attack. The nation is then gone
// for A and for B: off the map and the list of nations, out of the Assembly, its seat empty and its land open to claim. The others
// that condemned it are named, think 10 less of A and put it to the Assembly. The dice are the referee's: whatever it rolled is
// checked to be among the others, and then written over with two of them, so this path is walked in every run.
import { check, finish, until, player, open, ready, found, nav, clearEmulators, restListAdmin, register, OUT, sleep, FS_HOST, PROJECT } from './lib.mjs';
import { npcGround } from '../functions/ca-npc-core.js';
const ID = 'npc-ilsund', CD = ['npc-vellmark', 'npc-tarrow'], land = npcGround(ID).land, cap = npcGround(ID).cap, ring = land.slice(1, 7), H = 3600000;
const docs = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`, own = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const rested = uid => fetch(`${docs}/armies/${uid}`, { method: 'DELETE', headers: own });
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
await clearEmulators();
const vp = { width: 1366, height: 900 }, A = await player('nf-a', { vp }), B = await player('nf-b', { vp });
const ua = await open(A); await found(A, 'Axetere');
await open(B); await found(B, 'Bevton');
await register(A, { old: true });
/* out of its first fortnight, in which no motion may condemn a nation (its first day as the server keeps it). Written until it is
   read back: a single write can lose to a call of the server's that holds the record at that moment */
const idDoc = `${docs}/accountIdentity/${ua}`, first = Date.now() - 30 * 24 * H;
const firstDay = async () => { const r = await fetch(idDoc, { headers: own }).catch(() => null), v = r && r.ok && (await r.json()).fields?.nationAt; return v ? Number(v.integerValue ?? v.doubleValue) : 0; };
check('A is a month old, as the server keeps it', await until(async () => {
  await fetch(`${idDoc}?updateMask.fieldPaths=nationAt`, { method: 'PATCH', headers: own, body: JSON.stringify({ fields: { nationAt: { integerValue: String(first) } } }) }).catch(() => null);
  return await firstDay() === first;
}, 20000, 500), await firstDay());
const has = (p, id) => p.evaluate(id => ({ list: G.allNations().some(x => x.id === id), map: G.WR2().territory().byId[id] !== undefined }), id);
const box = () => A.evaluate(id => { const x = G.allNations().find(y => y.id === id); return x ? G.WR2().warControls(x) : ''; }, ID).then(plain);
const name = await A.evaluate(id => G.allNations().find(x => x.id === id).n.name, ID);
check('it stands, for both', (await has(A, ID)).map && (await has(B, ID)).list);
const before = await A.evaluate(() => { const T = G.WR2().territory(); return Object.fromEntries(T.list.map((x, i) => [x.id, T.count[i]])); });

/* the war, and the hexes round its capital: fought through the referee, as the game does */
await A.evaluate(id => { const n = G.clone(G.S.nation); n.pop = 60; n.popAt = Date.now(); n.wars = { ...(n.wars || {}), [id]: { t: Date.now(), g: 'c' } }; G.commit(n); G.PG.saveSoon(); }, ID);
check('its capital waits while its land stands round it', await until(async () => /every hex around/.test(await box()), 15000), await box());
await until(async () => { const r = await A.evaluate(async ([d, c]) => (await window.claude.use('referee')).battle({ d, c, p: 0.95 }), [ID, cap]); return r.why === 'siege'; }, 20000, 1000);
const won = [];
for (const c of ring) for (let i = 0; i < 8; i++) {
  /* (an answer that did not come in time on a busy machine is one try less, not the end of the test) */
  await rested(ua); const r = await A.evaluate(async ([d, c]) => (await window.claude.use('referee')).battle({ d, c, p: 0.95 }), [ID, c]).catch(e => ({ err: String(e).slice(0, 80) }));
  if (r.win) { won.push({ c, t: r.t, d: ID, s: r.s, s2: r.s2 }); break; }
}
check('the ring round its capital is won', won.length === ring.length, won.length);
await A.evaluate(L => { const n = G.clone(G.S.nation); n.conq = (n.conq || []).concat(L); G.commit(n); G.PG.saveSoon(); }, won);
check('and held on the map', await until(() => A.evaluate(L => { const T = G.WR2().territory(); return L.every(c => T.owner[c] === T.byId[G.S.uid]); }, ring), 20000));
check('the war box offers the siege, and says what follows', await until(async () => /siege/i.test(await box()) && /falls for good|other computer nations/i.test(await box()), 10000), await box());

/* the siege, from the page */
await A.evaluate(id => G.WR2().wrSiegeStart(id), ID);
check('the siege is laid', await until(() => A.evaluate(id => !!G.WR2().wrSiege(G.S.uid, id), ID), 20000), await A.evaluate(() => G.S.warMsg));
const S = (await restListAdmin('sieges')).find(d => d.fields.d.stringValue === ID);
check('with its capital’s hex and name', !!S && Number(S.fields.c.integerValue) === cap && !!S.fields.cn.stringValue, JSON.stringify(S && S.fields).slice(0, 300));
await fetch(`${docs}/sieges/${S.id}?updateMask.fieldPaths=t`, { method: 'PATCH', headers: own, body: JSON.stringify({ fields: { t: { integerValue: String(Date.now() - 25 * H) } } }) });
await until(() => A.evaluate(id => { const s = G.WR2().wrSiege(G.S.uid, id); return !!s && Date.now() - s.t > 24 * 3600000; }, ID), 15000);

/* the final assault, with the game's own attack; the dice of a fall are taken down and written over (CD) */
let rolled = null; const chances = [], TRIES = 14;
await A.route('**/europe-west1/referee', async route => {
  const r = await route.fetch(), j = await r.json().catch(() => null), x = j && j.result;
  if (x && typeof x.p === 'number') chances.push(x.p);
  if (x && x.fell) { rolled = x.doc.cd; x.doc.cd = CD; await route.fulfill({ response: r, json: j }); } else await route.fulfill({ response: r });
});
const gw0 = await A.evaluate(() => ({ ...(G.S.nation.gw || {}) }));
/* every try starts from the same place: the army at its strongest and the whole ring still held. A lost attack wears the army down, and
   the computer nation may strike back and take a hex of the ring; left at that, the chance fell from 26% to 6% over the tries, and all of
   them failed in about one run in five (1 Jan 2027). The check after the loop keeps the luck this leaves under one run in a thousand */
const start = await A.evaluate(() => { const n = G.clone(G.S.nation); return { conq: n.conq, s: { ...n.s, mil: 100 }, budget: { ...n.budget, defence: 60 } }; });
for (let i = 0; i < TRIES && (await has(A, ID)).list; i++) {
  await rested(ua);
  await A.evaluate(async ([c, start]) => { const n = Object.assign(G.clone(G.S.nation), G.clone(start)); delete n.ready; delete n.readyAt; G.commit(n); G.S.mapTarget = c; await G.WG().attack(); }, [cap, start]);
  await until(async () => !(await has(A, ID)).list, 1500);
}
const msg = await A.evaluate(() => G.S.warMsg);
check('with a chance each time that leaves luck out of it', chances.length > 0 && chances.every(p => (1 - p) ** TRIES < 0.001), JSON.stringify(chances));
check('it falls to the final assault', !(await has(A, ID)).list && /has fallen, and with it/.test(msg), msg);
const F = (await restListAdmin('sieges')).find(d => d.id === S.id).fields, kept = (F.cd.arrayValue.values || []).map(v => v.stringValue);
check('the referee kept the fall, with the dice', F.st.stringValue === 'fell' && JSON.stringify(kept) === JSON.stringify(rolled) && kept.every(x => /^npc-/.test(x) && x !== ID), JSON.stringify([kept, rolled]));
const list2 = { arrayValue: { values: CD.map(stringValue => ({ stringValue })) } }, falls = (await restListAdmin('npcFalls')).find(d => d.fields.f).fields;
falls.f.mapValue.fields[ID].mapValue.fields.cd = list2;
check('(the dice are written over)', (await fetch(`${docs}/sieges/${S.id}?updateMask.fieldPaths=cd`, { method: 'PATCH', headers: own, body: JSON.stringify({ fields: { cd: list2 } }) })).ok
  && (await fetch(`${docs}/npcFalls/meridian`, { method: 'PATCH', headers: own, body: JSON.stringify({ fields: falls }) })).ok);

/* gone, for both */
for (const [p, w] of [[A, 'A'], [B, 'B']]) check(`${w}: gone from the list and the map`, await until(async () => { const h = await has(p, ID); return !h.list && !h.map; }, 20000), JSON.stringify(await has(p, ID)));
/* (an assault that failed first may have cost A a hex it had taken: the computer nation's again when it fell, so open now) */
const back = await A.evaluate(([ring, id]) => ring.filter(c => { const L = G.S.nation.conq.filter(e => e.c === c).sort((a, b) => a.t - b.t); return L.length && L[L.length - 1].n === id; }), [ring, ID]);
const after = await A.evaluate(([cap, ring, rest]) => { const T = G.WR2().territory(), me = T.byId[G.S.uid]; return { mine: [cap, ...ring].every(c => T.owner[c] === me && !T.occ[c]), at: [cap, ...ring].map(c => [c, T.owner[c] === me, T.occ[c]]), free: rest.every(c => T.owner[c] === -1), n: Object.fromEntries(T.list.map((x, i) => [x.id, T.count[i]])) }; }, [cap, ring.filter(c => !back.includes(c)), [...land.slice(7), ...back]]);
check('its capital and the hexes taken from it are A’s own', after.mine, JSON.stringify([after.at, back]));
check('the rest of its land is open', after.free);
check('and nobody else’s borders moved', Object.keys(before).every(id => id === ID || id === ua || before[id] === after.n[id]), JSON.stringify([before, after.n]));
const gw = await A.evaluate(() => ({ ...(G.S.nation.gw || {}) }));
check('the two that condemned it think 10 less of A, the others the same', CD.every(id => (gw[id] || 0) - (gw0[id] || 0) === -10) && Object.keys(gw).every(id => id === ID || CD.includes(id) || gw[id] === (gw0[id] || 0)), JSON.stringify([gw0, gw]));
const nm = await A.evaluate(L => L.map(id => G.allNations().find(x => x.id === id).n.name), CD);
const hon = () => A.evaluate(() => Object.keys(G.S.nation.ach || {}).filter(k => /npx/.test(k)).sort());
check('A earns Hostile Takeover for it, and nothing the dice or its size did not give', await until(async () => (await hon()).includes('npx-one'), 10000) && (await hon()).every(k => ['npx-one', 'npx-loud', 'npx-quiet'].includes(k)), JSON.stringify(await hon()));
check('and are named', nm.every(n => msg.includes(n)) && /condemn the attack, and will ask the Assembly/.test(msg), msg);

/* the Assembly, as the server and the page count it */
for (const [p, w] of [[A, 'A'], [B, 'B']]) {
  await nav(p, 'assembly'); await p.waitForSelector('#asmx', { timeout: 15000 });
  await p.evaluate(() => window.dispatchEvent(new Event('edictum:linked')));
  const seats = () => p.evaluate(() => { const c = G.S.civic; return c && c.V && c.V.rows ? c.V.rows.filter(r => r.npc).map(r => r.id) : null; });
  check(`${w}: no seat for it in the Assembly, and one for each of the others`, await until(async () => { const s = await seats(); return !!s && s.length > 0 && !s.includes(ID); }, 30000), await seats());
}
/* their motion waits among the proposals, for A and for B */
for (const [p, w] of [[B, 'B'], [A, 'A']]) {
  await p.evaluate(() => { const b = document.querySelector('#asmx-tab-prop'); if (b) b.click(); });
  const q = () => p.evaluate(() => document.querySelector('.asm-qs')?.textContent || '').then(plain);
  check(`${w}: the motion to condemn Axetere waits among the proposals, from the two together`, await until(async () => { const t = await q(); return /condemn/i.test(t) && t.includes('Axetere') && t.includes(name) && t.includes(nm[0]); }, 45000), JSON.stringify([await q(), 'first day now ' + await firstDay() + ', set to ' + first, await p.evaluate(id => (G.S.civic && G.S.civic.recs || []).filter(r => r.id === id).map(r => r.n.founded), ua)]));
}
await sleep(400);
await B.locator('.asm-qs').screenshot({ path: OUT + '/npc-fall-assembly.png' }).catch(() => {});

/* what everyone reads of it */
check('B reads of the fall in the region', await until(async () => plain(await B.evaluate(() => G.WR2().wrFallenCard())).includes(`${name} fell to Axetere`), 10000), plain(await B.evaluate(() => G.WR2().wrFallenCard())));
check('a capital-taken edict is on A’s desk', await until(() => A.evaluate(() => G.syncInbox(G.S.nation, Date.now()).inbox.some(x => /^cq-/.test(x.id))), 20000));
check('the referee fights it no more', (await A.evaluate(async ([d, c]) => (await window.claude.use('referee')).battle({ d, c, p: 0.95 }), [ID, land[8]])).why === 'gone');
await A.evaluate(() => { G.S.openIssue = null; location.hash = '#map'; }); await until(() => A.evaluate(() => G.S.view === 'map'), 8000);
await A.evaluate(c => { G.MD.centerMain(c, 5); G.render(); }, cap); await sleep(900);
await A.locator('canvas[data-map="main"]').screenshot({ path: OUT + '/npc-fall-map.png' }).catch(() => {});
/* the honours on the Achievements page: Hostile Takeover earned, the secret ones hidden */
await nav(A, 'achievements'); await sleep(500);
await A.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); await sleep(300);
for (let i = 0; i < 3; i++) { await A.evaluate(() => { const c = document.getElementById('ach-npx-one'); if (c) c.scrollIntoView({ block: 'center' }); }); await sleep(250); }
const cards = await A.evaluate(() => Object.fromEntries(['npx-one', 'npx-three', 'npx-let', 'obs-npx'].map(id => [id, (document.getElementById('ach-' + id) || {}).textContent || ''])));
check('the Achievements page has them, and keeps the last a secret', /Hostile Takeover/.test(cards['npx-one']) && /Domino Theory/.test(cards['npx-three']) && /Motion Denied/.test(cards['npx-let']) && !/Last Flag/.test(cards['obs-npx']), JSON.stringify(cards).slice(0, 600));
await A.screenshot({ path: OUT + '/npc-fall-honours.png' }).catch(() => {});
/* kept over a reload */
await B.reload(); await ready(B); await B.waitForSelector('.layout');
check('B, after a reload: still gone', await until(async () => { const h = await has(B, ID); return !h.list && !h.map; }, 20000), await has(B, ID));
await finish();
