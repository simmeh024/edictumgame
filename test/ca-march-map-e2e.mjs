// Marches and divisions on the map (#836; docs/ca-marches.md › On the map), in a real game page on the emulators, in the
// Forbidden Reach at 4×:
//   - an admin's own test nation, with a base and three divisions (written to the Reach's database: founding a base is
//     test/ca-base-e2e.mjs's), sees a marker with ×3 at its base on the World map;
//   - a division sets out (op caMarch): its arrow is on the open map at once, from the base to the target, with the time it
//     arrives, its marker on the way, and ×2 left at the base; the map's War switch takes them off and brings them back;
//   - an attack and a march going home beside it: each on a line of its own, the panel names all three; Show goes there;
//   - called back it turns home; another arrives, and its marker stands on the hex;
//   - in the dark theme and at a phone's width, with nothing of the panel wider than the screen;
//   - a second tester in the Reach, on the same map, sees the base and nothing else: no arrow, no marker, no word, and every
//     document of the Reach's database that holds anything of the march or the divisions is closed to them.
// That none of it shows in a real region while ca1 is off is the suite ca-dark's; the drawing's rules are
// test/ca-march-map.test.mjs's.
//   npm run test:ca-march-map
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, FR = 'forbidden';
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
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v), who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, reg: G.WAKE().REG.id, view: G.S.view }));
/* into the Reach, by its own page: the terms, then the way in (test/forbidden-enter-e2e.mjs) */
async function enter(p, name) {
  await p.reload(); await ready(p); await until(async () => (await who(p)).role, 15000);
  await goTo(p, 'forbidden'); await until(async () => (await who(p)).view === 'forbidden', 15000);
  await p.click('.fbr-rules [data-act="fbr-ack"]');
  await until(async () => !(await p.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
  for (let i = 0; i < 2; i++) { const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false); await p.click('.fbr-enter [data-act="fbr-enter"]'); if (await load) break; }
  await ready(p);
  const ok = await until(async () => { const w = await who(p); return w.reg === FR && w.nation === name; }, 40000);
  await settle(p); await establish(p);
  return ok;
}

/* ── 1. two testers in the Reach: an admin, and another player ── */
const O = await player('owner'), P = await player('peer');
const uidO = await open(O); await found(O, 'Ownerland');
const uidP = await open(P); await found(P, 'Peerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await setClaims(uidP, { dc: 'e2e-peer', dcn: 'Peer' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const role = await O.evaluate(ids => Promise.all(ids.map(uid => window.claude.use('admin').then(a => a.request({ op: 'setFr', uid, on: true })))).then(r => r.every(x => x.fr === true), e => String(e && e.message || e)), [uidO, uidP]);
check('both have the Forbidden Reach role', role === true, String(role));
const [inO, inP] = await Promise.all([enter(O, 'Ownerland'), enter(P, 'Peerland')]);
check('both are in the Reach with a test nation of their own', inO && inP, JSON.stringify([await who(O), await who(P)]));
const me = await O.evaluate(() => G.S.uid);
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);

/* ── 2. a base on the nation's own land, away from its capital, three divisions, and a road over its own land ── */
const land = () => O.evaluate(() => {
  const { MAP } = G, T = G.territory(), my = T.byId[G.S.uid], X = window.EDICTUM_PROBE.caMarches.core(); if (!X || my === undefined) return null;
  const mine = []; for (let c = 0; c < MAP.N; c++) if (T.owner[c] === my && MAP.T[c] >= 2 && !T.isCap[c]) mine.push(c);
  const cfg = X.marchCfg(() => undefined), p = X.marchPace([{ m: 'landship', u: { 1: 40 } }], X.CAT, cfg), set = new Set(mine), rows = MAP.N / MAP.COLS;
  const roads = []; for (const from of mine) for (const to of mine) { if (from === to || X.marchDist(from, to, MAP.COLS) < 2) continue; const r = X.marchRoute({ from, to, cols: MAP.COLS, rows, groundOf: c => (set.has(c) ? 'o' : ''), p, cfg }); if (r) roads.push(r); }
  if (!roads.length) return { mine: mine.length };
  /* and an attack's: the same road and on, over the border, up to six hexes further from the base, over land. A road that ends
     at the coast may have no way on (a third of them, on nations by the sea), so the longest road with one is taken */
  const on = h => { const out = []; for (let c = h.at(-1); out.length < 6;) { const d = x => X.marchDist(h[0], x, MAP.COLS), n = X.marchNbrs(c, MAP.COLS, rows).filter(x => x >= 0 && !set.has(x) && !T.isCap[x] && MAP.T[x] >= 2 && d(x) >= d(c) && !out.includes(x)).sort((a, b) => d(b) - d(a))[0]; if (n === undefined) break; out.push(c = n); } return out; };
  roads.sort((a, b) => b.h.length - a.h.length); const best = roads.find(r => on(r.h).length) || roads[0], out = on(best.h);
  return { h: best.h, g: best.g, out, cols: MAP.COLS };
});
const L = await until(async () => { const r = await land(); return r && r.h ? r : null; }, 20000) || await land();
check('a road over its own land', !!(L && L.h && L.h.length >= 3 && L.out.length), JSON.stringify(L));
const base = L.h[0], target = L.h.at(-1), t0 = Date.now(), ids = ['Dmap1', 'Dmap2', 'Dmap3'];
const slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 });
await put('caLedger/' + me, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 120 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: Object.fromEntries(ids.map((id, i) => [id, { b: 'b1', n: i + 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(40)] }])) });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: base, lv: 5, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent' });
await putSummary(me, { v: 1, t: t0, reg: FR, bases: [{ id: 'b1', hex: base, lv: 5, nm: 'Fort Ardent' }] });
await goTo(O, 'map');
const look = (p, c, z) => p.evaluate(([c, z]) => window.EDICTUM_PROBE.caMarchMap.view(c, z), [c, z]);
const drawn = p => p.evaluate(() => window.EDICTUM_PROBE.caMarchMap.drawn());
const marks = async (kind, p = O) => ((await drawn(p)) || { marks: [] }).marks.filter(m => m.kind === kind).map(m => [m.c, m.t]);
const shot = (p, name) => p.locator('.map-wrap.map-main').screenshot({ path: `${OUT}/ca-march-map-${name}.png` });
await look(O, base, 12);
check('the World map: a marker at the base says three divisions are there', await until(async () => JSON.stringify(await marks('home')) === JSON.stringify([[base, '×3']]), 30000), JSON.stringify([await marks('home'), base]));
const legend = await O.evaluate(() => [...document.querySelectorAll('.ml-keys [data-ca="ca1"]')].map(e => e.textContent.trim()));
check('and the map key names the arrow and the marker', legend.some(t => /^Your march, with the time it arrives/.test(t)) && legend.some(t => /^Your division: its number, or how many/.test(t)), JSON.stringify(legend));

