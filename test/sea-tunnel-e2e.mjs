// Sea tunnels (game/edictum.html, MP_TYPES.tunnel and the joint ventures' 'tunnel'; functions/venture-rules.js): a nation
// bores one under at most six hexes of water between two hexes of its own land, at a high price a hex, from the map's
// Transport networks or a city's Defence & roads; with another nation, as a joint venture, one runs under at most ten
// hexes of water from a shore of one to land of the other, so the two need not share a border, and each side pays more
// than for the longest tunnel of its own.
//   npm run test:sea-tunnel
import { player, open, found, until, check, finish, text, nav, restListAdmin, clearEmulators, sleep, register, establish, errors, OUT, FS_HOST, PROJECT } from './lib.mjs';
import path from 'node:path';
await clearEmulators();

const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const stock = p => p.evaluate(() => { const st = G.WH.stockNow(G.S.nation, Date.now()); return Object.fromEntries(['food', 'timber', 'iron', 'oil', 'goods'].map(r => [r, Math.floor((st[r] || 0) + 1e-6)])); });
const stockRank = p => p.evaluate(() => { const n=G.S.nation, st=G.WH.stockNow(n, Date.now()); return { amounts:Object.fromEntries(['food','timber','iron','oil','goods'].map(r=>[r,Math.floor((st[r]||0)+1e-6)])), rank:G.achRankCredits(n) }; });
/* Each 10 rank credits represents a rank paying 15 iron and 15 goods. Several
   ranks can arrive during an action, and a full stockpile may cap the payout. */
