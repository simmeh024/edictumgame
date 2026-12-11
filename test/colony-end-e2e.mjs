// Giving up a colony (11 December 2026, game/edictum.html "giving up a colony"; docs/colony-end.md), between three
// players on the emulators. A settles on a small island with a Harbour; B and C settle on coasts A's boats reach, and C
// then goes unplayed for fifteen days. A lands on a free coast (a colony of claims), founds a city there, starts a road in
// it and dates one claim two days back, then lets the colony go from the form the Landing parties tool opens: every hex is
// free again on A's and B's maps, the city abandoned, the road taken up, a quarter of the landing back, the credits of the
// last day's claims back and the older claim's not, and the colony's record, slot and city gone. Then A lands on C's
// abandoned coast and gives that colony back from the colony card on the Map's My nation tab: C holds the land again on
// A's and B's maps, A's goodwill towards C is up, and the record and the history say so.
// Run with: npm run test:colony-end
import { deflateRawSync } from 'node:zlib';
import { check, finish, until, player, nationDoc, clearEmulators, sleep, nav, establish, open, restGet, fieldsText, FS_HOST, PROJECT, OUT } from './lib.mjs';
await clearEmulators();
const vp = { width: 1366, height: 900 }, DAY = 864e5;
const A = await player('cle-a', { vp }), B = await player('cle-b', { vp }), C = await player('cle-c', { vp });
const P = 'window.EDICTUM_PROBE.lnd', Q = 'window.EDICTUM_PROBE.cle';

/* found, then settle on a chosen hex (the game's own placement check decides) */
async function foundAt(p, name, spot) {
  await p.waitForSelector('#d-name'); await p.fill('#d-name', name); await p.click('#found-btn');
  await p.waitForSelector('.layout', { timeout: 15000 }); await sleep(500);
  if (typeof spot === 'function') spot = await p.evaluate(spot);
  if (!(spot >= 0)) throw new Error('no spot for ' + name);
  await nav(p, 'map');
  const settled = () => p.evaluate(() => !!G.S.nation.loc && G.territory().byId[G.myId()] !== undefined && !G.S.nation.inbox.some(x => x.id === 'fd-settle'));
  for (let k = 0; k < 5 && !(await settled()); k++) {
    await p.evaluate(c => { G.S.mapPick = c; G.render(); }, spot);
    await p.click('[data-act="settle"]').catch(() => {});
    await until(settled, 6000);
  }
  if (!(await settled())) throw new Error(name + ' could not settle at ' + spot);
  await establish(p);
  return spot;
}
/* a nation's last save moved back by ms: the record's own time, the document's and the server's (ts) */
async function backdate(uid, ms) {
  const r = await restGet('nations/' + uid), f = r.body.fields, rec = JSON.parse(fieldsText(f)), t = Date.now() - ms;
  rec.updatedAt = t;
  const fields = { ts: { timestampValue: new Date(t).toISOString() }, updatedAt: f.updatedAt && 'doubleValue' in f.updatedAt ? { doubleValue: t } : { integerValue: String(t) } };
  if (f.z) fields.z = { bytesValue: deflateRawSync(Buffer.from(JSON.stringify(rec))).toString('base64') }; else fields.j = { stringValue: JSON.stringify(rec) };
  const mask = Object.keys(fields).map(k => 'updateMask.fieldPaths=' + k).join('&');
  const res = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/nations/${uid}?${mask}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
  return res.status;
}
/* a peaceful landing sent to c, brought ashore at once: the colony */
async function land(c, nm) {
  await A.evaluate(([P0, c, nm]) => { G.S.lndTy = 's'; G.S.lndNm = nm; return eval(P0).send(c); }, [P, c, nm]);
  const v = await A.evaluate(nm => (G.S.nation.lnd || []).find(v => v.nm === nm && v.st === 'sea'), nm);
  if (!v) return { v: null, col: null, msg: await A.evaluate(() => G.S.lndMsg) };
  await A.evaluate(id => { const n = G.clone(G.S.nation), x = n.lnd.find(y => y.id === id); x.s = Date.now() - 3 * 3600000; x.a = Date.now() - 60000; G.commit(n); }, v.id);
  await A.evaluate(P0 => eval(P0).tick(Date.now()), P);
  await until(() => A.evaluate(id => (G.S.nation.cln || []).some(c => c.id === id), v.id), 20000);
  return { v, col: await A.evaluate(id => (G.S.nation.cln || []).find(c => c.id === id), v.id) };
}
const ownerOn = (p, id, cs) => p.evaluate(([id, cs]) => { const T = G.territory(), i = id ? T.byId[id] : -1; return cs.map(c => T.owner[c] === (i === undefined ? -2 : i)); }, [id, cs]);
const all = a => a.length > 0 && a.every(Boolean);

