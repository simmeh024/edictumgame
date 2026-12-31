// Dormant decay (2026-11-29, game/edictum.html "dormant decay"; functions/fade-rules.js), between two players on the
// emulators, with the soft start's epoch moved back (EDICTUM_FADE_EPOCH for the referee, window.EDICTUM_FADE_EPOCH for the
// pages) so that a nation can fade today. F settles, claims a band of land and has a second city; N settles beside it and
// claims up to its border. F goes unplayed (its page closed, its record's save times moved back):
//   34 days: N's page shows F Neglected, its outer land lapsed and free; N, a neighbour, claims two lapsed hexes for one
//            credit, each marked with where it lapsed from; N takes over a hex F still holds through the referee ('~fade')
//            and N's war declaration is refused;
//   42 days: N's game asks the referee to let F's city break away, and it is a free city with a title, a flag and goodwill
//            towards F;
//   F comes back: its first save marks the return, then drops the lapsed land and the city, keeps the rest, and opens the
//            "While you were away" page; N's claims and take-over stand;
//   51 days: F sleeps, its cities gone with it, and a settlement on record from before gives N nothing.
// Run with: npm run test:dormant (CI's bash passes EDICTUM_FADE_EPOCH; locally in Git Bash, as the script does)
import { deflateRawSync } from 'node:zlib';
import { check as check0, finish, until, player, clearEmulators, sleep, nav, establish, open, restGet, fieldsText, FS_HOST, PROJECT } from './lib.mjs';
await clearEmulators();
/* details printed as JSON */
const check = (name, ok, d) => check0(name, ok, d && typeof d === 'object' ? JSON.stringify(d) : d);
const vp = { width: 1366, height: 900 }, DAY = 864e5;
const F = await player('fade-f', { vp }), N = await player('fade-n', { vp });
for (const p of [F, N]) await p.ctx.addInitScript(() => { window.EDICTUM_FADE_EPOCH = 1; });
const PF = 'window.EDICTUM_PROBE.FADE()';

/* found, then settle on a chosen hex (the game's own placement check decides) */
async function foundAt(p, name, args, spot) {
  if (typeof args === 'function' || typeof args === 'number') { spot = args; args = undefined; }
  await p.waitForSelector('#d-name'); await p.fill('#d-name', name); await p.click('#found-btn');
  await p.waitForSelector('.layout', { timeout: 15000 }); await sleep(500);
  /* the spot may wait for the region's records to arrive (-2) */
  if (typeof spot === 'function') { const f = spot; for (let k = 0; k < 40; k++) { spot = await p.evaluate(f, ...(args || [])); if (spot !== -2) break; await sleep(500); } }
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
/* a nation's last save moved back by ms: the record's own time, the document's and the server's (ts); its happiness and
   civil rights set to the middle, so its cities break away on day 35 (FADE.unrest) */
async function backdate(uid, ms, edit) {
  const r = await restGet('nations/' + uid), f = r.body.fields, rec = JSON.parse(fieldsText(f)), t = Date.now() - ms;
  /* every time in the record moves back by the same amount, as if it had been played that long ago: its founding,
     its claims and cities (a claim dated after the save that carries it would not count), its clocks */
  const shift = (Number(rec.updatedAt) || Date.now()) - t, now = Date.now();
  const move = v => { if (Array.isArray(v)) return v.map(move); if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = move(v[k]); return v; } return typeof v === 'number' && v > 1.7e12 && v < now + DAY ? v - shift : v; };
  move(rec); rec.updatedAt = t;
  /* played over more than three days, or it would sleep at thirty as a nation founded and left (FADE.played) */
  rec.founded = Math.min(Number(rec.founded) || t, t - 10 * DAY); rec.s = { ...(rec.s || {}), happy: 50, civil: 50 }; delete rec.fadeP; if (edit) edit(rec);
  const fields = { ts: { timestampValue: new Date(t).toISOString() }, updatedAt: f.updatedAt && 'doubleValue' in f.updatedAt ? { doubleValue: t } : { integerValue: String(t) } };
  if (f.z) fields.z = { bytesValue: deflateRawSync(Buffer.from(JSON.stringify(rec))).toString('base64') }; else fields.j = { stringValue: JSON.stringify(rec) };
  const mask = Object.keys(fields).map(k => 'updateMask.fieldPaths=' + k).join('&');
  const res = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/nations/${uid}?${mask}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
  return res.status;
}
/* claim hexes one at a time, as the map's claim does (credits and connection checked) */
const claimAll = (p, cells) => p.evaluate(cs => { let k = 0; for (const c of cs) if (window.EDICTUM_PROBE.FADE().writeClaims([c], '', false, false)) k++; return k; }, cells);

