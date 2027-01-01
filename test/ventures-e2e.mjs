// Joint ventures (game/edictum.html, "joint ventures"; functions/ventures.js): a border road, a border railway or a toll
// bridge that two neighbours build together, each paying its half. On the Diplomacy page's Ventures tab a Registered
// Nation picks a nation it shares a border with and what to build; the game finds the route, takes its half from the
// stockpile, and the server files it: a computer nation answers at once by its affinity. Built, it gives both sides
// more output in the cities at its ends and draws on the map; ending it takes notice and costs goodwill. A half the
// server refuses for good comes back; an offer from another player is accepted with this nation's own half.
//   npm run test:ventures
import { player, open, found, until, check, finish, text, nav, restListAdmin, clearEmulators, sleep, register, establish, errors, OUT, FS_HOST, PROJECT, dpTab } from './lib.mjs';
import path from 'node:path';
await clearEmulators();

const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const stock = p => p.evaluate(() => { const st = G.WH.stockNow(G.S.nation, Date.now()); return Object.fromEntries(['food', 'timber', 'iron', 'oil', 'goods'].map(r => [r, Math.floor((st[r] || 0) + 1e-6)])); });
const setStock = (p, st) => p.evaluate(st => { const n = G.clone(G.S.nation); n.stock = st; n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.render(); }, st);
const ventures = async () => (await restListAdmin('ventures')).map(d => ({ id: d.id, st: d.fields.st?.stringValue, k: d.fields.k?.stringValue, a: d.fields.a?.stringValue, b: d.fields.b?.stringValue, npc: !!d.fields.npc?.booleanValue }));
/* written past the rules, as the server would (the Firestore emulator takes "Bearer owner" as an admin) */
const val = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } };
async function adminWrite(doc, data, mask) {
  const q = mask ? '?' + Object.keys(data).map(k => 'updateMask.fieldPaths=' + k).join('&') : '';
  const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${doc}${q}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, val(v)])) }) });
  if (!r.ok) throw new Error('admin write ' + doc + ': ' + r.status + ' ' + await r.text());
}
/* a venture as the server keeps it, every field read back from the REST form */
const unval = v => v.stringValue !== undefined ? v.stringValue : v.integerValue !== undefined ? Number(v.integerValue) : v.doubleValue !== undefined ? v.doubleValue
  : v.booleanValue !== undefined ? v.booleanValue : v.arrayValue ? (v.arrayValue.values || []).map(unval) : v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unval(x)])) : null;
const vdoc = async id => { const d = (await restListAdmin('ventures')).find(x => x.id === id); return d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, x]) => [k, unval(x)])) : null; };
const watch = p => p.ctx.addInitScript(() => { window.__toasts = []; addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = document.getElementById('toast'); if (t && !t.hidden) window.__toasts.push(t.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true })); });
const toastHas = (p, re) => until(() => p.evaluate(src => (window.__toasts || []).some(t => new RegExp(src).test(t)), re.source), 60000);
const tab = async p => { await nav(p, 'diplomacy'); await dpTab(p, 'ventures'); await sleep(200); };

const A = await player('venturer');
await watch(A);
const uidA = await open(A);
await found(A, 'Venturia', { newPlayer: true });

/* the ground: settle beside a computer nation (the nearest place the settling rules allow, its capital close by), then
   claim the hexes between, so the two share a border. The page stands still while it looks, and Firestore reports an
   error once it has waited 10 seconds (CI, 23 December 2026): so the slow rules are asked of the nearest places only */
const ground = await A.evaluate(() => {
  const T = G.territory(), M = G.MAP, dist = G.JV().hexDist, npcs = T.list.filter(x => x.npc);
  const land = new Map(); for (const x of T.list) if (x.npc) land.set(x.id, []);
  for (let e = 0; e < M.N; e++) { const o = T.owner[e]; if (o >= 0 && T.list[o].npc && M.T[e] >= 2) land.get(T.list[o].id).push(e); }
  const spots = [];
  for (let c = 0; c < M.N; c++) {
    if (M.T[c] < 2 || T.owner[c] !== -1) continue;
    for (const x of npcs) { const d = dist(c, x.cap); if (d > 10) continue;
      let near = 99; for (const e of land.get(x.id)) near = Math.min(near, dist(c, e));
      spots.push({ c, id: x.id, score: near * 10 + d, near, d }); }
  }
  return spots.sort((a, b) => a.score - b.score).find(s => !G.MD.pickProblem(s.c, T)) || null;
});
check('the map has a spot to settle near a computer nation', !!ground, JSON.stringify(ground));
await nav(A, 'map');
await A.evaluate(c => { G.S.mapPick = c; G.render(); }, ground.c); await sleep(300);
await A.click('[data-act="settle"]');
check('the capital stands near the computer nation', await until(() => A.evaluate(c => { const T = G.territory(); return T.list[T.byId[G.myId()]].cap === c && !G.S.nation.inbox.some(x => x.id === 'fd-settle'); }, ground.c), 10000), JSON.stringify(await A.evaluate(() => G.S.mapMsg)));
await establish(A);
const claimed = await A.evaluate(npc => {
  const M = G.MAP, T = G.territory(), me = T.byId[G.myId()], ni = T.byId[npc];
  const mine = new Set(); for (let c = 0; c < M.N; c++) if (T.owner[c] === me) mine.add(c);
  const prev = new Map(), q = [...mine]; for (const c of q) prev.set(c, -1);
  let hit = -1;
  for (let h = 0; h < q.length && hit < 0; h++) { const c = q[h];
    for (let d = 0; d < 6; d++) { const j = M.nbr[c * 6 + d]; if (j < 0) continue; if (T.owner[j] === ni) { hit = c; break; } if (prev.has(j) || M.T[j] < 2 || T.owner[j] !== -1) continue; prev.set(j, c); q.push(j); } }
  if (hit < 0) return { ok: false, why: 'no way to their land' };
  const path = []; for (let c = hit; c !== -1 && !mine.has(c); c = prev.get(c)) path.unshift(c);
  const n = G.clone(G.S.nation); delete n.lcp; G.commit(n);
  const ok = path.length ? G.LK.writeClaims(path, '') : true;
  const T2 = G.territory();
  return { ok, n: path.length, borders: [...G.JV().bordersOf(T2, T2.byId[G.myId()])].map(i => T2.list[i].id) };
}, ground.id);
check('the land between is claimed, and the two share a border', claimed.ok && claimed.borders.includes(ground.id), JSON.stringify(claimed));

/* a guest proposes like any nation */
await tab(A);
check('the Diplomacy page has a Ventures tab', /Propose a joint venture/.test(await text(A, '#dp-p-ventures')));
await A.selectOption('#jv-to', ground.id); await sleep(300);
check('the computer neighbour is offered as a partner', await A.evaluate(id => G.JV().jvNeighbours(G.territory()).some(x => x.id === id), ground.id));
check('a guest is asked for no sign-in', !/Registered Nation|sign-in/.test(await text(A, '#dp-p-ventures')));
await register(A, { old: true });
/* close to the computer nation's values, and enough in store for a half */
await A.evaluate(id => { const x = G.JV().findNation(id), n = G.clone(G.S.nation); n.s = { ...n.s, civil: x.n.s.civil, econ: x.n.s.econ, pol: x.n.s.pol }; n.gw = { ...(n.gw || {}), [id]: 10 }; G.commit(n); }, ground.id);
await setStock(A, { food: 380, timber: 380, iron: 380, oil: 50, goods: 380 });
await tab(A); await A.selectOption('#jv-to', ground.id); await sleep(300);
const site = await text(A, '.jv-site');
check('the route is found: from a city of yours to one of theirs', /^From .+ to .+ in .+: \d+ hex/.test(site), JSON.stringify({ site, note: await text(A, '#dp-p-ventures .dpt-note') }));
check('each side’s half is shown with the kind', /Each side pays 250 food120 iron20 goods|250\s*food.*120\s*iron.*20\s*goods/.test((await text(A, '#dp-p-ventures .dpt-kind.on')).replace(/\s+/g, ' ')), await text(A, '#dp-p-ventures .dpt-kind.on'));
await A.screenshot({ path: path.join(OUT, 'ventures-propose.png'), fullPage: false });
/* the stockpile just before the click and just after it: the half is taken in the click itself. Read after the venture was
   filed, seconds later, gifts it earned had come in between and filled the store again (CI, 23 Dec 2026: goods 395 to 400).
   Only a click on the offer's own button counts: the Delegate's letter may open just before it, and the click that puts
   the letter away (lib.mjs) was taken for the offer's, so nothing seemed paid (CI, 23 Dec 2026). A failure prints every click */