/* A: on a coast of a small island, with a finished Harbour, stores and land credits */
const ua = await open(A);
await foundAt(A, 'Saltholm', () => {
  const M = G.MAP, T = G.territory(), LK = G.LK.lakeMap();
  const bfs = (a, R) => { const d = new Int16Array(M.N).fill(-1), q = []; for (let k = 0; k < 6; k++) { const j = M.nbr[a * 6 + k]; if (j >= 0 && M.T[j] < 2 && !LK[j] && d[j] < 0) { d[j] = 1; q.push(j); } }
    for (let h = 0; h < q.length; h++) { const x = q[h]; if (d[x] >= R) continue; for (let k = 0; k < 6; k++) { const j = M.nbr[x * 6 + k]; if (j >= 0 && d[j] < 0 && M.T[j] < 2 && !LK[j]) { d[j] = d[x] + 1; q.push(j); } } } d.q = q; return d; };
  let tried = 0;
  for (let c = 0; c < M.N && tried < 60; c += 3) {
    if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] !== -1) continue; const k = M.comp[c], S = k >= 0 ? M.comps[k] : null; if (!S || S.size > 2500 || S.size < 200) continue;
    let sea = 0; for (let d = 0; d < 6; d++) { const j = M.nbr[c * 6 + d]; if (j >= 0 && M.T[j] < 2 && !LK[j]) sea++; }
    if (sea < 2 || G.MD.pickProblem(c, T)) continue; tried++;
    const D = bfs(c, 22), seen = new Set(), cand = [];
    for (const s of D.q) { if (D[s] < 4) continue; for (let e = 0; e < 6; e++) { const x = M.nbr[s * 6 + e]; if (x < 0 || seen.has(x) || M.T[x] < 2 || M.T[x] > 3 || T.owner[x] !== -1 || M.comp[x] === k) continue; seen.add(x); cand.push(x); } }
    const ok = cand.filter(x => !G.MD.pickProblem(x, T)); if (ok.length < 3) continue;
    const near = new Set(G.MD.ringCells(ok[0], 7).map(y => y[0])); if (ok.some(x => !near.has(x))) return c;
  }
  return -1;
});
await A.evaluate(() => { const now = Date.now(), n = G.clone(G.S.nation); const cap = n.cities.find(c => c.id === 'cap') || n.cities[0]; cap.b = [{ k: 'harbour', s: now - 2e6, d: now - 1e6 }];
  n.stock = { food: 250, timber: 250, iron: 250, oil: 250, goods: 250 }; n.stockAt = now; n._stockSet = true; n.lcb = 12; G.commit(n); });
const who = await A.evaluate(P0 => { const L = eval(P0), T = G.territory(), w = L.who(T, T.byId[G.myId()]); return { ok: w.ok, H: L.harbours(G.S.nation).length }; }, P);
check('A, on a small island with a Harbour, may send landing parties', who.ok && who.H === 1, who);

