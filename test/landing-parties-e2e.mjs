// Landing parties and colonies (2026-11-27, game/edictum.html "landing parties and colonies"), between three players
// on the emulators. A settles on a small island and gets a Harbour. C settles on a coast A's boats reach, then goes
// unplayed for fifteen days (its record's save times moved back): A lands on C's abandoned coast without a war, the
// referee sealing each hex ('abandon'), and B's page takes those hexes as A's. A founds a city in that colony, which
// opens a second, and goes to war with B for conquest: A sends a hostile landing at B's coast, the referee tells B
// ('landing'), B sees it coming and digs in on the beaches, A's boats come ashore, the battle counts B's defences, A
// takes a hex and its beachhead becomes a Garrison colony; B's page shows the hex as A's. Then (30 November 2026) A
// makes the beachhead a Settlement from the Landing parties tool, which leaves the hexes only it reached out of A's
// frontier, and a week later a Garrison again, whose troops take a day to come before those hexes are open again. Last
// (29 December 2026, VIT-676Y9) the beachhead's land is an older Settlement's too, as when the two grow into each other:
// its troops stay, A attacks from it as before, the Settlement pays the iron and oil, and a change of the Garrison's type
// sends the troops home.
// Run with: npm run test:landing
import { deflateRawSync } from 'node:zlib';
import { check, finish, until, player, register, nationDoc, clearEmulators, sleep, nav, establish, open, restGet, fieldsText, FS_HOST, PROJECT, OUT } from './lib.mjs';
await clearEmulators();
const vp = { width: 1366, height: 900 }, DAY = 864e5, H = 3600e3;
const A = await player('lnd-a', { vp }), B = await player('lnd-b', { vp }), C = await player('lnd-c', { vp });
const P = 'window.EDICTUM_PROBE.lnd';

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

/* A: on a coast of a small island, with a finished Harbour, stores and land credits */
const ua = await open(A);
await foundAt(A, 'Saltholm', () => {
  /* a coast of a small island from which at least two free coasts of other land, apart, lie 4 to 22 hexes by sea */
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
    const ok = cand.filter(x => !G.MD.pickProblem(x, T)); if (ok.length < 2) continue;
    const near = new Set(G.MD.ringCells(ok[0], 7).map(y => y[0])); if (ok.some(x => !near.has(x))) return c;
  }
  return -1;
});
await A.evaluate(() => { const now = Date.now(), n = G.clone(G.S.nation); const cap = n.cities.find(c => c.id === 'cap') || n.cities[0]; cap.b = [{ k: 'harbour', s: now - 2e6, d: now - 1e6 }];
  n.stock = { food: 900, timber: 900, iron: 900, oil: 900, goods: 900 }; n.stockAt = now; n._stockSet = true; n.lcb = 6; G.commit(n); });
const who = await A.evaluate(P0 => { const L = eval(P0), T = G.territory(), w = L.who(T, T.byId[G.myId()]); return { ok: w.ok, isle: w.isle, H: L.harbours(G.S.nation) }; }, P);
check('A, on a small island with a Harbour, may send landing parties', who.ok && who.isle && who.H.length === 1 && who.H[0].reach === 28, who);

/* two coasts A's boats reach, on other land, apart from each other: for B and for C */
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