await A.evaluate(() => {
  const now = () => { const st = G.WH.stockNow(G.S.nation, Date.now()); return Object.fromEntries(['food', 'timber', 'iron', 'oil', 'goods'].map(r => [r, Math.floor((st[r] || 0) + 1e-6)])); };
  const P = window.__paid = { clicks: [] }, offer = e => !!(e.target.closest && e.target.closest('[data-act="jv-offer"]'));
  window.addEventListener('click', e => { P.clicks.push({ on: e.target.closest?.('[data-act]')?.dataset.act || e.target.tagName, real: e.isTrusted, t: Math.round(performance.now()) }); if (offer(e) && !P.s0) P.s0 = now(); }, { capture: true });
  window.addEventListener('click', e => { if (offer(e) && !P.s1) P.s1 = now(); });
});
await A.click('[data-act="jv-offer"]');
const filed = await until(async () => (await ventures()).find(v => v.a === uidA && v.b === ground.id), 30000);
check('the computer nation agrees at once: the venture is filed and being built', filed && filed.st === 'active' && filed.npc && filed.k === 'road', JSON.stringify(filed));
check('the player is told', await toastHas(A, /agreed\. Work on the border road has begun/));
const { s0, s1, clicks } = await A.evaluate(() => window.__paid);
/* registering can bring a rank gift (RANK_GIFT: 15 iron and 15 goods) in the same save, so iron and goods allow for it */
check('the half left the stockpile', !!s0 && !!s1 && s0.iron - s1.iron >= 103 && s0.food - s1.food >= 240 && s0.goods - s1.goods >= 3, JSON.stringify({ s0, s1, clicks }));
check('and is spent, counted for the achievements', await until(() => A.evaluate(() => !G.JV().jvEntries(G.S.nation).length && (G.S.nation.tly || {}).jvj === 1), 15000));
check('Common Ground is earned', await until(() => A.evaluate(() => !!(G.S.nation.ach || {})['dip-jv1']), 15000));
await tab(A);
check('it is listed as being built', /Being built/.test(await text(A, '#dp-p-ventures')));

/* built: the cities at both ends work more, and deals between the two flow more */
await adminWrite('ventures/' + filed.id, { d: Date.now() - 1000 }, true);
check('once built it is open', await until(() => A.evaluate(id => { const V = G.JV().JV.docs.get(id); return !!V && G.JV().jvState(V, G.territory(), Date.now()) === 'open'; }, filed.id), 20000));
const fx = await A.evaluate(id => { const V = G.JV().JV.docs.get(id), T = G.territory(), cs = G.JV().cityState(T).all.find(c => c.c === V.ca); return { jv: cs && cs.jv, flow: G.JV().jvFlow(V.a, V.b, T) }; }, filed.id);
check('the city at this end works 4% more', fx.jv === 0.04, JSON.stringify(fx));
check('deals between the two flow 5% more', Math.abs(fx.flow - 1.05) < 1e-9, JSON.stringify(fx));
/* the region's network (17 Dec 2026): the capital reaches the computer nation's capital through the road (Linked abroad) */
const ab = await A.evaluate(() => { const T = G.territory(), x = T.list[T.byId[G.myId()]], ct = G.JV().cityState(T).all.find(c => c.c === x.cap);
  return { reach: G.JV().jvNet(T).reach(G.myId()), lines: G.JV().cxMood(ct, Date.now()).parts.map(p => p[1]).filter(t => typeof t === 'string' && /^Linked abroad/.test(t)) }; });
check('the capital is linked abroad, to one foreign capital', ab.reach === 1 && ab.lines[0] === 'Linked abroad: 1 foreign capital, through joint ventures', JSON.stringify(ab));
await tab(A);
check('the tab says it is open and what it gives', /Open: \+4% output in the city at each end/.test(await text(A, '#dp-p-ventures')));
await nav(A, 'map');
await A.evaluate(id => { const V = G.JV().JV.docs.get(id); G.MD.centerMain(V.path[Math.floor(V.path.length / 2)], 14); G.render(); }, filed.id); await sleep(800);
await A.locator('canvas[data-map="main"]').screenshot({ path: path.join(OUT, 'ventures-map.png') });
check('the map draws it without an error', !errors.length, JSON.stringify(errors));

/* the next level (17 Dec 2026, docs/region-ventures.md part 2): after seven days open, level II can be proposed; the
   computer nation pays its part at once, so it is built, and the venture stays open at level I meanwhile */
await adminWrite('ventures/' + filed.id, { d: Date.now() - 8 * 86400000 }, true);
await until(() => A.evaluate(id => { const V = G.JV().JV.docs.get(id); return !!V && Date.now() - V.d > 7 * 86400000; }, filed.id), 20000);
await setStock(A, { food: 500, timber: 380, iron: 380, oil: 50, goods: 380 });
await tab(A);
check('the next level is offered under the venture, with its part', /Next, the paved highway: \+6% output in the city at each end, and deals between the two nations flow 7\.5% more\. Each side pays/.test(await text(A, '#dp-p-ventures')), await text(A, '#dp-p-ventures'));
const s6 = await stock(A);
await A.click(`[data-act="jv-up"][data-id="${filed.id}"]`);
const up = await until(async () => { const d = await vdoc(filed.id); return d && d.up && d.up.st === 'active' ? d.up : null; }, 30000);
check('the computer nation pays its part at once: level II is being built', !!up && up.lv === 2 && up.ok.includes(ground.id) && up.d - up.at === 12 * 3600e3, JSON.stringify(up));
const s7 = await stock(A);
check('this side paid one and a half times its half', s6.food - s7.food >= 370 && s6.iron - s7.iron >= 180 - 15, JSON.stringify({ s6, s7 }));
check('and the part is spent, counted for Paved With Good Intentions', await until(() => A.evaluate(() => !G.JV().jvEntries(G.S.nation).some(e => e.w === 'u') && (G.S.nation.tly || {}).jvlv2 === 1 && !!(G.S.nation.ach || {})['dip-jvlv2']), 20000));
check('it stays open at level I while it is built', await A.evaluate(id => { const V = G.JV().JV.docs.get(id), now = Date.now(); return G.JV().jvLevel(V, now) === 1 && G.JV().jvState(V, G.territory(), now) === 'open'; }, filed.id));
await adminWrite('ventures/' + filed.id, { up: { ...up, d: Date.now() - 1000 } }, true);
const lv2 = await until(() => A.evaluate(id => { const V = G.JV().JV.docs.get(id), T = G.territory(), now = Date.now(); if (!V || G.JV().jvLevel(V, now) !== 2) return null;
  const cs = G.JV().cityState(T).all.find(c => c.c === V.ca); return { jv: cs && cs.jv, flow: G.JV().jvFlow(V.a, V.b, T), name: G.JV().jvName(V, now) }; }, filed.id), 20000);