/* two coasts A's boats reach, on other land, apart: for B and for C */
const spots = await A.evaluate(P0 => {
  const L = eval(P0), M = G.MAP, T = G.territory(), Hs = L.harbours(G.S.nation), home = M.comp[T.list[T.byId[G.myId()]].cap], out = [];
  for (let c = 0; c < M.N; c++) {
    if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] !== -1 || M.comp[c] === home) continue;
    const s = L.seaTo(Hs, c); if (!s || s.d < 4 || s.d > 22) continue; if (G.MD.pickProblem(c, T)) continue; out.push(c);
  }
  const b = out[0], near = new Set(G.MD.ringCells(b, 7).map(x => x[0])), c = out.find(x => !near.has(x));
  return [b === undefined ? -1 : b, c === undefined ? -1 : c];
}, P);
check('two coasts within reach of A\'s Harbour, apart', spots[0] >= 0 && spots[1] >= 0, spots);
const ub = await open(B); await foundAt(B, 'Bevmark', spots[0]);
const uc = await open(C); await foundAt(C, 'Corrowind', spots[1]);
check('B and C are on A\'s map', await until(() => A.evaluate(([b, c]) => { const T = G.territory(); return T.byId[b] !== undefined && T.byId[c] !== undefined; }, [ub, uc]), 20000));

/* ── 1. a colony of claims, let go ── */
const free = await A.evaluate(([P0, b, c]) => { const L = eval(P0), T = G.territory(), far = x => { const j = T.byId[x], o = []; for (let k = 0; k < G.MAP.N; k++) if (T.owner[k] === j) o.push(k); return o; }, other = far(b).concat(far(c));
  return [...L.targets(T)].filter(([x, t]) => t.kind === 'p' && other.every(y => !G.hexDist || G.hexDist(x, y) > 9)).map(([x]) => x)[0] ?? -1; }, [P, ub, uc]);
check('a free coast in reach for a landing', free >= 0, free);
const L1 = await land(free, 'Far Post');
check('the landing party comes ashore: a colony of claims', !!L1.col && L1.col.ty === 's', L1);
const cells1 = await A.evaluate(([P0, id]) => { const T = G.territory(), G0 = eval(P0).geo(T, T.byId[G.myId()]), K = G0 && G0.cols.find(k => k.col.id === id); return K ? K.cells : []; }, [P, L1.v.id]);
check('the colony holds its beach', cells1.length >= 2 && cells1.includes(L1.col.c), cells1);
const cities0 = await A.evaluate(P0 => eval(P0).cities(), P);
check('it opens one more city', cities0.cols === 1, cities0);
/* a city on the landing hex, a road being built from it, and one claim dated two days back */
const other1 = cells1.find(c => c !== L1.col.c);
await A.evaluate(([c, b, id]) => { const n = G.clone(G.S.nation), now = Date.now(), M = window.EDICTUM_PROBE.cle.MP;
  n.cities.push({ id: 'cx' + now.toString(36), c, nm: 'Farport', t: now, b: [] });
  n.infra = (n.infra || []).concat({ id: 'net-cle', k: 'road', a: c, b, path: [c, b], t: now, d: now + 3 * M.road.mins * 60000, reg: n.reg });
  const e = n.claims.find(x => x.c === b); if (e) e.t = now - 2 * 864e5;
  G.commit(n); }, [L1.col.c, other1, L1.v.id]);
check('the city and the road are saved', await until(async () => { const r = (await nationDoc(ua))?.rec; return !!r && r.cities.some(c => c.nm === 'Farport') && (r.infra || []).some(x => x.id === 'net-cle'); }, 15000));
const adj1 = await A.evaluate(([b, c]) => { const M = G.MAP; for (let k = 0; k < 6; k++) if (M.nbr[b * 6 + k] === c) return true; return false; }, [L1.col.c, other1]);
check('the road joins two hexes of the colony', adj1, [L1.col.c, other1]);

/* the button beside Change its type, in the Landing parties tool; the form it opens */
await nav(A, 'map');
await A.evaluate(() => { G.S.mpMode = 'land'; G.S.mprView = ''; G.S.mprTab = 'hex'; G.render(); });
check('the Landing parties tool offers the colony\'s future', await until(() => A.evaluate(id => !!document.querySelector(`.lnd-list [data-act="cle-open"][data-id="${id}"]`), L1.v.id), 10000),
  JSON.stringify(await A.evaluate(() => ({ page: G.S.page, tab: G.S.mprTab, mode: G.S.mpMode, cols: (G.S.nation.cln || []).length, panel: ((document.querySelector('.lnd-panel') || {}).outerHTML || 'no panel').slice(0, 2500) }))));