const rankAllowance = (before, after) => Math.max(0, after - before) / 10 * 15;
const setStock = (p, st) => p.evaluate(st => { const n = G.clone(G.S.nation); n.stock = st; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.render(); }, st);
const FULL = { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 };
const ventures = async () => (await restListAdmin('ventures')).map(d => ({ id: d.id, st: d.fields.st?.stringValue, k: d.fields.k?.stringValue, a: d.fields.a?.stringValue, b: d.fields.b?.stringValue, n: (d.fields.path?.arrayValue?.values || []).length }));
async function adminPatch(doc, data) {
  const fields = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, { integerValue: String(v) }]));
  const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${doc}?` + Object.keys(data).map(k => 'updateMask.fieldPaths=' + k).join('&'), { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error('admin write ' + doc + ': ' + r.status + ' ' + await r.text());
}
const tab = async p => { await nav(p, 'diplomacy'); await p.click('#dp-tab-ventures'); await sleep(250); };

const A = await player('tunneller', { vp: { width: 1280, height: 950 } });
const uidA = await open(A);
await found(A, 'Tunnelia', { newPlayer: true });

/* the ground: a coast with free land across a strait two to five hexes of water wide (for a tunnel of A's own), and further
   free land seven or more hexes off but under at most eight hexes of water (where B settles, for one built together).
   Listed in one go; the game's own placement check runs once per call, as in sea-links-e2e */
const cands = await A.evaluate(() => {
  const M = G.MAP, T = G.territory(), hd = G.JV().hexDist, out = [], size = new Map();
  for (let c = 0; c < M.N; c++) { const k = M.comp[c]; if (k >= 0) size.set(k, (size.get(k) || 0) + 1); }
  const wet = c => { for (let d = 0; d < 6; d++) { const v = M.nbr[c * 6 + d]; if (v >= 0 && M.T[v] < 2) return true; } return false; };
  const free = c => M.T[c] >= 2 && T.owner[c] === -1;
  const across = (c, R) => { const got = new Map(), seen = new Set([c]); let fr = [c];
    for (let w = 0; w <= R && fr.length; w++) { const nx = [];
      for (const x of fr) for (let d = 0; d < 6; d++) { const v = M.nbr[x * 6 + d]; if (v < 0 || seen.has(v)) continue; seen.add(v);
        if (M.T[v] >= 2) { if (w > 0) got.set(v, w); continue; } if (w < R) nx.push(v); }
      fr = nx; }
    return got; };
  for (let c = 0; c < M.N && out.length < 300; c++) {
    if (!free(c) || !wet(c) || (size.get(M.comp[c]) || 0) < 40) continue;
    const got = across(c, 8), fs = [], bs = [];
    for (const [v, w] of got) { if (!free(v)) continue; const d = hd(c, v);
      if (w >= 2 && w <= 5 && d >= 4) fs.push([v, w]); else if (d >= 8 && w <= 7 && (size.get(M.comp[v]) || 0) >= 20) bs.push(v); }
    if (!fs.length || !bs.length) continue;
    fs.sort((a, b) => a[1] - b[1]);
    out.push({ c, f: fs[0][0], w: fs[0][1], bs: bs.slice(0, 40) });
  }
  return out;
});
let spot = null;
for (const s of cands) { if (!(await A.evaluate(m => G.MD.pickProblem(m, G.territory()), s.c))) { spot = s; break; } }
check('the map has a coast with free land across a strait', !!spot, `${cands.length} candidates`);
await nav(A, 'map');
await A.evaluate(c => { G.S.mapPick = c; G.render(); }, spot.c); await sleep(300);
await A.click('[data-act="settle"]');
check('the capital stands on the coast', await until(() => A.evaluate(c => { const T = G.territory(); return T.list[T.byId[G.myId()]]?.cap === c; }, spot.c), 10000));
await establish(A);

/* the far shore, A's own (claimed outright, as sea-links-e2e claims its island) */
const held = await A.evaluate(f => { const now = Date.now(), n = G.clone(G.S.nation); n.claims = (n.claims || []).concat({ c: f, t: now - 1000 }); n.lcb = (n.lcb || 0) + 5; G.commit(n); G.render();
  const T = G.territory(); return T.owner[f] === T.byId[G.myId()]; }, spot.f);
check('the far shore is held', held);

/* a tunnel of A's own, from the map's Transport networks */
await setStock(A, FULL);
const s0 = await stock(A);
await nav(A, 'map');
await A.click('.mp-map-toolbar [data-v="transport"]'); await sleep(200);
await A.selectOption('#mp-net-kind', 'tunnel'); await sleep(200);
check('only shores are offered as a tunnel’s origin', await A.evaluate(() => [...document.querySelectorAll('#mp-net-from option')].filter(o => o.value).every(o => { const c = +o.value, M = G.MAP; for (let d = 0; d < 6; d++) { const v = M.nbr[c * 6 + d]; if (v >= 0 && M.T[v] < 2) return true; } return false; })));
await A.selectOption('#mp-net-from', String(spot.c)); await sleep(200);
await A.selectOption('#mp-net-to', String(spot.f)); await sleep(300);
const pv = await A.evaluate(([a, b]) => { const p = G.MD.mpRoutePreview(G.territory(), 'tunnel', a, b); return p.why ? { why: p.why } : { steps: p.steps, cost: p.cost, ms: p.ms, path: p.path }; }, [spot.c, spot.f]);
check('the route is found under the water', pv.steps === spot.w + 1, JSON.stringify(pv));
check('it costs a great deal for every hex', pv.cost && pv.cost.iron === 50 * pv.steps && pv.cost.goods === 30 * pv.steps && pv.cost.oil === 15 * pv.steps && pv.cost.timber === 20 * pv.steps, JSON.stringify(pv.cost));
const panel = await A.evaluate(() => (document.querySelector('.mp-tool') || {}).textContent || '');
check('the transport panel offers it and shows the price', /Sea tunnel/.test(panel) && /sea tunnels run under up to 6 hexes of water/.test(panel) && new RegExp(`${pv.steps} steps`).test(panel), panel.slice(0, 400));
await A.click('[data-act="mp-net-build"]'); await sleep(300);
const built = await A.evaluate(() => (G.S.nation.infra || []).find(r => r.k === 'tunnel'));
check('boring starts', !!built && built.a === spot.c && built.b === spot.f && built.d - built.t === pv.ms, JSON.stringify(built));
const s1 = await stock(A);
check('the materials left the stockpile', s0.iron - s1.iron >= pv.cost.iron - 2 && s0.oil - s1.oil >= pv.cost.oil - 2, JSON.stringify({ s0, s1 }));
/* finished: the capital at one end gains the most of any connection, and counts as on a road */
await A.evaluate(() => { const now = Date.now(), n = G.clone(G.S.nation); n.infra = n.infra.map(r => r.k === 'tunnel' ? { ...r, t: now - 3 * 86400000, d: now - 1000 } : r); G.commit(n); G.render(); });
const bonus = await A.evaluate(c => { const ct = G.MD.cityState(G.territory()).byCell.get(c); return ct && ct.transportBonus; }, spot.c);
check('finished, the city at its end gains 12%', bonus === 0.12, String(bonus));
check('Light at the End is earned', await until(() => A.evaluate(() => !!(G.S.nation.ach || {})['tr-tunnel']), 15000));
await nav(A, 'map');
await A.evaluate(p => { G.MD.centerMain(p[Math.floor(p.length / 2)], 14); G.render(); }, pv.path); await sleep(800);
await A.locator('canvas[data-map="main"]').screenshot({ path: path.join(OUT, 'sea-tunnel-map.png') });
check('the map draws it without an error', !errors.length, JSON.stringify(errors));
/* the city page's Defence & roads lists sea tunnels */
await A.evaluate(() => { G.S.mpMode = ''; G.render(); });
await nav(A, 'cities');
const cid = await A.evaluate(() => { const id = G.S.nation.cities[0].id; G.S.cxv = 'city'; G.S.cxSel = id; G.render(); return id; });
await A.click(`#city-${cid} [data-act="cx-tab"][data-k="def"]`); await sleep(250);
const def = await text(A, `#city-${cid} .cx-body`);
check('the city page explains sea tunnels and lists this one', /Sea tunnels/.test(def) && /under at most 6 hexes/.test(def) && /Sea tunnel to/.test(def), def.slice(-900));