check('built, it gives one and a half times as much', !!lv2 && Math.abs(lv2.jv - 0.06) < 1e-9 && Math.abs(lv2.flow - 1.075) < 1e-9 && /^the paved highway from /.test(lv2.name), JSON.stringify(lv2));
await tab(A);
await A.locator('#dp-p-ventures .dpt-l').first().screenshot({ path: path.join(OUT, 'ventures-level.png') });

/* a venture filed before the frontier (19 Nov 2026) keeps its route by the charted map's numbers on the server: read as
   it stood, every step north or south leapt across most of a row, and it was drawn cut, in red dashes from edge to edge.
   The same road filed that way is read on its own hexes, and open. */
const was = await A.evaluate(id => { const V = G.JV().JV.docs.get(id), ch = G.MAP.chart; if (!ch) return null;
  return { k: V.k, p: V.p, a: V.a, b: V.b, f: V.f, ca: ch[V.ca], cb: ch[V.cb], path: V.path.map(c => ch[c]), here: V.path }; }, filed.id);
check('the region has grown past its charted map', !!was && was.path.every(c => c >= 0) && was.path.some((c, i) => c !== was.here[i]), JSON.stringify(was));
const vOld = uidA + '_oldmap01', before = Date.UTC(2026, 10, 18), reg0 = await A.evaluate(() => G.S.nation.reg);
await adminWrite('ventures/' + vOld, { k: was.k, reg: reg0, p: was.p, a: was.a, b: was.b, ca: was.ca, cb: was.cb, path: was.path, st: 'active', t: before, at: before, d: before + 1000, f: was.f, npc: true });
check('a venture filed on the charted map lies on its own hexes, open, not cut', await until(() => A.evaluate(([id, here]) => { const V = G.JV().JV.docs.get(id);
  return !!V && JSON.stringify(V.path) === JSON.stringify(here) && G.JV().jvState(V, G.territory(), Date.now()) === 'open'; }, [vOld, was.here]), 20000),
  JSON.stringify(await A.evaluate(id => { const V = G.JV().JV.docs.get(id); return V ? { path: V.path, st: G.JV().jvState(V, G.territory(), Date.now()) } : null; }, vOld)));
const del = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/ventures/${vOld}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('and it is taken away again', del.ok && await until(() => A.evaluate(id => !G.JV().JV.docs.has(id), vOld), 20000));

/* ended with notice: open for three more days, and goodwill with the other side is lost */
const gw0 = await A.evaluate(id => (G.S.nation.gw || {})[id] || 0, ground.id);
await tab(A);
await A.click('[data-act="jv-end-ask"]'); await sleep(200);
check('ending asks first, and says what it costs', /lose 10 goodwill/.test(await text(A, '#dp-p-ventures .dpt-brk')));
await A.click('[data-act="jv-end"]');
check('the venture is ending', await until(async () => (await ventures()).find(v => v.id === filed.id)?.st === 'ending', 15000));
check('goodwill with the computer nation fell by 10', await until(() => A.evaluate(([id, g]) => ((G.S.nation.gw || {})[id] || 0) === g - 10, [ground.id, gw0]), 10000));

/* a half the server refuses for good comes back: a proposal to a nation of another region */
const other = await A.evaluate(() => { const T = G.territory(); return T.list.find(x => x.npc).id; });
const s2 = await stock(A);
await A.evaluate(([to, c]) => { const n = G.clone(G.S.nation); n._jv = { id: 'zzzz0001', w: 'a', k: 'bridge', to: 'npc-nowhere', ca: c, cb: c + 1, path: [c, c + 1] }; G.commit(n); G.PG.saveSoon(); }, [other, ground.c]);
const sP = await stock(A);
check('the half is taken when it is packed', await A.evaluate(() => G.JV().jvEntries(G.S.nation).some(e => e.id === 'zzzz0001')) && s2.timber - sP.timber >= 118, JSON.stringify({ s2, sP }));
await until(() => A.evaluate(() => { G.JV().jvTick(); return !G.JV().jvEntries(G.S.nation).some(e => e.id === 'zzzz0001'); }), 60000, 2000);
const s3 = await stock(A);
check('refused for good, it comes back to the stockpile', !(await A.evaluate(() => G.JV().jvEntries(G.S.nation).length)) && s3.timber >= s2.timber - 2 && s3.iron >= s2.iron - 2, JSON.stringify({ s2, s3 }));

/* an offer from another player: shown waiting, and accepted with this nation's own half */
const B = await player('proposer');
const uidB = await open(B); await found(B, 'Offerland');
await until(() => A.evaluate(id => G.allNations().some(x => x.id === id), uidB), 30000);
const reg = await A.evaluate(() => G.S.nation.reg), now = Date.now(), vid = uidB + '_bbbb0001';
await adminWrite('ventures/' + vid, { k: 'bridge', reg, p: [uidA, uidB].sort(), a: uidB, b: uidA, ca: ground.c + 1, cb: ground.c, path: [ground.c + 1, ground.c], st: 'offered', t: now, x: now + 2 * 86400000, f: {} });
await setStock(A, { food: 380, timber: 380, iron: 380, oil: 50, goods: 380 });
check('the offer waits for an answer, on the tab’s badge', await until(() => A.evaluate(() => G.JV().jvIncoming().length === 1), 20000));
await tab(A);
check('with its cost and an Accept button', /Offerland/.test(await text(A, '#dp-p-ventures')) && /Accept and pay my half/.test(await text(A, '#dp-p-ventures')));
await A.screenshot({ path: path.join(OUT, 'ventures-offer.png') });
const s4 = await stock(A);
await A.click(`[data-act="jv-yes"][data-id="${vid}"]`);
check('accepted, it is being built', await until(async () => (await ventures()).find(v => v.id === vid)?.st === 'active', 30000));
const s5 = await stock(A);
/* a rank reached in the same save brings 15 iron and 15 goods (RANK_GIFT), so iron may come back by that much */
check('this side paid the bridge’s half', s4.timber - s5.timber >= 118 && s4.iron - s5.iron >= 58 - 15, JSON.stringify({ s4, s5 }));
check('and the half is spent, with a venture with a player counted', await until(() => A.evaluate(() => !G.JV().jvEntries(G.S.nation).length && (G.S.nation.tly || {}).jvpl === 1), 15000));

/* right of way (part 2): Offerland's road to the computer nation would cross Venturia, which is asked; granted, and the
   others having paid, it is built. Then withdrawn, with notice */
const vw = uidB + '_wwww0001', tw = Date.now();
await adminWrite('ventures/' + vw, { k: 'road', reg, p: [uidB, ground.id].sort(), a: uidB, b: ground.id, ca: ground.c + 2, cb: ground.c + 4, path: [ground.c + 2, ground.c + 3, ground.c + 4],
  st: 'offered', t: tw, x: tw + 3 * 86400000, f: {}, ok: [uidB, ground.id], w: [uidA], wg: [], npc: true });
check('a right of way is asked of this nation', await until(() => A.evaluate(id => G.JV().jvIncoming().some(V => V.id === id), vw), 20000));
await tab(A);
const askT = await text(A, '#dp-p-ventures');
check('with what it earns, and a Grant button', /Offerland and .+ ask for right of way/.test(askT) && /across your land\. You pay nothing, and earn 5 goods a day while it is open/.test(askT) && !!(await A.$(`[data-act="jv-way-yes"][data-id="${vw}"]`)), askT);
await A.locator('#dp-p-ventures .dpt-l').first().screenshot({ path: path.join(OUT, 'ventures-right-of-way.png') });
await A.click(`[data-act="jv-way-yes"][data-id="${vw}"]`);
check('granted, the road is built: every member had paid', await until(async () => { const d = await vdoc(vw); return d && d.st === 'active' && d.wg.includes(uidA) && d.d > d.at; }, 20000));
check('Toll Keeper is counted', await until(() => A.evaluate(() => (G.S.nation.tly || {}).jvway === 1), 15000));
await tab(A);
check('the tab lists the right of way it grants', /Right of way/.test(await text(A, '#dp-p-ventures')) && /Crosses your land\. Earns you 5 goods a day/.test(await text(A, '#dp-p-ventures')), await text(A, '#dp-p-ventures'));
await A.click(`[data-act="jv-way-end-ask"][data-id="${vw}"]`); await sleep(200);
check('withdrawing asks first', /Withdraw the right of way/.test(await text(A, '#dp-p-ventures .dpt-brk')));
await A.click(`[data-act="jv-end"][data-id="${vw}"]`);
check('withdrawn with three days’ notice', await until(async () => { const d = await vdoc(vw); return d && d.wo && d.wo[uidA] > Date.now() + 2 * 86400000; }, 15000));