await A.click(`.lnd-list [data-act="cle-open"][data-id="${L1.v.id}"]`);
check('the form opens', await until(() => A.evaluate(() => !!document.getElementById('cle-form')), 10000));
const form1 = await A.evaluate(() => document.getElementById('cle-form').textContent);
await A.evaluate(() => document.getElementById('cle-form').scrollIntoView({ block: 'center' }));
await (await A.$('.lnd-panel')).screenshot({ path: OUT + '/colony-end-form.png' }).catch(() => {});
check('it lets the land go, the landing hex too', /Let the land go\./.test(form1) && /the one where it landed too/.test(form1), form1);
check('it says what goes: the city, the road, the stores, the credits', /The city of Farport is abandoned/.test(form1) && /road that touches its land is taken up, and half of what the unfinished work cost comes back: /.test(form1) && /a quarter of what the landing cost/.test(form1)
  && /land credits? comes? back/.test(form1) && /claimed before then is spent/.test(form1), form1);
const plan1 = await A.evaluate(([Q0, id]) => eval(Q0).plan(id), [Q, L1.v.id]);
check('the plan: every hex let go, one claim old', plan1 && plan1.kind === 'go' && plan1.free.length === cells1.length && plan1.spent === 1 && plan1.credits === cells1.length - 1 && plan1.routes.length === 1, plan1);
/* the stockpile read in the same moment as the click, so that nothing else the game pays out in between counts */
const before1 = await A.evaluate(() => { const r = { st: G.WH.stockNow(G.S.nation, Date.now()), cap: G.WH.stockCap(G.S.nation), mvl: G.S.nation.mvl || 0 }; document.querySelector('#cle-form [data-act="cle-go"]').click(); return r; });
check('given up: the colony\'s record goes', await until(() => A.evaluate(id => !(G.S.nation.cln || []).some(c => c.id === id), L1.v.id), 10000));
const after1 = await A.evaluate(([cs, id]) => { const n = G.S.nation; return { claims: (n.claims || []).filter(e => cs.includes(e.c)).length, city: n.cities.some(c => c.nm === 'Farport'), road: (n.infra || []).some(r => r.id === 'net-cle'), st: n.stock, mvl: n.mvl || 0, log: n.log.slice(0, 3).map(l => l.k), form: !!document.getElementById('cle-form') }; }, [cells1, L1.v.id]);
check('its claims let go, the city abandoned, the road up', after1.claims === 0 && !after1.city && !after1.road, after1);
check('the older claim\'s credit stays spent', after1.mvl === before1.mvl + 1, [before1.mvl, after1.mvl]);
/* what came back, as far as the storehouses hold it (stockLimit: a full store stays full) */
const back1 = r => (plan1.stores[r] || 0) + ((plan1.routeBack || {})[r] || 0);
check('a quarter of the landing and half the unfinished road came home', Object.keys(plan1.stores).length > 0 && ['timber', 'food', 'goods'].every(r => Math.abs(after1.st[r] - Math.max(before1.st[r], Math.min(before1.cap, before1.st[r] + back1(r)))) < 1.5) && after1.st.timber - before1.st.timber > 1 && (plan1.routeBack || {}).timber > 0,
  JSON.stringify({ before: before1.st, cap: before1.cap, after: after1.st, stores: plan1.stores, road: plan1.routeBack, landing: L1.v.p }));
check('the record says so: let go, and the city abandoned', after1.log[0] === 'lndgo' && after1.log.includes('cityab'), after1.log);
check('the form closed', !after1.form);
check('the hexes are free on A\'s map', await until(async () => all((await ownerOn(A, null, cells1))), 15000), await ownerOn(A, null, cells1));
check('and on B\'s map', await until(async () => all((await ownerOn(B, null, cells1))), 30000), await ownerOn(B, null, cells1));
check('its slot and its city are gone', await until(() => A.evaluate(P0 => eval(P0).cities().cols === 0, P), 10000), await A.evaluate(P0 => eval(P0).cities(), P));
check('saved', await until(async () => { const r = (await nationDoc(ua))?.rec; return !!r && !(r.cln || []).some(c => c.id === L1.v.id) && (r.mvl || 0) === after1.mvl; }, 15000));