/* B settles across the water: no shared border, but within reach of a tunnel built together */
const B = await player('borer', { vp: { width: 1280, height: 950 } });
const uidB = await open(B);
await found(B, 'Farshore', { newPlayer: true });
await until(() => B.evaluate(id => G.allNations().some(x => x.id === id), uidA), 30000);
let bc = -1;
for (const c of spot.bs) { if (!(await B.evaluate(m => G.MD.pickProblem(m, G.territory()), c))) { bc = c; break; } }
check('there is room to settle across the water', bc >= 0, JSON.stringify(spot.bs.slice(0, 8)));
await nav(B, 'map');
await B.evaluate(c => { G.S.mapPick = c; G.render(); }, bc); await sleep(300);
await B.click('[data-act="settle"]');
check('B settles', await until(() => B.evaluate(c => { const T = G.territory(); return T.list[T.byId[G.myId()]]?.cap === c; }, bc), 10000));
await establish(B);
const seen = await until(() => A.evaluate(([id, c]) => { const T = G.territory(), o = T.owner[c]; return o >= 0 && T.list[o].id === id; }, [uidB, bc]), 30000);
check('A sees B’s land', !!seen);
const rel = await A.evaluate(id => { const T = G.territory(), me = T.byId[G.myId()], j = T.byId[id];
  return { border: [...G.JV().bordersOf(T, me)].includes(j), partner: G.JV().jvPartners(T).some(x => x.id === id), nb: G.JV().jvNeighbours(T).some(x => x.id === id), site: G.JV().jvTunnelSite(T, me, j) }; }, uidB);
check('the two share no border, yet B is a partner across the water', !rel.border && !rel.nb && rel.partner, JSON.stringify(rel));
check('the tunnel’s route is found, under at most 10 hexes of water', !!rel.site.path && rel.site.path.length >= 3 && rel.site.path.length <= 12, JSON.stringify(rel.site));

/* A proposes it; only a sea tunnel can be chosen for a nation across the water */
await register(A, { old: true });
await setStock(A, FULL);
await tab(A); await A.selectOption('#jv-to', uidB); await sleep(300);
check('B is listed as across the water', /Farshore[^<]*across the water/.test(await A.$eval('#jv-to', s => s.selectedOptions[0].textContent)));
check('the sea tunnel is chosen, and the land kinds are closed', await A.$eval('input[name="jv-k"][value="tunnel"]', i => i.checked) && await A.$eval('input[name="jv-k"][value="road"]', i => i.disabled));
const site = await text(A, '.jv-site');
check('the route is described', /^Under \d+ hex(es)? of water, from .+ to .+ in Farshore\.$/.test(site), site);
check('each side’s half and what it gives are shown', /380\s*iron/.test(await text(A, '#dp-p-ventures .dpt-kind.on')) && /\+20 goods and \+8 iron a day for each side in tolls/.test(await text(A, '#dp-p-ventures .dpt-kind.on')), await text(A, '#dp-p-ventures .dpt-kind.on'));
await A.screenshot({ path: path.join(OUT, 'sea-tunnel-propose.png') });
const { amounts:a0, rank:ar0 } = await stockRank(A);
await A.click('[data-act="jv-offer"]');
const filed = await until(async () => (await ventures()).find(v => v.a === uidA && v.b === uidB), 30000);
check('it is filed as an offer to B', filed && filed.st === 'offered' && filed.k === 'tunnel' && filed.n === rel.site.path.length, JSON.stringify({ filed, msg: await A.evaluate(() => G.JV().JV.msg) }));
const { amounts:a1, rank:ar1 } = await stockRank(A);
check('A’s half left the stockpile', a0.iron - a1.iron >= 380 - rankAllowance(ar0, ar1) - 1 && a0.oil - a1.oil >= 118 && a0.timber - a1.timber >= 198, JSON.stringify({ a0, a1, ar0, ar1 }));