/* a regional line (part 2): Venturia proposes a road through the computer nation to Offerland; the computer nation pays
   at once, Offerland accepts and pays, and it is built in a road's hours for each of its two legs */
await setStock(A, { food: 380, timber: 380, iron: 380, oil: 50, goods: 380 });
const c0 = ground.c, lp = Array.from({ length: 11 }, (_, i) => c0 + 10 + i);
await A.evaluate(([to, b, P]) => { const n = G.clone(G.S.nation); n._jv = { id: 'line0001', w: 'a', k: 'road', to, ca: P[0], cb: P[10], path: P, m: [G.myId(), to, b], c: [P[0], P[5], P[10]], ln: 1, pl: 1 }; G.commit(n); G.PG.saveSoon(); }, [ground.id, uidB, lp]);
const vl = uidA + '_line0001';
const lineDoc = await until(async () => { await A.evaluate(() => G.JV().jvTick()); const d = await vdoc(vl); return d && d.st === 'offered' ? d : null; }, 60000, 2000);
check('the line is filed, waiting for Offerland: the computer nation agreed at once', !!lineDoc && lineDoc.m.join() === [uidA, ground.id, uidB].join() && lineDoc.ok.includes(ground.id) && !lineDoc.ok.includes(uidB) && lineDoc.x - lineDoc.t === 3 * 86400000, JSON.stringify(lineDoc));
await register(B, { old: true });
await setStock(B, { food: 380, timber: 380, iron: 380, oil: 50, goods: 380 });
await tab(B);
const offT = await text(B, '#dp-p-ventures');
check('Offerland sees the line with its stations, and accepts it', /Stations: Venturia \(paid\), .+ \(paid\),? and Offerland \(you\)\./.test(offT), offT);
await B.locator('#dp-p-ventures .dpt-l').first().screenshot({ path: path.join(OUT, 'ventures-line-offer.png') });
await B.click(`[data-act="jv-yes"][data-id="${vl}"]`);
const lineOn = await until(async () => { const d = await vdoc(vl); return d && d.st === 'active' ? d : null; }, 30000);
check('every station has paid: the line is built, in six hours a leg', !!lineOn && lineOn.d - lineOn.at === 12 * 3600e3 && [uidA, ground.id, uidB].every(x => lineOn.ok.includes(x)), JSON.stringify(lineOn));
check('both players count it for Many Stations', await until(() => A.evaluate(() => (G.S.nation.tly || {}).jvline === 1), 20000) && await until(() => B.evaluate(() => (G.S.nation.tly || {}).jvline === 1), 20000));
await tab(A);
check('Venturia, at an end, may leave', await A.evaluate(vid => { const V = G.JV().JV.docs.get(vid); return !!V && G.JV().jvList(G.myId()).includes(V); }, vl) && /Leave with 3 days’ notice/.test(await text(A, '#dp-p-ventures')));
await A.click(`[data-act="jv-end-ask"][data-id="${vl}"]`); await sleep(200);
check('leaving says the line goes on', /the line goes on without you/.test(await text(A, '#dp-p-ventures .dpt-brk')));
await A.click(`[data-act="jv-end"][data-id="${vl}"]`);
check('Venturia leaves with notice; the line stays in force', await until(async () => { const d = await vdoc(vl); return d && d.st === 'active' && d.out && d.out[uidA] > Date.now(); }, 15000));
/* the server reads a line as written: one whose stations are out of order is refused, and the half comes back */
const s8 = await stock(A);
await A.evaluate(([to, b, P]) => { const n = G.clone(G.S.nation); n._jv = { id: 'line0002', w: 'a', k: 'road', to, ca: P[0], cb: P[10], path: P, m: [G.myId(), to, b], c: [P[0], P[10], P[5]], ln: 1 }; G.commit(n); G.PG.saveSoon(); }, [ground.id, uidB, lp]);
await until(() => A.evaluate(() => { G.JV().jvTick(); return !G.JV().jvEntries(G.S.nation).some(e => e.id === 'line0002'); }), 60000, 2000);
const s9 = await stock(A);
check('a line read wrongly is refused, and the half comes back', !(await vdoc(uidA + '_line0002')) && s9.food >= s8.food - 2, JSON.stringify({ s8, s9 }));
check('no page error on the way', !errors.length, JSON.stringify(errors));

/* the region page shows the region's network */
await nav(A, 'region'); await sleep(400);
check('the region page has a card for the region’s network', /The region’s network\s*\d+%/.test(await text(A, '.rgv-card')), await text(A, '.rgv-card'));
await A.locator('.rgv-card').screenshot({ path: path.join(OUT, 'ventures-region-card.png') });

/* the venture board (part 3): Venturia posts a call for a regional road; it is on the board and announced in the region
   chat; Offerland counts itself in; Venturia proposes to it from the call, then closes the call */
const calls = async () => (await restListAdmin('jvcalls')).map(d => ({ id: d.id, ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, x]) => [k, unval(x)])) }));
await tab(A);
await A.click('[data-act="jvc-form"]'); await sleep(200);
await A.selectOption('#jvc-k', 'lroad');
await A.fill('#jvc-x', 'Timber ready, partners wanted');
await A.locator('.jvc-form').screenshot({ path: path.join(OUT, 'ventures-board-form.png') });
await A.click('[data-act="jvc-post"]');
const call = await until(async () => (await calls()).find(C => C.id === uidA && C.st === 'open') || null, 30000);
check('the call is on the board, open for seven days', !!call && call.k === 'lroad' && call.reg === reg && call.x === 'Timber ready, partners wanted' && call.ex - call.t === 7 * 86400000, JSON.stringify(call));
const said = (await restListAdmin(`rchat/${reg}/chat`)).map(d => Object.fromEntries(Object.entries(d.fields || {}).map(([k, x]) => [k, x.stringValue]))).find(m => m.sys === 'jvcall' && m.a === uidA);
check('and announced in the region chat', !!said && /^Partners wanted: a regional road from .+, toward anyone\. “Timber ready, partners wanted”$/.test(said.x), JSON.stringify(said));
/* the announcement as a card in the chat, and the way from it to the board */
await nav(B, 'nation');
if (!(await B.$('#rgc-dock:not([hidden])'))) await B.click('.rgc-btn');
check('the region chat draws the call as a card', await until(async () => /Venture board · Partners wanted/.test(await text(B, '#rgc-list .jvc-chat')) && /a regional road from .+, toward anyone/.test(await text(B, '#rgc-list .jvc-chat')), 20000), await text(B, '#rgc-list'));
await B.locator('#rgc-list .jvc-chat').screenshot({ path: path.join(OUT, 'ventures-board-chat.png') });
await B.click('#rgc-list .jvc-chat [data-act="jvc-see"]');
check('its button opens the board on the Ventures tab', await until(() => B.evaluate(id => G.S.view === 'diplomacy' && !!document.getElementById('jvc-' + id) && document.getElementById('jvc-' + id).offsetParent !== null, uidA), 15000));
check('and closes the chat, which would lie over the call', await B.evaluate(() => document.getElementById('rgc-dock').hidden && !document.documentElement.classList.contains('rgc-on')));
check('Offerland sees it on the board, and counts itself in', await until(async () => { await tab(B); return !!(await B.$(`[data-act="jvc-yes"][data-id="${uidA}"]`)); }, 20000), await text(B, '#dp-p-ventures'));
await B.locator('.jvc-board').screenshot({ path: path.join(OUT, 'ventures-board.png') });
await B.click(`[data-act="jvc-yes"][data-id="${uidA}"]`);
check('the answer is kept', await until(async () => { const C = (await calls()).find(x => x.id === uidA); return !!C && C.au.includes(uidB) && C.ans[0].u === uidB; }, 20000));
check('and Venturia’s tab offers to propose to Offerland', await until(async () => { await tab(A); return !!(await A.$(`[data-act="jvc-propose"][data-id="${uidB}"]`)); }, 20000), await text(A, '#dp-p-ventures'));
await A.locator('.jvc-mine').screenshot({ path: path.join(OUT, 'ventures-board-mine.png') });
await A.click(`[data-act="jvc-propose"][data-id="${uidB}"]`); await sleep(200);
check('proposing from the call fills the form, the call marked', await A.evaluate(id => { const J = G.JV().JV; return J.call === true && J.k === 'lroad' && J.st[0] === id; }, uidB));
await A.click('[data-act="jvc-close"]');
check('closed, the call is off the board', await until(async () => !(await calls()).some(x => x.id === uidA), 20000));
check('no page error on the board', !errors.length, JSON.stringify(errors));