/* ── 3. a division sets out: its arrow at once ── */
const civic = q => O.evaluate(q => window.claude.use('civic').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.code })), q);
const army = async () => doc(await frGet('caForces/' + me)), mar = async id => doc(await frGet(`caForces/${me}/mar/${id}`));
const r1 = await civic({ op: 'caMarch', rv: (await army()).rv, d: 'Dmap1', h: L.h, g: L.g });
check('the 1st Division sets out: a move', r1.ok === true && r1.k === 'mv', JSON.stringify(r1).slice(0, 300));
const arrow = async id => ((await drawn(O)) || { arrows: [] }).arrows.find(a => a.id === id);
const A = await until(() => arrow(r1.id), 10000), spot = c => O.evaluate(c => { const { MAP } = G, cv = document.querySelector('canvas.map-cv[data-map="main"]'), P = G.MTP(), v = P.viewOf('main', cv), s = P.mapScale(cv, v); return [cv.clientWidth / 2 + (MAP.cx[c] - v.cx) * s, cv.clientHeight / 2 + (MAP.cy[c] - v.cy) * s, s * Math.sqrt(3) * 10]; }, c);
check('its arrow is on the open map, with no reload', !!A && A.k === 'mv' && A.from === base && A.to === target, JSON.stringify(A));
const [bx, by, hw] = await spot(base), [tx, ty] = await spot(target), gap = (p, x, y) => Math.hypot(p[0] - x, p[1] - y);
check('from the base to the target', !!A && gap(A.a, bx, by) < 2 && gap(A.b, tx, ty) < hw * 0.5, JSON.stringify({ A, base: [bx, by], target: [tx, ty], hw }));
const m1 = await mar(r1.id), clock = await O.evaluate(t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }), m1.end);
const time = async id => (((await drawn(O)) || { times: [] }).times.find(t => t.id === id) || {}).t || '';
check('with the time it arrives', new RegExp(`^Arrives ${clock}( tomorrow)? · \\d+ (h|min)`).test(await time(r1.id)), `${await time(r1.id)} (${clock})`);
check('its marker is on the way, and two divisions are left at the base', await until(async () => JSON.stringify([await marks('way'), await marks('home')]) === JSON.stringify([[[-1, '1st']], [[base, '×2']]]), 10000), JSON.stringify([await marks('way'), await marks('home')]));
/* the arrow in the picture itself: what the War switch changes along its road, a point for each pixel of the way. The game
   draws names, cities and camps over the arrow, and on a small nation its own name can cover most of it: at the zoom of the
   steps above the switch changed as few as 13 points of a road, and round the arrow's point, looked at until 24 December
   2026, 11 pixels of 784 (CI). So it is looked at as close as a player can zoom in, where 53 or more showed on every road
   measured. The plates the switch also hides, the division's number and the time, are left out: it is the line that goes */