/* F: inland, with free land all round */
const uf = await open(F);
const capF = await foundAt(F, 'Fernholm', () => {
  const M = G.MAP, T = G.territory();
  for (let c = 0; c < M.N; c += 7) {
    if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] !== -1 || G.MD.pickProblem(c, T)) continue;
    const ring = G.MD.ringCells(c, 11);if (ring.length < 300 || ring.some(([x]) => M.T[x] < 2 || T.owner[x] !== -1)) continue;
    return c;
  }
  return -1;
});
await F.evaluate(() => { const n = G.clone(G.S.nation); n.lcb = 30; G.commit(n); });
/* a band of land to the east of F's capital, 3 to 7 hexes out, and a second city at its far end */
const bandF = await F.evaluate(() => {
  const M = G.MAP, T = G.territory(), me = T.byId[G.myId()], cap = T.list[me].cap, cx = M.cx[cap], out = [], seen = new Set();
  let front = []; for (let c = 0; c < M.N; c++) if (T.owner[c] === me) { seen.add(c); front.push(c); }
  while (front.length && out.length < 34) {
    const nx = [];
    for (const c of front) for (let d = 0; d < 6; d++) { const j = M.nbr[c * 6 + d]; if (j < 0 || seen.has(j) || M.T[j] < 2 || T.owner[j] !== -1) continue; seen.add(j);
      if (M.cx[j] < cx - 4 || G.MD.ringCells(cap, 8).every(([x]) => x !== j)) continue; out.push(j); nx.push(j); }
    front = nx;
  }
  return out;
});
const claimedF = await claimAll(F, bandF);
check('F claims a band of land round its capital', claimedF >= 24, { claimedF, band: bandF.length });
const cityF = await F.evaluate(cap => { const T = G.territory(), me = T.byId[G.myId()], n = G.clone(G.S.nation), far = n.claims.map(e => e.c).filter(c => T.owner[c] === me && window.EDICTUM_PROBE.FADE().hexDist(c, cap) >= 5).sort((a, b) => window.EDICTUM_PROBE.FADE().hexDist(b, cap) - window.EDICTUM_PROBE.FADE().hexDist(a, cap))[0];
  n.cities = (n.cities || []).concat({ id: 'c7', c: far, nm: 'Brindle', t: Date.now(), b: [] }); G.commit(n); return far; }, capF);
await until(() => F.evaluate(c => G.MD.cityState(G.territory()).byCell.has(c), cityF), 8000);
check('F has a second city, Brindle, far out', cityF >= 0 && await F.evaluate(c => G.MD.cityState(G.territory()).byCell.has(c), cityF));
await F.evaluate(() => G.PG.saveSoon()); await sleep(2500);