/* the Assembly's form for a trunk line: two ends, what it would do, refused when the capitals stand too near, and
   tabled by the server with the names as it reads them */
const far = await A.evaluate(near => { const T = G.territory(), me = T.list[T.byId[G.myId()]], d = x => G.JV().hexDist(me.cap, x.cap);
  const x = T.list.filter(x => x.npc && x.id !== near).sort((p, q) => d(q) - d(p))[0]; return { id: x.id, nm: x.n.name, d: d(x), me: me.n.name }; }, ground.id);
await nav(A, 'assembly'); await A.click('#asmx-tab-prop'); await A.waitForSelector('#asm-cat');
await A.selectOption('#asm-cat', 'regtrunk');
check('the form asks for the two ends', await until(async () => !!(await A.$('#asm-ta')) && !!(await A.$('#asm-tb')) && !(await A.$('#asm-form [data-act="asm-g"]'))));
await A.selectOption('#asm-ta', uidA); await A.selectOption('#asm-tb', ground.id);
await A.fill('#asm-ti', 'The Long Railway'); await A.fill('#asm-tx', 'One railway across the region, stretch by stretch.');
await A.click('#asm-form button[type="submit"]');
check('two capitals too near each other are refused, with the distance', await until(async () => /Their capitals lie \d+ hexes apart\. A trunk line joins two capitals at least 40 hexes apart\./.test(await text(A, '#asmx-p-prop')), 10000), await text(A, '#asmx-p-prop'));
await A.selectOption('#asm-tb', far.id);
check('another end takes the refusal off the page', !(await A.$('#asm-form .err')));
check('the box says what it would do, how far it runs and through whom', await until(async () => /works 5% more, and every deal within the region flows 2% more/.test(await text(A, '#asm-fx-prev')) && new RegExp(`Their capitals lie ${far.d} hexes apart`).test(await text(A, '#asm-fx-prev')), 10000), JSON.stringify(far) + await text(A, '#asm-fx-prev'));
await A.locator('#asm-form').screenshot({ path: path.join(OUT, 'ventures-trunk-form.png') });
await A.click('#asm-form button[type="submit"]');
const prop = await until(() => A.evaluate(() => { const p = G.S.civic?.own?.p; return p && p.c === 'regtrunk' ? p : null; }), 20000);
check('the trunk line is tabled for the region', !!prop && prop.ta === uidA && prop.tb === far.id && prop.tan === far.me && prop.tbn === far.nm && prop.g === 0, JSON.stringify(prop) + await text(A, '#asmx-p-prop'));
check('and waits in the queue as a decision for the region', await until(async () => /The Long Railway/.test(await text(A, '#asmx-p-prop .asm-q')) && /For the region/.test(await text(A, '#asmx-p-prop .asm-q')), 10000), await text(A, '#asmx-p-prop'));

/* the trunk line (part 3): the Assembly's charter, written as the server keeps it, from Venturia's capital to the
   computer nation's; a railway venture between the two capitals makes it run from end to end */
const road = await vdoc(filed.id), vr = uidA + '_rail0001', t9 = Date.now() - 9 * 86400000;
const rail = Object.fromEntries(Object.entries({ ...road, k: 'rail', st: 'active', t: t9, at: t9, d: t9 + 86400000 }).filter(([k, v]) => v != null && !['up', 'lv', 'end', 'by'].includes(k)));
const names = await A.evaluate(id => { const x = G.JV().findNation(id); return [G.S.nation.name, x ? x.n.name : '']; }, ground.id);
await adminWrite('regionIdentity/' + reg, { tl: { a: uidA, b: ground.id, na: names[0], nb: names[1] || 'the computer nation', ti: 'The Test Trunk Line', c: 999, by: uidA, bn: names[0], t: Date.now() - 86400000 } }, true);
await A.evaluate(() => G.JV().tlReload());
check('the charter is read: the line is being built', await until(() => A.evaluate(() => { const tl = G.JV().tlNow(G.territory()); return !!tl && tl.def.ti === 'The Test Trunk Line' && tl.st !== 'open'; }), 20000));
await nav(A, 'region'); await sleep(400);
check('the region page shows its stretches', /The Test Trunk Line/.test(await text(A, '.tl-card')) && /stretch(es)? open/.test(await text(A, '.tl-card')), await text(A, '.tl-card'));
await adminWrite('regionIdentity/' + reg, { tl: { a: uidA, b: far.id, na: names[0], nb: far.nm, ti: 'The Long Railway', c: 998, by: uidA, bn: names[0], t: Date.now() - 86400000 } }, true);
await A.evaluate(() => G.JV().tlReload());
check('a long one lists every stretch of its corridor', await until(() => A.evaluate(() => { const T = G.territory(), tl = G.JV().tlNow(T); if (!tl || tl.def.ti !== 'The Long Railway') return false; const R = G.JV().tlStretches(T, Date.now(), tl); return R.rows.length >= 2 && R.C.path.length > 40; }), 20000));
await nav(A, 'map'); await nav(A, 'region'); await sleep(400);
await A.locator('.tl-card').screenshot({ path: path.join(OUT, 'ventures-trunk-building.png') });
await nav(A, 'map'); await A.evaluate(() => { const T = G.territory(), P = G.JV().tlCorridor(T, G.JV().tlNow(T).ia, G.JV().tlNow(T).ib).path; G.MD.centerMain(P[Math.floor(P.length / 3)]); }); await sleep(800);
await A.locator('canvas[data-map="main"]').screenshot({ path: path.join(OUT, 'ventures-trunk-corridor.png') });
await adminWrite('regionIdentity/' + reg, { tl: { a: uidA, b: ground.id, na: names[0], nb: names[1], ti: 'The Test Trunk Line', c: 999, by: uidA, bn: names[0], t: Date.now() - 86400000 } }, true);
await A.evaluate(() => G.JV().tlReload());
await until(() => A.evaluate(() => (G.JV().tlNow(G.territory()) || { def: {} }).def.ti === 'The Test Trunk Line'), 20000);
check('the road it copies is Venturia’s own', rail.a === uidA, JSON.stringify(rail));
await adminWrite('ventures/' + vr, rail);
const tlo = await until(() => A.evaluate(() => { const T = G.territory(), tl = G.JV().tlNow(T); if (!tl || tl.st !== 'open') return null; const x = T.list[T.byId[G.myId()]], ct = G.JV().cityState(T).all.find(c => c.c === x.cap);
  return { n: tl.stations.length, b: tl.builders, jvtl: ct && ct.jvtl, flow: G.JV().jvTrunkFlow(G.myId(), tl.def.b, T, Date.now()) }; }), 30000);