/* C goes unplayed: its page closed, its last save fifteen days ago */
await C.close().catch(() => {});
check('C\'s save times moved back fifteen days', (await backdate(uc, 15 * DAY)) === 200);
const abCells = () => A.evaluate(([P0, c]) => { const L = eval(P0), T = G.territory(); return [...L.targets(T)].filter(([, t]) => t.kind === 'ab' && T.list[t.j].id === c).map(([x]) => x); }, [P, uc]);
check('A\'s page offers C\'s abandoned coast for a peaceful landing', await until(async () => (await abCells()).length > 0, 30000), await A.evaluate(id => { const x = G.allNations().find(y => y.id === id); return x && { u: x.n.updatedAt, ts: x.n._ts }; }, uc));
const abAt = (await abCells())[0];
const mc0 = await A.evaluate(P0 => eval(P0).cities(), P);
check('no colony yet: no colony city', mc0.cols === 0, mc0);
await A.evaluate(([P0, c]) => { G.S.lndTy = 't'; G.S.lndNm = 'Corrow Landing'; return eval(P0).send(c); }, [P, abAt]);
const v1 = await A.evaluate(() => (G.S.nation.lnd || []).find(v => v.ab));
check('the landing party sails for C\'s coast', !!v1 && v1.st === 'sea' && v1.cl.length >= 1, [v1, await A.evaluate(() => G.S.lndMsg)]);
await A.evaluate(id => { const n = G.clone(G.S.nation), v = n.lnd.find(x => x.id === id); v.s = Date.now() - 3 * 3600000; v.a = Date.now() - 60000; G.commit(n); }, v1.id);
await A.evaluate(P0 => eval(P0).tick(Date.now()), P);
const col1 = await until(() => A.evaluate(id => (G.S.nation.cln || []).find(c => c.id === id), v1.id), 20000) && await A.evaluate(id => (G.S.nation.cln || []).find(c => c.id === id), v1.id);
check('it comes ashore: a colony on C\'s old coast', !!col1 && col1.ty === 't', col1);
check('land taken on an abandoned coast earns Beachhead', await until(() => A.evaluate(() => (G.S.nation.ach || {})['lnd-beach'] > 0), 10000), await A.evaluate(() => [G.S.nation.ach && G.S.nation.ach['lnd-beach'], G.S.nation.lnd]));
const sealedAb = await A.evaluate(() => (G.S.nation.conq || []).filter(e => e.w === '~abandoned'));
check('each hex sealed by the referee as a landing on an abandoned coast', sealedAb.length >= 1 && sealedAb.every(e => typeof e.s2 === 'string' && e.d), sealedAb);
check('the hexes are A\'s on A\'s map', await until(() => A.evaluate(cs => { const T = G.territory(), i = T.byId[G.myId()]; return cs.length > 0 && cs.every(c => T.owner[c] === i); }, sealedAb.map(e => e.c)), 15000));
check('and on B\'s map: the seal holds, no war needed', await until(() => B.evaluate(([a, cs]) => { const T = G.territory(), i = T.byId[a]; return i !== undefined && cs.length > 0 && cs.every(c => T.owner[c] === i); }, [ua, sealedAb.map(e => e.c)]), 30000));

/* 6 December 2026: each colony opens one more city to found, there or at home */
check('the colony opens one more city to found', await until(() => A.evaluate(([P0, m]) => { const x = eval(P0).cities(); return x.cols === 1 && x.max >= m + 1; }, [P, mc0.max]), 10000), [mc0, await A.evaluate(P0 => eval(P0).cities(), P)]);

/* a city in the colony opens a second */
await A.evaluate(c => { const n = G.clone(G.S.nation); n.cities.push({ id: 'cx' + Date.now().toString(36), c, nm: 'Corrowport', t: Date.now(), b: [] }); G.commit(n); }, col1.c);
check('a city in the colony opens the second', await until(() => A.evaluate(P0 => eval(P0).blocked(G.territory()) === '', P), 10000), await A.evaluate(P0 => eval(P0).blocked(G.territory()), P));

/* war with B, for conquest; a hostile landing at its coast */
await register(A, { old: true });
await A.evaluate(b => { const n = G.clone(G.S.nation); n.wars = { ...(n.wars || {}), [b]: { t: Date.now(), g: 'c' } }; G.commit(n); }, ub);
check('the war is saved', await until(async () => (await nationDoc(ua))?.rec?.wars?.[ub]?.g === 'c', 15000));
const hCells = () => A.evaluate(([P0, b]) => { const L = eval(P0), T = G.territory(); return [...L.targets(T)].filter(([, t]) => t.kind === 'h' && T.list[t.j].id === b).map(([x]) => x); }, [P, ub]);
check('A\'s page offers B\'s coast for a hostile landing', await until(async () => (await hCells()).length > 0, 20000));
const hAt = (await hCells())[0];
await A.evaluate(([P0, c]) => eval(P0).send(c), [P, hAt]);
const v2 = await A.evaluate(() => (G.S.nation.lnd || []).find(v => v.k === 'h'));
check('the referee takes the landing; A\'s boats sail, 12 to 24 hours away', !!v2 && v2.w === ub && v2.a - v2.s >= 12 * H && v2.a - v2.s <= 24 * H, [v2, await A.evaluate(() => G.S.lndMsg)]);
check('B sees it coming', await until(() => B.evaluate(P0 => eval(P0).threats(Date.now()).length === 1, P), 30000));
await nav(B, 'map');
check('on B\'s map panel, with beach defences to buy', await until(() => B.evaluate(() => /A landing is coming/.test((document.querySelector('.lnd-threat') || {}).textContent || '') && !!document.querySelector('[data-act="lnd-dig"][data-lv="1"]')), 10000));
/* once, in the map room's dock: the minified build renamed lndThreatCard, so the dock's lookup of the panel's own copy
   found nothing and the alert showed twice, in the dock and under This hex (test/hook-lookups.mjs) */