/* N: settled close by, then claims up to F's border */
const un = await open(N);
await foundAt(N, 'Nordmark', [cityF], city => {
  /* beside F's outer land, which lapses first, not its heartland: closest to F's land among spots far from its capital */
  const M = G.MAP, T = G.territory(), fi = T.list.findIndex(x => x.n.name === 'Fernholm'), fl = [], hd = window.EDICTUM_PROBE.FADE().hexDist;if (fi < 0) return -2;
  const capF = T.list[fi].cap;for (let c = 0; c < M.N; c++) if (T.owner[c] === fi && hd(c, capF) >= 5 && hd(c, city) >= 3) fl.push(c);
  let best = -1, bd = 99;
  for (let c = 0; c < M.N; c++) {
    if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] !== -1 || hd(c, capF) < 9) continue; let d = 99; for (const x of fl) { const h = hd(c, x); if (h < d) d = h; if (d < 3) break; }
    if (d < 3 || d > 8 || G.MD.pickProblem(c, T)) continue; if (d < bd) { bd = d; best = c; }
  }
  return best;
});
await N.evaluate(() => { const n = G.clone(G.S.nation); n.lcb = 30; G.commit(n); });
const touch = await N.evaluate(city => {
  const M = G.MAP; let k = 0;
  for (let step = 0; step < 14; step++) {
    const T = G.territory(), me = T.byId[G.myId()], fi = T.list.findIndex(x => x.n.name === 'Fernholm');
    const touches = () => { const capF = T.list[fi].cap; for (let c = 0; c < M.N; c++) if (T.owner[c] === me) for (let d = 0; d < 6; d++) { const j = M.nbr[c * 6 + d]; if (j >= 0 && T.owner[j] === fi && j !== city && window.EDICTUM_PROBE.FADE().hexDist(j, capF) >= 5) return true; } return false; };
    if (touches()) return { k, ok: true };
    /* the free frontier hex nearest F's land */
    const fl = [], capF = T.list[fi].cap, hd = window.EDICTUM_PROBE.FADE().hexDist; for (let c = 0; c < M.N; c++) if (T.owner[c] === fi && hd(c, capF) >= 5 && hd(c, city) >= 3) fl.push(c);
    const fr = [...G.MD.claimFrontier(T)].filter(c => M.T[c] >= 2).sort((a, b) => Math.min(...fl.map(x => window.EDICTUM_PROBE.FADE().hexDist(a, x))) - Math.min(...fl.map(x => window.EDICTUM_PROBE.FADE().hexDist(b, x))));
    if (!fr.length || !window.EDICTUM_PROBE.FADE().writeClaims([fr[0]], '', false, false)) return { k, ok: false };
    k++;
  }
  return { k, ok: false };
}, cityF);
check('N\'s land reaches F\'s border', touch.ok, touch);
await N.evaluate(() => G.PG.saveSoon()); await sleep(1500);

/* F goes quiet: its page closed, its last save thirty-four days back (Neglected from 25, Unrest from 35) */
const before = await N.evaluate(() => window.EDICTUM_PROBE.FADE().landCredits(G.S.nation));
await F.close();
check('F\'s record is moved back thirty-four days', (await backdate(uf, 34 * DAY)) === 200);
const neglected = await until(() => N.evaluate(id => { const X = window.EDICTUM_PROBE.FADE(), n = G.S.world[id]; return !!n && X.fadeStage(n) === 'neglect'; }, uf), 15000);
check('N sees F Neglected', neglected, neglected ? '' : await N.evaluate(id => { const X = window.EDICTUM_PROBE.FADE(), n = G.S.world[id], d = X && G.S && window.EDICTUM_PROBE; const c = n && X.fadeClock(n);
  return { inWorld: !!n, epoch: X.FADE.epoch, win: window.EDICTUM_FADE_EPOCH, upd: n && n.updatedAt, now: Date.now(), founded: n && n.founded, c: c && { d: c.d, real: c.real, dz: c.dz, drive: c.drive, held: c.held }, stage: n && X.fadeStage(n), hold: X.FH.u[id] || 0 }; }, uf));