await look(O, L.h[L.h.length >> 1], 20); await sleep(500);
const plates = ((await drawn(O)) || { marks: [], times: [] }), road = await Promise.all(L.h.map(spot));
const grab = () => O.evaluate(([road, boxes]) => {
  const cv = document.querySelector('canvas.map-cv[data-map="main"]'), k = cv.width / cv.clientWidth, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, out = [];
  for (let i = 1; i < road.length; i++) { const [x0, y0] = road[i - 1], [x1, y1] = road[i], n = Math.round(Math.hypot(x1 - x0, y1 - y0));
    for (let j = 0; j < n; j++) { const x = x0 + (x1 - x0) * j / n, y = y0 + (y1 - y0) * j / n; if (boxes.some(b => x > b.x - 3 && x < b.x + b.w + 3 && y > b.y - 3 && y < b.y + b.h + 3)) continue; const p = (Math.round(y * k) * cv.width + Math.round(x * k)) * 4; out.push(d[p], d[p + 1], d[p + 2], 255); } }
  return out; }, [road, [...plates.marks, ...plates.times].map(m => m.r).filter(Boolean)]);
const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n; };
const war = on => O.evaluate(on => { const el = document.querySelector('[data-wr3map]'), t = el.closest('label').title; if (el.checked !== on) el.click(); return t; }, on);
/* The map also changes by itself: the sea's depth lines and the shade along the coast are worked out in the background and
   come seconds later on a busy machine. So each picture is one that stands still, and a round the map changed in is
   measured again from the picture it ended with */
const still = async () => { let p = await grab(); for (const t = Date.now(); ;) { await sleep(300); const q = await grab(); if (!apart(p, q) || Date.now() - t > 8000) return q; p = q; } };
let on = await still(), title = ''; const rounds = [], SEEN = 25;
for (let ok = false; !ok && rounds.length < 3;) {
  title = await war(false); const none = await until(async () => (await drawn(O)) === null && apart(on, await grab()) > SEEN, 5000), off = await still(), gone = apart(on, off);
  await war(true); const some = await until(async () => (await drawn(O)) !== null && apart(on, await grab()) < gone / 4, 5000), back = await still(), left = apart(on, back);
  ok = none === true && some === true && gone > SEEN && left < gone / 4; rounds.push({ ok, gone, left }); on = back;
}
check('the arrow is in the picture; the map’s War switch takes it off, and brings it back', rounds.at(-1).ok, `${JSON.stringify(rounds)} of ${on.length / 4} points`);
await look(O, base, 12); await sleep(300);
check('which says what it hides', /and your own marches and divisions$/.test(title), title);
await shot(O, 'move');