check('a railway between the two capitals: it runs from end to end, the capital a station', !!tlo && tlo.n >= 2 && tlo.b.includes(uidA) && tlo.jvtl === 1 && tlo.flow === 0.02, JSON.stringify(tlo));
await nav(A, 'region'); await sleep(400);
check('the region page says it is open, and who built it', /Open/.test(await text(A, '.tl-card')) && /Built by/.test(await text(A, '.tl-card')), await text(A, '.tl-card'));
await A.locator('.tl-card').screenshot({ path: path.join(OUT, 'ventures-trunk-line.png') });
await A.evaluate(() => { G.commit(G.clone(G.S.nation)); G.commit(G.clone(G.S.nation)); });
check('its builder earns The Iron Road', await until(() => A.evaluate(() => (G.S.nation.tly || {}).jvtl === 1 && !!(G.S.nation.ach || {})['dip-jvtl']), 20000));
await nav(A, 'map'); await A.evaluate(c => { G.MD.centerMain(c, 14); G.render(); }, rail.path[Math.floor(rail.path.length / 2)]); await sleep(800);
await A.locator('canvas[data-map="main"]').screenshot({ path: path.join(OUT, 'ventures-trunk-map.png') });
check('the map draws it without an error', !errors.length, JSON.stringify(errors));

/* an offer made on one device while another is away (VIT-KYJNY, 22 Dec 2026). The database keeps a copy on each device, so
   the phone, opened again, is first handed the list of its last visit, without the offer. The half used to be given back on
   that word, and the venture, accepted later, was never counted for the nation that proposed it. Away for longer than half
   an hour, the SDK has forgotten the phone's last tab: its marks in localStorage and its lease go here too */
await setStock(A, { food: 380, timber: 380, iron: 380, oil: 50, goods: 380 }); await sleep(4000);
const away = await A.ctx.storageState({ indexedDB: true });
for (const o of away.origins) { o.localStorage = o.localStorage.filter(x => !x.name.startsWith('firestore_'));
  for (const db of o.indexedDB || []) if (db.name.startsWith('firestore/')) for (const st of db.stores) if (['clientMetadata', 'owner'].includes(st.name)) st.records = []; }
const vWait = uidA + '_wait0001', jvj0 = await A.evaluate(() => (G.S.nation.tly || {}).jvj || 0);
/* a road: these two have a bridge from earlier on, and a pair may have one venture of each kind */
const roadW = await A.evaluate(() => { const M = G.MAP, land = c => c >= 0 && M.T[c] >= 2; for (let c = 0; c < M.N; c++) { const j = M.nbr[c * 6], k = j >= 0 ? M.nbr[j * 6] : -1; if (land(c) && land(j) && land(k)) return [c, j, k]; } });
await A.evaluate(([to, c]) => { const n = G.clone(G.S.nation); n._jv = { id: 'wait0001', w: 'a', k: 'road', to, ca: c[0], cb: c[2], path: c, pl: 1 }; G.commit(n); G.PG.saveSoon(); }, [uidB, roadW]);
const waits = p => p.evaluate(() => G.JV().jvEntries(G.S.nation).some(e => e.id === 'wait0001' && e.f === 1));
check('an offer to Offerland is filed, and waits for its answer', await until(async () => { await A.evaluate(() => { G.JV().JV.ask = {}; G.JV().jvTick(); }); return (await vdoc(vWait))?.st === 'offered' && await waits(A); }, 60000, 1500), JSON.stringify(await vdoc(vWait)));
await A.evaluate(() => { const n = G.clone(G.S.nation); n.jvp = n.jvp.map(e => ({ ...e, t: e.t - 180000 })); G.commit(n); G.PG.saveSoon(); }); await sleep(6000);
await A.goto('about:blank');
const C = await player('venturer phone', { storageState: away });
/* what the phone's list held when it first came */
await C.ctx.addInitScript(() => { const id = setInterval(() => { try { const J = G.JV().JV; if (!J.ready) return; window.__first = [...J.docs.keys()]; clearInterval(id); } catch (e) {} }, 2); });
await open(C); await C.waitForFunction(() => window.__first && G.S.nation, null, { timeout: 60000 });
check('the phone first shows the list of its last visit, without the offer', await C.evaluate(id => !window.__first.includes(id), vWait), JSON.stringify(await C.evaluate(() => window.__first)));
check('the server’s list follows, and the offer has kept its half', await until(() => C.evaluate(id => G.JV().JV.docs.has(id), vWait), 30000) && await waits(C), JSON.stringify(await C.evaluate(() => G.S.nation.jvp || null)));
await adminWrite('ventures/' + vWait, { st: 'active', ok: [uidA, uidB], at: Date.now(), d: Date.now() + 4 * 3600e3 }, true);
check('accepted, it is counted for the nation that proposed it', await until(() => C.evaluate(n => ((G.S.nation.tly || {}).jvj || 0) === n && !G.JV().jvEntries(G.S.nation).length, jvj0 + 1), 40000), JSON.stringify(await C.evaluate(() => ({ jvj: (G.S.nation.tly || {}).jvj, jvp: G.S.nation.jvp || null }))));
/* a nation that lost its count before this was fixed gets it: Common Ground, and the ambition Build a joint venture. The
   venture opened 20 minutes ago, for a nation an hour old */
await adminWrite('ventures/' + vWait, { at: Date.now() - 1200000, f: {} }, true);
await until(() => C.evaluate(id => { const V = G.JV().JV.docs.get(id); return !!V && Date.now() - V.at > 600000; }, vWait), 20000);
await C.evaluate(() => { const n = G.clone(G.S.nation); for (const k of Object.keys(n.tly)) if (/^jv(j|pl|k:)/.test(k)) delete n.tly[k]; delete n.ach['dip-jv1']; n.founded -= 3600e3; if (n.tut && n.tut.lc) n.tut.lc = n.tut.lc.filter(k => k !== 'jv'); G.commit(n); G.PG.saveSoon(); });
check('a venture never counted is counted after all, and Build a joint venture is done', await until(() => C.evaluate(() => (G.S.nation.tly || {}).jvj >= 1 && !!(G.S.nation.ach || {})['dip-jv1'] && ((G.S.nation.tut || {}).lc || []).includes('jv')), 60000),
  JSON.stringify(await C.evaluate(() => ({ tly: Object.entries(G.S.nation.tly || {}).filter(([k]) => /^jv/.test(k)), ach: !!(G.S.nation.ach || {})['dip-jv1'], lc: ((G.S.nation.tut || {}).lc || []).includes('jv') }))));

/* a joint air route (docs/air-routes.md): a city of each with a finished Airport, however far apart. The server reads the
   Airport in the saved record, so an offer from a city without one comes back; with one, the Air routes page proposes it */