const lap = await N.evaluate(id => {
  const X = window.EDICTUM_PROBE.FADE(), T = G.territory(), n = G.S.world[id], p = X.fadePlan(n, T.list[T.byId[id]].cap);
  const L = T.fade ? [...T.fade.lap].filter(([, v]) => v.id === id).map(([c]) => c) : [];
  return { k: p && p.k, M: p && p.M, n: L.length, free: L.every(c => T.owner[c] === -1), cap: T.list[T.byId[id]].cap, far: L.map(c => window.EDICTUM_PROBE.FADE().hexDist(c, T.list[T.byId[id]].cap)) };
}, uf);
check('F\'s outer land has lapsed, ten days\' worth, and is free', lap.k > 0 && lap.n === lap.k && lap.free && lap.k === Math.min(lap.M, Math.max(1, Math.ceil(lap.M * 0.015)) * 10), lap);
/* what the border looks like from N's side, for the record */
const border = await N.evaluate(id => {
  const X = window.EDICTUM_PROBE.FADE(), T = G.territory(), M = G.MAP, me = T.byId[G.myId()], fi = T.byId[id], L = T.fade ? T.fade.lap : new Map();
  let mine = 0, adjF = 0, adjL = 0; const adjLc = [];
  for (let c = 0; c < M.N; c++) { if (T.owner[c] !== me) continue; mine++; for (let d = 0; d < 6; d++) { const j = M.nbr[c * 6 + d]; if (j < 0) continue; if (T.owner[j] === fi) adjF++; const l = L.get(j); if (l && l.id === id && T.owner[j] === -1) { adjL++; adjLc.push(j); } } }
  const fr = G.MD.claimFrontier(T);
  return { mine, adjF, adjL, frontier: fr.size, lapsedOnFrontier: adjLc.filter(c => fr.has(c)).length, dibs: adjLc.map(c => !!X.fadeDibs(T, c)), nbr: X.fadeNbrs(T, id).has(me), credits: X.landCredits(G.S.nation) };
}, uf);
console.log('border', JSON.stringify(border));
/* N, a neighbour, claims two lapsed hexes: the second costs nothing */
const nml = await N.evaluate(id => {
  const T = G.territory(), L = new Set([...T.fade.lap].filter(([, v]) => v.id === id).map(([c]) => c)), fr = [...G.MD.claimFrontier(T)].filter(c => L.has(c));
  if (!fr.length) return { ok: false, why: 'no lapsed hex on N\'s frontier' };
  const c1 = fr[0], cr0 = window.EDICTUM_PROBE.FADE().landCredits(G.S.nation), pg0 = Number(G.S.nation.ppg) || 0; if (!window.EDICTUM_PROBE.FADE().writeClaims([c1], '', false, false)) return { ok: false, why: 'first claim refused: ' + G.S.mapMsg };
  const T2 = G.territory(), L2 = new Set([...T2.fade.lap].filter(([, v]) => v.id === id).map(([c]) => c)), fr2 = [...G.MD.claimFrontier(T2)].filter(c => L2.has(c) && c !== c1);
  if (!fr2.length) return { ok: false, why: 'no second lapsed hex' };
  const c2 = fr2[0]; if (!window.EDICTUM_PROBE.FADE().writeClaims([c2], '', false, false)) return { ok: false, why: 'second claim refused: ' + G.S.mapMsg };
  const T3 = G.territory(), me = T3.byId[G.myId()], cl = G.S.nation.claims.filter(e => e.c === c1 || e.c === c2);
  return { ok: true, c1, c2, spent: cr0 - window.EDICTUM_PROBE.FADE().landCredits(G.S.nation), held: T3.owner[c1] === me && T3.owner[c2] === me, lp: cl.map(e => e.lp), people: Math.round(((Number(G.S.nation.ppg) || 0) - pg0) * 1e4) / 1e4 };
}, uf);
check('N claims two hexes of no man\'s land for one credit, each marked with where it lapsed from, people coming with them', nml.ok && nml.spent === 1 && nml.held && nml.lp.every(x => x === uf) && nml.people > 0, nml);
/* N takes over a hex F still holds, beside N's land, through the referee */
const take = await N.evaluate(async ([id, city]) => {
  const X = window.EDICTUM_PROBE.FADE(), T = G.territory(), me = T.byId[G.myId()], fi = T.byId[id];
  const cand = []; for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === fi && c !== city && !X.fadeTakeWhy(T, c)) cand.push(c);
  if (!cand.length) return { ok: false, why: 'nothing to take: ' + (() => { for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === fi && c !== city) return X.fadeTakeWhy(T, c); return 'no hex'; })() };
  const c = cand[0], cr0 = window.EDICTUM_PROBE.FADE().landCredits(G.S.nation); await X.fadeTake(c);
  const T2 = G.territory(), e = (G.S.nation.conq || []).find(q => q.c === c);
  return { ok: true, c, mine: T2.owner[c] === me, w: e && e.w, sealed: !!(e && (e.s2 || e.ok === 1)), spent: cr0 - window.EDICTUM_PROBE.FADE().landCredits(G.S.nation), msg: X.UI.msg };
}, [uf, cityF]);
check('N takes over a hex F still holds, sealed by the referee as ~fade, for a land credit', take.ok && take.mine && take.w === '~fade' && take.sealed && take.spent === 1, take);
const war = await N.evaluate(id => { window.EDICTUM_PROBE.FADE().declareWar(id); return !!(G.S.nation.wars && G.S.nation.wars[id]); }, uf);
check('nobody may declare war on a neglected nation', !war);
await nav(N, 'region'); await sleep(400);
const office = await N.evaluate(() => !!document.querySelector('.fade-office') && /Fernholm/.test(document.querySelector('.fade-office').textContent));
check('the Region page\'s Land office lists F', office);
await nav(N, 'map');