/* B accepts with its own half */
await register(B, { old: true });
await setStock(B, FULL);
check('B sees the offer', await until(() => B.evaluate(() => G.JV().jvIncoming().length === 1), 20000));
await tab(B);
check('with the sea tunnel and its cost', /Sea tunnel/.test(await text(B, '#dp-p-ventures')) && /Accept and pay my half/.test(await text(B, '#dp-p-ventures')));
const { amounts:b0, rank:br0 } = await stockRank(B);
await B.click(`[data-act="jv-yes"][data-id="${filed.id}"]`);
check('accepted, it is being bored', await until(async () => (await ventures()).find(v => v.id === filed.id)?.st === 'active', 30000));
const { amounts:b1, rank:br1 } = await stockRank(B), bRankBonus = rankAllowance(br0, br1);
check('B’s half left the stockpile', b0.iron - b1.iron >= 380 - bRankBonus - 1 && b0.goods - b1.goods >= 250 - bRankBonus - 1 && b0.oil - b1.oil >= 118, JSON.stringify({ b0, b1, br0, br1 }));
check('built in 48 hours', await until(() => A.evaluate(id => { const V = G.JV().JV.docs.get(id); return !!V && V.d - V.at === 48 * 3600e3; }, filed.id), 20000));

/* open: tolls a day for both, and deals flowing 8% more */
/* the tolls are added to what the nation makes (its cities' agg.add, as a toll bridge's are); the stockpile's rate a day
   shows less of them where the nation's deals were short of that resource and now deliver more */
const made = () => A.evaluate(() => { const T = G.territory(), a = G.MD.cityState(T).agg[T.byId[G.myId()]]; return { goods: a.add.goods, iron: a.add.iron }; });
const m0 = await made(), r0 = await A.evaluate(() => G.MD.stockRates(G.S.nation));
await adminPatch('ventures/' + filed.id, { d: Date.now() - 1000 });
check('once bored it is open', await until(() => A.evaluate(id => { const V = G.JV().JV.docs.get(id); return !!V && G.JV().jvState(V, G.territory(), Date.now()) === 'open'; }, filed.id), 20000));
const m1 = await until(async () => { const m = await made(); return m.goods - m0.goods >= 20 - 1e-6 ? m : null; }, 15000);
check('A makes the tolls: 20 goods and 8 iron more a day', !!m1 && m1.goods - m0.goods >= 20 - 1e-6 && m1.iron - m0.iron >= 8 - 1e-6, JSON.stringify({ m0, m1 }));
const r1 = await until(async () => { const r = await A.evaluate(() => G.MD.stockRates(G.S.nation)); return r.goods - r0.goods >= 10 && r.iron > r0.iron ? r : null; }, 20000);
check('and its stockpile grows faster', !!r1, JSON.stringify({ r0, r1: await A.evaluate(() => G.MD.stockRates(G.S.nation)) }));
check('deals between the two flow 8% more', await A.evaluate(id => Math.abs(G.JV().jvFlow(G.myId(), id, G.territory()) - 1.08) < 1e-9, uidB));
await tab(A);
check('the tab says it is open and what it gives', /Open: \+20 goods and \+8 iron a day for each side in tolls/.test(await text(A, '#dp-p-ventures')));
check('Under the Strait is earned', await until(() => A.evaluate(() => !!(G.S.nation.ach || {})['dip-jvtun']), 20000));
await nav(A, 'map');
await A.evaluate(p => { G.MD.centerMain(p[Math.floor(p.length / 2)], 12); G.render(); }, rel.site.path); await sleep(800);
await A.locator('canvas[data-map="main"]').screenshot({ path: path.join(OUT, 'sea-tunnel-venture.png') });
check('the map draws the venture without an error', !errors.length, JSON.stringify(errors));

await finish();