const airCap = await C.evaluate(() => { const T = G.territory(); return T.list[T.byId[G.myId()]].cap; }), npcCap = await C.evaluate(id => { const T = G.territory(); return T.list[T.byId[id]].cap; }, ground.id);
await C.evaluate(id => { const n = G.clone(G.S.nation); n.gw = { ...(n.gw || {}), [id]: 80 }; for (const c of n.cities) c.b = (c.b || []).filter(b => b.k !== 'airport'); G.commit(n); }, ground.id);
await setStock(C, { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 });
await C.evaluate(([to, a, b]) => { const n = G.clone(G.S.nation); n._jv = { id: 'air00001', w: 'a', k: 'air', to, ca: a, cb: b, path: [a, b] }; G.commit(n); G.PG.saveSoon(); }, [ground.id, airCap, npcCap]);
const airEntry = () => C.evaluate(() => G.JV().jvEntries(G.S.nation).some(e => e.id === 'air00001'));
check('an air route is packed with its half', await airEntry());
await until(async () => { await C.evaluate(() => G.JV().jvTick()); return !(await airEntry()); }, 60000, 2000);
check('without a finished Airport the server refuses it, and the half comes back', !(await vdoc(uidA + '_air00001')) && !(await airEntry()) && (await stock(C)).goods >= 380, JSON.stringify(await stock(C)));
await C.evaluate(c => { const n = G.clone(G.S.nation), t = Date.now(); const q = n.cities.find(x => x.c === c) || n.cities[0]; q.b = [...(q.b || []), { k: 'airport', s: t - 2e6, d: t - 1e6 }]; G.commit(n); G.PG.saveSoon(); }, airCap);
await C.evaluate(() => { location.hash = '#airroutes'; });
/* the page is in tabs since 1 January 2027: fly the board, new the map with its list, line the airline */
const arp = (p, k) => p.evaluate(k => { const b = document.getElementById('arp-t-' + k); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); }, k);
const pickBtn = `.arp-list [data-c="${npcCap}"]`;
check('the Air routes page lists the computer nation’s Airport, within reach', await until(async () => { await arp(C, 'new'); return !!(await C.$(pickBtn)); }, 30000) && await until(async () => !!(await C.$(pickBtn)) && /hex/.test(await text(C, pickBtn)) && !/too far/.test(await text(C, pickBtn)), 30000), await text(C, '.arp-list').catch(() => ''));
await C.click(pickBtn); await C.waitForSelector('#arp-pick');
await C.click('#arp-pick [data-air="joint"]');
const airV = await until(async () => (await ventures()).find(v => v.k === 'air'), 40000), airD = airV && await vdoc(airV.id);
check('proposed on the page, the computer nation agrees at once', !!airD && airD.st === 'active' && airD.b === ground.id && airD.path.join() === [airCap, npcCap].join(), JSON.stringify({ airD, pick: await text(C, '#arp-pick').catch(() => '') }));
if (airV) await adminWrite('ventures/' + airV.id, { at: Date.now() - 864e5, d: Date.now() - 60000 }, true);
await arp(C, 'fly'); check('built, it flies: on the board, on time (or a storm delays it)', await until(async () => /Joint air route/.test(await text(C, '.arp-board').catch(() => '')) && /On time|Delayed by/.test(await text(C, '.arp-board')), 40000), await text(C, '.arp-board').catch(() => ''));
await arp(C, 'new'); await C.waitForSelector('#arp-pick'); check('it is counted apart from the five places of the other ventures', /You have 1 of 3\./.test(await text(C, '#arp-pick')) && await until(async () => { await tab(C); return /You take part in \d of 5\./.test(await text(C, '#dp-p-ventures')); }, 20000), await text(C, '#dp-p-ventures').catch(() => ''));
await C.screenshot({ path: path.join(OUT, 'ventures-air.png'), fullPage: true });

/* a shared airline of two players and a computer nation, from a call on the venture board (29 December 2026,
   docs/air-routes.md, part 3): Venturia calls for one from its tier III Airport, Offerland counts itself in, Venturia
   names the airline and proposes it, Offerland pays its half, and it stands on both boards */
const bCap = () => B.evaluate(() => { const T = G.territory(), x = T.list[T.byId[G.myId()]]; return x ? x.cap : -1; });
if (!((await bCap()) >= 0)) {
  const bs = await B.evaluate(c0 => { const T = G.territory(), M = G.MAP, L = []; for (let c = 0; c < M.N; c++) if (M.T[c] >= 2 && T.owner[c] === -1) L.push([G.JV().hexDist(c, c0), c]); return L.sort((a, b) => a[0] - b[0]).filter(q => q[0] > 14).slice(0, 60).map(q => q[1]).filter(c => !G.MD.pickProblem(c, T)).slice(0, 5); }, ground.c);
  await nav(B, 'map');
  for (const c of bs) { await B.evaluate(c => { G.S.mapPick = c; G.render(); }, c); await sleep(300); await B.click('[data-act="settle"]'); if (await until(async () => (await bCap()) >= 0, 6000)) break; }
}
const capB = await bCap(); check('Offerland has a capital', capB >= 0, capB);
const field = (p, c, more) => p.evaluate(([c, more]) => { const n = G.clone(G.S.nation), t = Date.now(), q = n.cities.find(x => x.c === c) || n.cities[0]; q.b = (q.b || []).filter(b => b.k !== 'airport').concat({ k: 'airport', s: t - 9 * 864e5, d: t - 8 * 864e5, a: 1, ...more }); n.stock = { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 }; n.stockAt = t; n._stockSet = true; G.commit(n); G.PG.saveSoon(); }, [c, more]);
await field(B, capB, {}); await field(C, airCap, { tr: 3, ln: 'hub' });
check('Venturia sees Offerland’s Airport', await until(() => C.evaluate(id => ((G.allNations().find(x => x.id === id) || { n: {} }).n.cities || []).some(c => (c.b || []).some(b => b.k === 'airport')), uidB), 60000));
await tab(C); await C.click('[data-act="jvc-form"]'); await sleep(200); await C.selectOption('#jvc-k', 'lair'); await sleep(200);
await C.click('[data-act="jvc-post"]');
const airCall = await until(async () => (await calls()).find(q => q.id === uidA && q.st === 'open') || null, 30000);
check('a call for a shared airline starts at the city with the Airport', !!airCall && airCall.k === 'lair' && airCall.c === airCap, JSON.stringify(airCall));
check('Offerland counts itself in', await until(async () => { await tab(B); return !!(await B.$(`[data-act="jvc-yes"][data-id="${uidA}"]`)); }, 30000), await text(B, '#dp-p-ventures'));
await B.click(`[data-act="jvc-yes"][data-id="${uidA}"]`);
check('and Venturia may propose to it', await until(async () => { await tab(C); return !!(await C.$(`[data-act="jvc-propose"][data-id="${uidB}"]`)); }, 30000), await text(C, '#dp-p-ventures'));
await C.click(`[data-act="jvc-propose"][data-id="${uidB}"]`);
check('that opens the Air routes page, Offerland a station', await until(async () => /Offerland/.test(await text(C, '#arp-fleet').catch(() => '')), 20000), await text(C, '.arp').catch(() => ''));
const third = await C.evaluate(([a, g]) => { const T = G.territory(), D = G.JV().hexDist; const x = T.list.filter(x => x.npc && !x.hid && x.id !== g && x.cap >= 0).sort((p, q) => D(a, p.cap) - D(a, q.cap))[0]; const n = G.clone(G.S.nation); n.gw = { ...(n.gw || {}), [x.id]: 80 }; G.commit(n); G.PG.saveSoon(); return { id: x.id, c: x.cap }; }, [airCap, ground.id]);
await C.evaluate(() => { location.hash = '#airroutes'; G.render(); }); await arp(C, 'new'); await C.waitForSelector(`.arp-list [data-c="${third.c}"]`); await C.click(`.arp-list [data-c="${third.c}"]`); await C.waitForSelector('#arp-pick'); await C.click('#arp-pick [data-air="st-add"]');
check('a third is added from the list', await until(async () => (await C.$$('#arp-fleet [data-air="st-del"]')).length === 2, 10000), await text(C, '#arp-fleet').catch(() => ''));
await C.fill('#arp-fleet-nm', 'www.air.com'); await C.click('[data-air="fleet-go"]');
check('a name with a link is refused by the server, and the reason stands under the field', await until(async () => /may not hold a link/.test(await text(C, '#arp-fleet-no')), 20000), await text(C, '#arp-fleet').catch(() => ''));
await C.fill('#arp-fleet-nm', 'Three Seas Airways'); await C.screenshot({ path: path.join(OUT, 'ventures-airline-form.png'), fullPage: true }); await C.click('[data-air="fleet-go"]');
const fleet = await until(async () => { for (const v of (await ventures()).filter(v => v.k === 'air' && v.a === uidA)) { const d = await vdoc(v.id); if (d.m) return { ...d, id: v.id }; } return null; }, 60000);
check('it is filed with its name, the hub first: the computer nation agreed, Offerland is asked', !!fleet && fleet.nm === 'Three Seas Airways' && fleet.m[0] === uidA && fleet.c[0] === airCap && fleet.m.includes(uidB) && fleet.st === 'offered' && fleet.ok.includes(third.id) && !fleet.ok.includes(uidB), JSON.stringify(fleet) + await text(C, '.arp').catch(() => ''));
check('Offerland is offered it by name', await until(async () => { await tab(B); return /Three Seas Airways/.test(await text(B, '#dp-p-ventures')); }, 30000), await text(B, '#dp-p-ventures'));
await B.click(`[data-act="jv-yes"][data-id="${fleet.id}"]`);
const flying = await until(async () => { const d = await vdoc(fleet.id); return d && d.st === 'active' ? d : null; }, 60000);
check('Offerland has paid: the airline is being set up, and the call is closed', !!flying && flying.ok.includes(uidB) && await until(async () => { const q = (await calls()).find(q => q.id === uidA); return !q || q.st !== 'open'; }, 20000), JSON.stringify({ flying, calls: await calls() }));
await adminWrite('ventures/' + fleet.id, { at: Date.now() - 864e5, d: Date.now() - 60000 }, true);
for (const [p, who, other] of [[C, 'Venturia', 'Offerland'], [B, 'Offerland', 'Venturia']]) {
  await p.evaluate(() => { location.hash = '#airroutes'; }); await until(async () => { await arp(p, 'fly'); return !!(await p.$('.arp-board')); }, 20000);
  check(`it flies on ${who}’s board, with ${other}`, await until(async () => { const t = await text(p, '.arp-board').catch(() => ''); return /Shared airline/.test(t) && /Three Seas Airways/.test(t) && t.includes(other) && /On time|Delayed by/.test(t); }, 40000), await text(p, '.arp').catch(() => ''));
}
/* an order by air between two players (docs/air-routes.md, "Orders by air"): the flight is opened with the offer and waits
   for the answer; a yes lets it fly the whole order, a no closes it and gives its price back */