/* 42 days: a city breaks away */
check('F\'s record is moved back forty-two days', (await backdate(uf, 42 * DAY)) === 200);
await until(() => N.evaluate(id => window.EDICTUM_PROBE.FADE().fadeStage(G.S.world[id]) === 'unrest', uf), 15000);
await N.evaluate(() => window.EDICTUM_PROBE.FADE().tickNow());
const rv = await N.evaluate(async ([id, city]) => {
  for (let i = 0; i < 40; i++) { const d = window.EDICTUM_PROBE.FADE().fc().find(x => x.from === id && x.k === 'revolt'); if (d) { const T = G.territory(); return { ok: true, c: d.c, city: d.c === city, ti: d.ti, fl: !!d.fl, gw: d.gw[id], free: T.owner[d.c] === -1 }; } await new Promise(r => setTimeout(r, 500)); }
  return { ok: false };
}, [uf, cityF]);
check('F\'s city breaks away as a free city, with a title, a flag and goodwill towards F', rv.ok && rv.city && /of$/.test(rv.ti || '') && rv.fl && rv.gw === 30 && rv.free, rv);

/* F comes back */
/* its own browser kept the copy from before its save times were moved back: as a returning player's would hold its last save */
await F.ctx.addInitScript(() => { try { localStorage.removeItem('statehood.nation.v1'); } catch (e) {} });
/* and what the page's first list of free cities holds, the moment it counts as read */
await F.ctx.addInitScript(id => { const t0 = Date.now(), h = setInterval(() => { try { const X = window.EDICTUM_PROBE.FADE(), n = X.fc().filter(x => x.from === id && x.k === 'revolt').length, L = window.fcFirst || (window.fcFirst = {}); if (!X.fcReady()) return; if (!('n' in L)) Object.assign(L, { ms: Date.now() - t0, n }); if (n) { L.seen = Date.now() - t0; clearInterval(h); } } catch (e) {} }, 5); }, uf);
const F2 = await F.ctx.newPage(); await open(F2);
/* the first save after coming back (any action; a visit alone saves within the minute) */
await until(() => F2.evaluate(() => !!G.S.nation && !!G.S.nation.name), 15000);
/* its page's own list of free cities as it can be when it opens: the copy its browser kept, from before the city broke
   away. The city leaves the record all the same, for the server is asked (31 December 2026: it stayed) */