/* ── 4. an attack over the same road, and one going home on it: side by side, and each named in the panel ── */
const now = Date.now(), leg = m1.at[1] - m1.at[0], atk = [...L.h, ...L.out], far = L.h.map((_, i) => now - 60000 - (L.h.length - 1 - i) * leg);
const way = (div, h, g, at, more) => ({ v: 1, t: now, reg: FR, div, b: 'b1', h, g, at, dep: at[0], end: at.at(-1), sp: m1.sp, m: m1.m, rp: false, rd: m1.rd, rl: m1.rl, sea: false, due: 'none', to: h.at(-1), fo: '', pt: 0, cs: false, cv: 0, rt: 0, ...more });
await put(`caForces/${me}/mar/MmapA`, way('Dmap2', atk, L.g + 'e'.repeat(L.out.length), atk.map((_, i) => now - leg / 2 + i * leg), { st: 'go', k: 'at', fo: 'someone', pt: 1 }));
await put(`caForces/${me}/mar/MmapB`, way('Dmap3', L.h, L.g, far, { st: 'back', k: 'mv', bk: now - 60000, hm: now - 60000 + (L.h.length - 1) * leg }));
{ const f = await army(); f.div.Dmap2.mr = 'MmapA'; f.div.Dmap3.mr = 'MmapB'; await put('caForces/' + me, { div: f.div }, true); }
check('three arrows: a move, an attack and one going home', await until(async () => JSON.stringify(((await drawn(O)) || { arrows: [] }).arrows.map(a => a.k).sort()) === '["at","hm","mv"]', 15000), JSON.stringify(await drawn(O)).slice(0, 500));
const D = await drawn(O), over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, boxes = [...D.marks, ...D.times].map(x => x.r);
check('each on a line of its own beside the others', new Set(D.arrows.map(a => (a.k === 'hm' ? -a.lane : a.lane) || 0)).size === 3, JSON.stringify(D.arrows.map(a => [a.k, a.lane])));
check('a time on each, and no marker or time over another', D.times.length === 3 && ['Attacks', 'Arrives', 'Home'].every(w => D.times.some(t => t.t.startsWith(w + ' '))) && !boxes.some((a, i) => boxes.some((b, j) => j > i && over(a, b))), JSON.stringify([D.times.map(t => t.t), D.marks.map(m => [m.kind, m.t])]));
await O.evaluate(() => { G.S.mapCell = null; G.S.mapSel = null; G.S.mapTarget = null; }); await look(O, target, 9);
const panel = p => text(p, '#map-panel .cmm-panel');
await O.evaluate(() => G.updateMapPanel());
check('the panel names all three and when each is there', await until(async () => { const t = await panel(O); return /1st Division is on its way to a hex .*: there at \d\d:\d\d/.test(t) && /2nd Division is on its way to attack a hex .*: there at \d\d:\d\d/.test(t) && /3rd Division is on its way home to Fort Ardent: there at \d\d:\d\d/.test(t); }, 8000), await panel(O));
await O.click('#map-panel [data-act="cmm-show"]');
check('Show brings the map to it', await until(async () => { const [x, y] = await O.evaluate(() => { const v = G.S.mapViews.main; return [v.cx, v.cy]; }); return O.evaluate(([x, y, cs]) => cs.some(c => Math.hypot(G.MAP.cx[c] - x, G.MAP.cy[c] - y) < 1), [x, y, [base, target, L.out.at(-1)]]); }, 5000));
await look(O, L.h[Math.floor(L.h.length / 2)], 12); await sleep(700); await shot(O, 'three');
await look(O, base, 2.2); await sleep(700); await shot(O, 'far');
check('zoomed out the arrows and markers stay, without writing on the markers', (await drawn(O)).arrows.length === 3 && (await drawn(O)).times.every(t => !/·/.test(t.t)), JSON.stringify(await drawn(O)).slice(0, 400));

/* ── 5. the other tester, on the same map ── */
await goTo(P, 'map'); await until(async () => (await who(P)).view === 'map', 10000); await look(P, base, 12);
check('the other tester sees the base', await until(() => P.evaluate(c => window.EDICTUM_PROBE.caBases.cabAll().some(b => b.hex === c && !b.mine) && window.EDICTUM_PROBE.caBases.drawn() > 0, base), 20000));
await P.evaluate(c => { G.S.mapCell = c; G.updateMapPanel(); }, base); await sleep(800); await shot(P, 'other');
const seen = await P.evaluate(c => { const Q = window.EDICTUM_PROBE.caMarchMap, C = window.EDICTUM_PROBE.caMarches.CMR, V = window.EDICTUM_PROBE.caDivs.CDV; return { here: Q.here(), drawn: Q.drawn(), tip: Q.tip(c), marches: C.all ? C.all.size : null, div: Object.keys((V.army && V.army.div) || {}).length, panel: !!document.querySelector('.cmm-panel'), files: [...document.scripts].filter(s => /lazy-camarchmap/.test(s.src)).length }; }, base);
check('and no arrow, no marker, no word of a division, and its page never fetched the drawing', seen.here === false && seen.drawn === null && seen.tip === '' && seen.marches === 0 && seen.div === 0 && !seen.panel && seen.files === 0, JSON.stringify(seen));
/* every document of the Reach's database that holds anything of the marches or the divisions, wherever it is */
const all = []; const walk = async parent => { const c = await fetch(root.slice(0, -1) + parent + ':listCollectionIds', { method: 'POST', headers: OWNER, body: '{}' }).then(r => r.json());
  await Promise.all((c.collectionIds || []).map(async id => { let next = ''; do { const l = await fetch(`${root.slice(0, -1)}${parent}/${id}?pageSize=300&showMissing=true${next && '&pageToken=' + next}`, { headers: OWNER }).then(r => r.json()); next = l.nextPageToken || ''; await Promise.all((l.documents || []).map(async d => { const path = d.name.split('/documents/')[1]; all.push([path, path + JSON.stringify(d.fields || {})]); await walk('/' + path); })); } while (next); })); };