/* ── 2. a colony on an abandoned coast, given back ── */
await C.close().catch(() => {});
check('C\'s save times moved back fifteen days', (await backdate(uc, 15 * DAY)) === 200);
const abCells = () => A.evaluate(([P0, c]) => { const L = eval(P0), T = G.territory(); return [...L.targets(T)].filter(([, t]) => t.kind === 'ab' && T.list[t.j].id === c).map(([x]) => x); }, [P, uc]);
check('A\'s page offers C\'s abandoned coast', await until(async () => (await abCells()).length > 0, 30000));
const L2 = await land((await abCells())[0], 'Corrow Landing');
check('a colony on C\'s old coast', !!L2.col, L2);
const taken = await A.evaluate(() => (G.S.nation.conq || []).filter(e => e.w === '~abandoned').map(e => e.c));
check('the hexes are A\'s on B\'s map', await until(async () => all(await ownerOn(B, ua, taken)), 30000));

/* from the colony card on the Map's My nation tab */
await nav(A, 'map');
await A.evaluate(() => { G.S.mpMode = ''; G.S.mprView = ''; G.S.mprTab = 'nation'; G.render(); });
const onCard = await until(() => A.evaluate(id => !!document.querySelector(`.mpr-col [data-act="cle-open"][data-id="${id}"]`), L2.v.id), 10000);
check('My nation\'s colony card offers the colony\'s future', onCard, await A.evaluate(() => (document.querySelector('.mpr-col') || {}).outerHTML || 'no card'));
if (onCard) await A.click(`.mpr-col [data-act="cle-open"][data-id="${L2.v.id}"]`); else await A.evaluate(([Q0, id]) => eval(Q0).open(id), [Q, L2.v.id]);
check('the form opens in the Landing parties tool', await until(() => A.evaluate(() => !!document.getElementById('cle-form') && G.S.mpMode === 'land'), 10000));
const form2 = await A.evaluate(() => document.getElementById('cle-form').textContent);
check('it gives the colony back to C', /Give it back to Corrowind\./.test(form2) && /goes? back to Corrowind\./.test(form2) && /Give Corrow Landing back/.test(form2), form2);
const gw0 = await A.evaluate(c => (G.S.nation.gw || {})[c] || 0, uc);
await A.click('#cle-form [data-act="cle-go"]');
check('given back: the colony\'s record goes', await until(() => A.evaluate(id => !(G.S.nation.cln || []).some(c => c.id === id), L2.v.id), 10000));
const after2 = await A.evaluate(([c, cs]) => { const n = G.S.nation; return { bx: (n.bx || []).filter(e => e.to === c && cs.includes(e.c)).length, gw: (n.gw || {})[c] || 0, log: n.log[0] }; }, [uc, taken]);
check('each hex handed back to C, with goodwill', after2.bx === taken.length && after2.gw === Math.min(40, gw0 + 8), after2);
check('the record says so', after2.log && after2.log.k === 'lndbk' && after2.log.a === uc && after2.log.b === 'Corrow Landing', after2.log);
check('C holds the land again on A\'s map', await until(async () => all(await ownerOn(A, uc, taken)), 15000), await ownerOn(A, uc, taken));
check('and on B\'s map', await until(async () => all(await ownerOn(B, uc, taken)), 30000), await ownerOn(B, uc, taken));
check('C\'s bell would say so (the record B\'s page reads)', await until(() => B.evaluate(([a, c]) => { const x = G.allNations().find(y => y.id === a); return !!x && (x.n.log || []).some(l => l.k === 'lndbk' && l.a === c); }, [ua, uc]), 30000));
check('A\'s history line', await A.evaluate(Q0 => /^Corrow Landing, on .+, was given back to Corrowind\.$/.test(eval(Q0).line(G.S.nation.log[0])), Q), await A.evaluate(Q0 => eval(Q0).line(G.S.nation.log[0]), Q));
await A.screenshot({ path: OUT + '/colony-end-a.png' }).catch(() => {});
await finish();