const fcSeen = () => F2.evaluate(id => window.EDICTUM_PROBE.FADE().fc().filter(x => x.from === id && x.k === 'revolt').length, uf);
await until(async () => await fcSeen() === 1, 20000);
await F2.evaluate(id => { for (const x of window.EDICTUM_PROBE.FADE().fc()) if (x.from === id && x.k === 'revolt') x.k = 'break'; }, uf);
check('F\'s page has an old list, without its lost city', await fcSeen() === 0, { first: await F2.evaluate(() => window.fcFirst) });
await F2.evaluate(() => { const n = G.clone(G.S.nation); n.motto = 'Back at the desk'; window.EDICTUM_PROBE.FADE().commit(n); });
const marked = await F2.evaluate(() => !!G.S.nation.fadeP || (Array.isArray(G.S.nation.fade) && G.S.nation.fade.length > 0));
check("F’s first save marks its return", marked, marked ? '' : await F2.evaluate(() => { const X = window.EDICTUM_PROBE.FADE(), n = G.S.nation; return { mode: G.S.mode, has: !!n, upd: n && n.updatedAt, now: Date.now(), stage: n && X.fadeStage(n), clock: n && X.fadeClock(n), fadeP: n && n.fadeP, epoch: X.FADE.epoch, uid: G.S.uid }; }));
const back = await until(() => F2.evaluate(() => !!G.S.nation && Array.isArray(G.S.nation.fade) && G.S.nation.fade.length > 0 && !G.S.nation.fadeP), 30000);
if (back) await until(() => F2.evaluate(() => G.S.view === 'fadeback'), 5000);
const fb = !back ? { back, fadeP: await F2.evaluate(() => G.S.nation.fadeP || null) } : await F2.evaluate(([city, c1, c2, tk]) => {
  const n = G.S.nation, e = n.fade[n.fade.length - 1], T = G.territory(), me = T.byId[G.myId()];
  return { h: e.h.length, r: e.r, gone: !n.cities.some(c => c.c === city), claims: n.claims.length, lapsedGone: e.h.every(c => !n.claims.some(q => q.c === c)), view: G.S.view,
    nHolds: [c1, c2, tk].map(c => T.owner[c] !== me && T.owner[c] >= 0), page: !!document.querySelector('.fade-back') };
}, [cityF, nml.c1, nml.c2, take.c]);
check('F comes back: the lapsed land and the city leave its record, the rest stays, and the page says what happened', back && fb.h === Math.min(lap.M, Math.max(1, Math.ceil(lap.M * 0.015)) * 18) && fb.r === 1 && fb.gone && fb.lapsedGone && fb.claims > 0 && fb.nHolds.every(Boolean) && fb.view === 'fadeback' && fb.page, fb);
await F2.evaluate(() => G.PG.saveSoon()); await sleep(2500);
const nAfter = await until(() => N.evaluate(([id, c1, c2, tk]) => { const T = G.territory(), me = T.byId[G.myId()], X = window.EDICTUM_PROBE.FADE(); return X.fadeStage(G.S.world[id]) === 'active' && [c1, c2, tk].every(c => T.owner[c] === me); }, [uf, nml.c1, nml.c2, take.c]), 15000);
check('N\'s claims and its take-over stand once F is back', nAfter);
const credits = await N.evaluate(() => window.EDICTUM_PROBE.FADE().landCredits(G.S.nation));
check('N\'s half price stands too: the two hexes still cost one credit', credits === before - 1 - 1, { before, credits });

/* F's record still names a city on the hex N took over, as that of a nation that never saved after losing one does */
await F2.close();
check('F\'s record names a city on the hex N took over', (await backdate(uf, 0, rec => { rec.cities = [...(rec.cities || []), { id: 'cw', c: take.c, nm: 'Wold', t: rec.updatedAt - 36e5, b: [] }]; })) === 200);

/* 51 days: F sleeps, and its cities go with it (until 31 December 2026 they stayed as settlements). Such a settlement, on
   record from before, stands on the hex N took over */