const lndWhere = () => B.evaluate(() => [...document.querySelectorAll('#map-panel .lnd-threat')].map(e => e.closest('.mpr-dock') ? 'dock' : 'panel'));
check('the alert shows once, in the map room\'s dock', await until(async () => (await lndWhere()).join() === 'dock', 10000), await lndWhere());
await B.screenshot({ path: OUT + '/landing-threat.png' }).catch(() => {});
await B.evaluate(id => { const n = G.clone(G.S.nation); n.stock = { food: 900, timber: 900, iron: 900, oil: 900, goods: 900 }; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); }, v2.id);
await B.evaluate(id => document.querySelector(`[data-act="lnd-dig"][data-id="${id}"][data-lv="1"]`).click(), v2.id);
check('B digs in: stakes and trenches, saved', await until(async () => (await nationDoc(ub))?.rec?.bdf?.[v2.id]?.lv === 1, 15000));

/* the boats come ashore: the hexes join A's frontier, and the battle counts B's beaches */
await A.evaluate(id => { const n = G.clone(G.S.nation), v = n.lnd.find(x => x.id === id); v.s = Date.now() - 13 * 3600000; v.a = Date.now() - 60000; G.commit(n); }, v2.id);
const odds = () => A.evaluate(([P0, c]) => { const L = eval(P0), T = G.territory(), fr = L.frontier(T); if (!fr.has(c)) return null; const od = L.battle(T, c, T.byId[G.myId()], T.owner[c], fr.get(c)); return { p: od.p, intel: od.intel.join(' ') }; }, [P, hAt]);
check('ashore: B\'s beach joins A\'s frontier, held behind stakes and trenches', await until(async () => /stakes and trenches/.test((await odds() || {}).intel || ''), 20000), await odds());
let won = null;
for (let i = 0; i < 6 && !(won && won.win); i++) won = await A.evaluate(async ([d, c]) => (await (await window.claude.use('referee')).battle({ d, c, p: 0.95 })), [ub, hAt]);
check('A takes the beach in battle (the referee rolls)', won && won.win && typeof won.s2 === 'string', won);
await A.evaluate(([d, c, s, s2, t]) => { const n = G.clone(G.S.nation); n.conq = (n.conq || []).concat({ c, t, d, s, s2 }); n.log.unshift({ t: Date.now(), k: 'conq', a: d, b: 'Bevmark', fx: '', c }); G.commit(n); }, [ub, hAt, won.s, won.s2, won.t]);
/* with the hex itself, before the landing is over and whatever becomes of the hex (VIT-7FFLR). The landing on the abandoned coast earned it
   already, so for this save alone that one is off the record */
await A.evaluate(id => { const n = G.clone(G.S.nation), v = n.lnd.find(x => x.id === id); const ab = v.ab; delete v.ab; if (n.tly) delete n.tly['lnd:ab']; delete n.ach['lnd-beach']; G.commit(n); window.__beach = (G.S.nation.ach || {})['lnd-beach'] > 0;
  const m = G.clone(G.S.nation); m.lnd.find(x => x.id === id).ab = ab; G.commit(m); }, v1.id);