await setStock(C, { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 });
const order = async (g, r) => {
  await nav(C, 'trade'); await C.waitForSelector('#deal-form'); await C.selectOption('#tr-w', uidB); await C.check('[name="tr-by"][value="1"]'); await sleep(300);
  await C.selectOption('#tr-gr', g[0]); await C.selectOption('#tr-rr', r[0]); await C.fill('#tr-ga', String(g[1])); await C.fill('#tr-ra', String(r[1]));
  const pre = await text(C, '#deal-preview'), had = (await stock(C)).goods; await C.click('#deal-form button[type="submit"]'); await sleep(500);
  const n = await C.evaluate(id => { const n = G.S.nation, r = (n.air || []).find(r => r.k === 'deal' && r.to === id && r.w); return { r, d: r && n.deals.find(d => d.id === r.d) }; }, uidB);
  return { pre, paid: had - (await stock(C)).goods, ...n };
};
const answer = async (o, act) => { const q = `[data-act="${act}"][data-id="${o.d.id}"]`; await nav(B, 'trade'); await B.click('#trv-tab-deals'); check(`the offer reaches Offerland (${act})`, await until(async () => !!(await B.$(q)), 45000), await text(B, 'main').catch(() => '')); const t = await B.evaluate(q => { const e = document.querySelector(q); return e ? e.closest('li,.deal,article,div[class]').parentElement.textContent : ''; }, q); await B.click(q); return t; };
const o1 = await order(['food', 640], ['timber', 420]);
check('an order of 640 for 420 by air is offered: its oil told, the flight opened and paid, waiting', /42\.4 for the cargo|21\.2 for the cargo/.test(o1.pre) && !!o1.d && o1.d.g[1] === 640 && o1.d.r[1] === 420 && o1.paid >= 39 && o1.paid <= 41, JSON.stringify(o1) + await text(C, '#deal-form').catch(() => ''));
if (o1.d) {
  const told = await answer(o1, 'tr-accept'); check('Offerland reads who flies it and pays the oil', /By air: Venturia flies it and pays the oil\./.test(told), told);
  check('it accepts the whole order', await until(() => B.evaluate(id => { const d = (G.S.nation.deals || []).find(d => d.id === id); return !!d && d.a === 1 && d.g[1] === 420 && d.r[1] === 640; }, o1.d.id), 10000), JSON.stringify(await B.evaluate(() => G.S.nation.deals)));
  check('and the flight waits no longer', await until(() => C.evaluate(id => { const r = (G.S.nation.air || []).find(r => r.d === id); return !!r && !r.w; }, o1.d.id), 60000), JSON.stringify(await C.evaluate(() => G.S.nation.air || null)));
  await C.evaluate(() => { location.hash = '#airroutes'; G.render(); }); await arp(C, 'fly'); check('it is on Venturia’s board', await until(async () => /Offerland/.test(await text(C, '.arp-board').catch(() => '')) && /[Tt]rade/.test(await text(C, '.arp-board')), 20000), await text(C, '.arp-board').catch(() => ''));
}
const o2 = await order(['iron', 300], ['oil', 200]); check('a second order is offered', !!o2.d, JSON.stringify(o2) + await text(C, '#deal-form').catch(() => ''));
if (o2.d) {
  const had = (await stock(C)).goods; await answer(o2, 'tr-decline');
  check('a no closes its flight and gives the 40 goods back', await until(() => C.evaluate(id => !(G.S.nation.air || []).some(r => r.d === id), o2.d.id), 60000) && (await stock(C)).goods - had >= 39, JSON.stringify({ had, now: await stock(C), air: await C.evaluate(() => G.S.nation.air || null) }));
}
/* the nation's own airline, made in the Airline Studio: its name is asked of the server, kept in the record and seen by others */
await C.evaluate(() => { location.hash = '#airroutes'; G.render(); }); await arp(C, 'line'); await C.waitForSelector('#arp-brand [data-als="open"]'); await C.click('#arp-brand [data-als="open"]');
await C.waitForSelector('#al-st .als-main', { timeout: 20000 }); await C.click('#al-st [data-als="tab"][data-v="name"]'); await C.fill('#als-nm', 'www.air.com'); await C.click('#al-st [data-als="save"]');
check('an airline’s own name passes the same filter', await until(async () => /may not hold a link/.test(await text(C, '#als-nm-why')), 20000) && !(await C.evaluate(() => (G.S.nation.aln || {}).n)), await text(C, '#al-st').catch(() => ''));
await C.fill('#als-nm', 'Venturia Skyways'); await C.click('#al-st [data-als="tab"][data-v="aircraft"]'); await C.click('#al-st [data-als="set"][data-f="c"][data-v="7"]'); await C.click('#al-st [data-als="save"]');
check('named and painted, and Offerland sees it', await until(() => B.evaluate(id => { const n = (G.allNations().find(x => x.id === id) || { n: {} }).n; return !!n.aln && n.aln.n === 'Venturia Skyways' && n.aln.c === 7; }, uidA), 60000), JSON.stringify(await C.evaluate(() => G.S.nation.aln || null)));
await C.screenshot({ path: path.join(OUT, 'ventures-airline.png'), fullPage: true });
check('no page error with airlines', !errors.length, JSON.stringify(errors));

await finish();