await F2.close();
const fLand = await N.evaluate(id => { const T = G.territory(), fi = T.byId[id], o = []; for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === fi && !T.isCap[c]) o.push(c); return { cells: o, founded: G.S.world[id].founded || 0 }; }, uf);
/* and one of its hexes was sold to N an hour before its last save: on F's own record, as every hand-over is */
const soldHex = fLand.cells[fLand.cells.length - 1];
check('F\'s record is moved back fifty-one days', (await backdate(uf, 51 * DAY, rec => { rec.bx = [...(rec.bx || []), { c: soldHex, t: rec.updatedAt - 36e5, to: un, fr: uf }]; })) === 200);
await until(() => N.evaluate(id => !G.S.world[id], uf), 15000);
const REST = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`, region = await N.evaluate(id => window.EDICTUM_PROBE.FADE().fc().find(x => x.from === id).reg, uf), S = v => ({ stringValue: v }), I = v => ({ integerValue: String(v) });
const had = await N.evaluate(() => (G.S.nation.cities || []).length);
const old = await fetch(`${REST}/freeCities/${region}_${take.c}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: {
  reg: S(region), c: I(take.c), nm: S('Wold'), n0: S('Wold'), f: S(uf), fn: S('F'), pop: { doubleValue: 9 }, at: I(Date.now()), t: I(Date.now() - DAY), k: S('left'), st: S('settle'), by: S(''), bt: I(0), from: S(uf), sl: I(1) } }) });
check('a settlement from before is put on record', old.status === 200, { status: old.status });
await N.evaluate(() => window.EDICTUM_PROBE.FADE().tickNow());await sleep(9000);
const left = (await (await fetch(REST + '/freeCities?pageSize=300', { headers: { authorization: 'Bearer owner' } })).json()).documents.filter(d => d.fields.from.stringValue === uf && d.fields.k.stringValue === 'left').map(d => [+d.fields.c.integerValue, d.fields.st.stringValue]);
check('F sleeps, and leaves no city behind', '' + left === take.c + ',settle', { left });
const sold = await until(() => N.evaluate(c => { const T = G.territory(); return T.owner[c] === T.byId[G.myId()] && T.occ[c] === 0; }, soldHex), 15000);
check('land F had sold to N stays N\'s when F sleeps', sold, { soldHex });
/* land N had won from F in a war before then stays N's, as land taken in war (30 Dec 2026: it went blank). The conquest is
   put in N's record as this page holds it, not saved, and read at once, before its seal is looked at */
const won = await N.evaluate(([id, land]) => {
  const n = G.S.nation, me = G.myId(), at = land.founded + 6e4, free = c => { const T = G.territory(); return T.owner[c] < 0; }, L = land.cells.filter(free), c = L[0], other = L[1];
  if (c == null) return { why: 'F had no land left', cells: land.cells.length };
  const has = conq => { G.S.nation = { ...n, conq: [...(n.conq || []), ...conq], wh: [...(n.wh || []), { w: id, a: at - 1000, b: at + 36e5 }] }; try { const T = G.territory(); return [c, other].map(x => T.owner[x] === T.byId[me] ? 1 + T.occ[x] : 0); } finally { G.S.nation = n; } };
  return { asleep: !G.S.world[id], none: has([]), won: has([{ c, t: at, d: id, w: id, s2: 'x' }]), late: has([{ c, t: at + 72e5, d: id, w: id, s2: 'x' }]) };
}, [uf, fLand]);
check('land won from F in war stays N\'s when F sleeps, and no other land of F\'s does', won.asleep && '' + won.none === '0,0' && '' + won.won === '2,0' && '' + won.late === '0,0', won);
/* the hex N took over is N's land and nothing more: the settlement there is on no map, and joins nobody */
const wold = await N.evaluate(([c, id]) => { const n = G.S.nation, T = G.territory(); return { mine: T.owner[c] === T.byId[G.myId()], city: G.MD.cityState(T).byCell.has(c), seen: window.EDICTUM_PROBE.FADE().fc().some(x => x.c === c || x.from === id && x.k === 'left'), n: (n.cities || []).length, log: (n.log || []).some(l => l.k === 'ppheld' || l.k === 'ppsettle') }; }, [take.c, uf]);
check('a settlement on N\'s land is no city of N\'s, nor on the map', wold.mine && !wold.city && !wold.seen && wold.n === had && !wold.log, { ...wold, had });
await finish();