check('the first hex taken earns Beachhead at once', await A.evaluate(id => window.__beach && G.S.nation.lnd.find(v => v.id === id).st === 'sea', v2.id), await A.evaluate(() => [G.S.nation.ach && G.S.nation.ach['lnd-beach'], G.S.nation.lnd]));
await until(() => A.evaluate(c => { const T = G.territory(); return T.owner[c] === T.byId[G.myId()]; }, hAt), 15000);
await A.evaluate(P0 => eval(P0).tick(Date.now()), P);
const beach = await until(() => A.evaluate(id => (G.S.nation.cln || []).find(c => c.id === id && c.hs === 1), v2.id), 15000) && await A.evaluate(id => (G.S.nation.cln || []).find(c => c.id === id), v2.id);
check('the beachhead becomes a Garrison colony', !!beach && beach.ty === 'g' && beach.c === hAt, beach);
check('and opens one more city as well: two colonies, two more', await until(() => A.evaluate(P0 => eval(P0).cities().cols === 2, P), 10000), await A.evaluate(P0 => eval(P0).cities(), P));
check('B\'s map shows the beach as A\'s', await until(() => B.evaluate(([a, c]) => { const T = G.territory(); return T.owner[c] === T.byId[a]; }, [ua, hAt]), 30000));
check('the landing counts twice towards the 28 hexes in any 21 hours', await A.evaluate(P0 => { const L = eval(P0), n = G.clone(G.S.nation), now = Date.now(), k0 = n.conq.filter(e => e && !e.n && e.t >= now - 21 * 36e5).length; for (let k = k0; k < 27; k++) n.conq.push({ c: 900000 + k, t: now - k * 1000, d: 'x' }); return /counts twice/.test(L.conqCap(n, now)); }, P));
/* a colony's type changed (30 November 2026): the beachhead made a Settlement from the Landing parties tool */
const colState = () => A.evaluate(([P0, b, id]) => {
  const L = eval(P0), T = G.territory(), mi = T.byId[G.myId()], bi = T.byId[b], fr = L.frontier(T), via = [];
  for (let c = 0; c < G.MAP.N; c++) { if (T.owner[c] !== bi || T.isCap[c]) continue; const K = L.sourceCol(T, mi, c); if (K && K.col.id === id) via.push(c); }
  const blk = L.colBlock(T, b), x = G.allNations().find(y => y.id === b);
  const geo = (L.geo(T, mi) || { cols: [] }).cols.map(K => ({ id: K.col.id, ty: K.col.ty, n: K.cells.length, j: K.joined, l: K.lost }));
  return { fr: [...fr.keys()].filter(c => T.owner[c] === bi), via, blk: blk ? blk.cells : [], box: L.warControls(x), col: (G.S.nation.cln || []).find(c => c.id === id), stock: G.WH.stockNow(G.S.nation), geo };
}, [P, ub, v2.id]);
const g0 = await colState(), only = g0.fr.filter(c => g0.via.includes(c) && !v2.cl.includes(c)); /* the landing's own hexes stay open for its day ashore */
check('a Garrison: the hexes of B it reaches are in A\'s frontier, none of them left out', g0.col.ty === 'g' && g0.blk.every(c => !g0.via.includes(c)), JSON.stringify({ fr: g0.fr, via: g0.via, blk: g0.blk, geo: g0.geo }));
await nav(A, 'map');
await A.evaluate(() => { G.S.mpMode = 'land'; G.S.mprView = ''; G.S.mprTab = 'hex'; G.render(); });
check('the Landing parties tool offers to change the beachhead\'s type', await until(() => A.evaluate(id => !!document.querySelector(`[data-act="lnd-rt"][data-id="${id}"]`), v2.id), 10000), JSON.stringify({ geo: g0.geo, panel: await A.evaluate(() => ((document.querySelector('.lnd-panel') || {}).textContent || 'no panel').slice(0, 400)) }));
await A.evaluate(id => document.querySelector(`[data-act="lnd-rt"][data-id="${id}"]`).click(), v2.id);
check('its form: the other two kinds, what each costs and keeps', await until(() => A.evaluate(() => { const f = document.getElementById('lnd-rt'); return !!f && !!f.querySelector('[data-lndrt][value="s"]') && !!f.querySelector('[data-lndrt][value="t"]') && !f.querySelector('[data-lndrt][value="g"]') && /Costs /.test(f.textContent) && /a day/.test(f.textContent); }), 10000));
await A.evaluate(() => { const r = document.querySelector('#lnd-rt [data-lndrt][value="s"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); });
check('Settlement chosen', await until(() => A.evaluate(() => !!document.querySelector('#lnd-rt [data-act="lnd-rt-go"][data-ty="s"]')), 5000));
await A.evaluate(() => document.querySelector('#lnd-rt [data-act="lnd-rt-go"]').click());
check('made a Settlement: saved, dated, paid in food and goods', await until(async () => { const c = ((await nationDoc(ua))?.rec?.cln || []).find(x => x.id === v2.id); return !!c && c.ty === 's' && c.rt > 0 && c.gw === undefined; }, 15000), await A.evaluate(() => G.S.lndMsg));
const s1 = await colState();
check('paid for by its size', s1.stock.food < g0.stock.food && s1.stock.goods < g0.stock.goods && Math.abs(s1.stock.iron - g0.stock.iron) < 5, JSON.stringify([g0.stock, s1.stock]));
check('the hexes only the beachhead reached leave A\'s frontier, and A\'s page knows why', only.length > 0 && only.every(c => !s1.fr.includes(c) && s1.blk.includes(c)), JSON.stringify({ only, fr: s1.fr, blk: s1.blk, geo: s1.geo }));
if (only.length && !s1.fr.length) check('B\'s war box names the Settlement instead of "none within reach"', /a Settlement colony, and your army attacks only from the homeland or a Garrison colony/.test(s1.box) && /data-act="lnd-rt"/.test(s1.box), s1.box);
check('This hex, on a hex only the Settlement reaches, says why', await A.evaluate(c => { G.S.mpMode = ''; G.S.mapCell = c; G.render(); const t = (document.querySelector('.lnd-blk') || {}).textContent || ''; return /Not from a Settlement/.test(t) && /cannot be attacked from there/.test(t); }, only[0]), await A.evaluate(() => ((document.querySelector('#map-panel') || {}).textContent || '').slice(0, 300)));
check('once a week: the form says when it may change again', await A.evaluate(id => { G.S.mapCell = null; G.S.mpMode = 'land'; G.S.lndRt = id; G.render(); const f = document.getElementById('lnd-rt'); return !!f && /at most once a week/.test(f.textContent) && !f.querySelector('[data-act="lnd-rt-go"]'); }, v2.id));

/* a week on: a Garrison again, whose troops take a day */
await A.evaluate(id => { const n = G.clone(G.S.nation), c = n.cln.find(x => x.id === id); c.rt = Date.now() - 8 * 864e5; G.commit(n); G.S.lndRt = id; G.S.lndRtTy = ''; G.render(); }, v2.id);
check('a week later the form offers a Garrison first', await until(() => A.evaluate(() => !!document.querySelector('#lnd-rt [data-lndrt][value="g"]:checked') && /troops take 24 hours/.test(document.getElementById('lnd-rt').textContent)), 5000));
await A.evaluate(() => document.querySelector('#lnd-rt [data-act="lnd-rt-go"][data-ty="g"]').click());
check('a Garrison again: its troops due a day after', await until(async () => { const c = ((await nationDoc(ua))?.rec?.cln || []).find(x => x.id === v2.id); return !!c && c.ty === 'g' && c.gw - c.rt === DAY; }, 15000));
const w1 = await colState();
check('while the troops are on their way, those hexes stay out of reach', only.every(c => !w1.fr.includes(c)) && w1.col.gw > Date.now(), JSON.stringify({ only, fr: w1.fr }));
check('the colony\'s row says when the troops arrive', await A.evaluate(() => /troops arrive/.test((document.querySelector('.lnd-list') || {}).textContent || '')));
if (only.length && !w1.fr.length) check('and B\'s war box says so', /a new Garrison: its troops arrive/.test(w1.box), w1.box);
await A.evaluate(id => { const n = G.clone(G.S.nation), c = n.cln.find(x => x.id === id), now = Date.now(); c.rt = now - 864e5 - 5000; c.gw = now - 5000; G.commit(n); }, v2.id);
const a1 = await colState();
check('the troops have come: the beachhead is a base again', only.every(c => a1.fr.includes(c) && !a1.blk.includes(c)), JSON.stringify({ only, fr: a1.fr, blk: a1.blk }));
/* the beachhead's land grown into an older Settlement's (29 December 2026, VIT-676Y9): one colony, the older's, but the
   Garrison's troops stay. The older colony's record is put on the same hex, which joins the two as a hex between them does */
await A.evaluate(id => { const n = G.clone(G.S.nation), c = n.cln.find(x => x.id === id); delete c.rt; delete c.gw; n.cln = [{ id: 'older', c: c.c, t: c.t - 20 * 864e5, ty: 's', h: c.h, d: c.d, nm: 'Old Landing' }].concat(n.cln); G.commit(n); G.S.mapCell = null; G.S.lndRt = null; G.S.mpMode = 'land'; G.render(); }, v2.id);
const j1 = await colState(), jo = j1.geo.find(K => K.id === 'older'), jb = j1.geo.find(K => K.id === v2.id);
check('joined to an older Settlement, the land is the Settlement\'s', !!jo && jo.n > 0 && !!jb && jb.l && jb.n === 0, JSON.stringify(j1.geo));
check('and the Garrison\'s troops still attack from it', only.length > 0 && only.every(c => j1.fr.includes(c) && !j1.blk.includes(c) && j1.via.includes(c)), JSON.stringify({ only, fr: j1.fr, blk: j1.blk, via: j1.via }));
check('its row says where its land went', await until(() => A.evaluate(() => /its land has joined Old Landing; your army attacks from all of it/.test((document.querySelector('.lnd-list') || {}).textContent || '')), 5000), await A.evaluate(() => ((document.querySelector('.lnd-list') || {}).textContent || 'no list').slice(0, 400)));
const pay = () => A.evaluate(P0 => { const L = eval(P0), T = G.territory(), mi = T.byId[G.myId()], K = L.geo(T, mi).cols.find(k => k.col.id === 'older'), E = L.econ(), li = [...document.querySelectorAll('.lnd-list .lnd-col')].find(e => /Old Landing<\/b>/.test(e.innerHTML)); return { up: L.upkeep(K), iron: E.up.iron[mi], oil: E.up.oil[mi], row: li ? li.textContent : '' }; }, P);
const p1 = await pay();
check('the Settlement pays its iron and oil, in the economy and on its row', p1.up.iron > 0 && p1.up.oil > 0 && Math.abs(p1.iron - p1.up.iron) < 1e-6 && Math.abs(p1.oil - p1.up.oil) < 1e-6 && /iron, [\d.]+ oil a day/.test(p1.row), JSON.stringify(p1));
await A.screenshot({ path: OUT + '/landing-a.png' }).catch(() => {});
await A.evaluate(id => document.querySelector(`.lnd-list [data-act="lnd-rt"][data-id="${id}"]`).click(), v2.id);
check('the Garrison\'s form offers to send its troops home', await until(() => A.evaluate(() => /Its troops go home: your army will no longer attack from this land, and Old Landing no longer pays/.test((document.getElementById('lnd-rt') || {}).textContent || '')), 10000), await A.evaluate(() => ((document.getElementById('lnd-rt') || {}).textContent || 'no form').slice(0, 500)));
await A.evaluate(() => { const f = document.getElementById('lnd-rt'); if (f) f.scrollIntoView({ block: 'center' }); }); await A.screenshot({ path: OUT + '/landing-home.png' }).catch(() => {});
await A.evaluate(() => document.querySelector('#lnd-rt [data-act="lnd-rt-go"]').click());
check('sent home: saved', await until(async () => { const c = ((await nationDoc(ua))?.rec?.cln || []).find(x => x.id === v2.id); return !!c && c.ty === 't'; }, 15000), await A.evaluate(() => G.S.lndMsg));
const h1 = await colState(), p2 = await pay();
check('no iron or oil any more, and no attacks from that land', !p2.up.iron && !p2.iron && !p2.oil && only.every(c => !h1.fr.includes(c)), JSON.stringify({ p2, fr: h1.fr }));
await finish();