await walk('');
const told = all.filter(([, s]) => [r1.id, 'MmapA', 'MmapB', ...ids].some(x => s.includes(x))).map(([p]) => p);
check('the database holds the marches and divisions, and nothing public names them', told.includes(`caForces/${me}/mar/${r1.id}`) && told.includes('caForces/' + me) && !told.some(p => /^(nations|nationx|caPublic|regionStatus)\//.test(p)), JSON.stringify([all.length, told]));
/* refused by the rules (the emulator's words: "false for 'get' @ L1509", "No matching allow statements"), not failed for another reason */
const NO = `(x, e) => (/permission|insufficient|false for '(get|list)'|No matching allow/i.test((e && e.code) + ' ' + (e && e.message)) ? 'closed' : x + ': ' + (e && e.message))`;
const got = await P.evaluate(([paths, no]) => { const f = (0, eval)(no); return Promise.all(paths.map(x => G.S.db.doc(x).get().then(() => x + ': read', e => f(x, e)))); }, [told, NO]);
check('every one of those is closed to the other tester', told.length >= 4 && got.every(x => x === 'closed'), JSON.stringify(got));
const lists = await P.evaluate(([uid, no]) => { const f = (0, eval)(no); return Promise.all([['caForces/' + uid + '/mar', 'go'], ['caForces/' + uid + '/bas', 'x'], ['caDue', 'x'], ['caHex', 'x']].map(([c, st]) => G.S.db.collection(c).where('st', '==', st).get().then(() => c + ': read', e => f(c, e)))); }, [me, NO]);
check('and so is asking for the lists of them', lists.every(x => x === 'closed'), JSON.stringify(lists));

/* ── 6. called back, it turns home; the attack aside, a move arrives and its marker stands on the hex ── */
await look(O, L.h[Math.floor(L.h.length / 2)], 12);
const rb = await civic({ op: 'caMarchBack', m: r1.id });
check('called back, its arrow points home', rb.ok === true && await until(async () => { const a = await arrow(r1.id); return !a || a.k === 'hm'; }, 10000), JSON.stringify([rb, await arrow(r1.id)]));
await put(`caForces/${me}/mar/MmapB`, { st: 'in', hd: true, ar: now }, true);
check('the 3rd Division stands on the hex it holds, with no arrow', await until(async () => JSON.stringify(await marks('field')) === JSON.stringify([[target, '3rd']]) && !(await arrow('MmapB')), 10000), JSON.stringify([await marks('field'), target]));
await O.evaluate(c => { G.S.mapCell = c; G.updateMapPanel(); }, target);
check('and the hex’s panel says so', await until(async () => /Your divisions here.*3rd Division holds this hex\./.test(await panel(O)), 5000), await panel(O));

/* ── 7. the dark theme, and a phone's width ── */
await O.emulateMedia({ colorScheme: 'dark' }); await O.evaluate(() => { G.S.mapCell = null; G.S.mapSel = null; G.updateMapPanel(); }); await sleep(900); await shot(O, 'dark');
await O.setViewportSize({ width: 375, height: 812 }); await sleep(600); await look(O, atk[Math.floor(atk.length * 0.7)], 20); await sleep(700);
await O.locator('#map-panel .cmm-panel').scrollIntoViewIfNeeded(); await sleep(400);
const wide = await O.evaluate(() => { const W = document.documentElement.clientWidth, l = [...document.querySelectorAll('.cmm-panel, .cmm-panel *')].filter(e => e.getBoundingClientRect().width > 0); return { n: l.length, over: l.filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName) }; });
check('at phone width nothing of the panel is wider than the screen', wide.n > 6 && wide.over.length === 0, JSON.stringify(wide));
const ph = await drawn(O); check('and the arrows and markers are on the phone’s map', ph.arrows.length >= 1 && ph.marks.length >= 2, JSON.stringify(ph).slice(0, 400));
await O.locator('.map-wrap.map-main').scrollIntoViewIfNeeded(); await sleep(500); await shot(O, 'phone');

await finish();
