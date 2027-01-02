// Passage (#925; docs/ca-marches.md › Passage), in a real game page on the emulators, in the Forbidden Reach at 4×. The nation has
// three small maps near its capital, laid out with land claims, each with a base, a division and a hex to march to:
//   - through an ally's land (a trade bloc's): the planner names it, the server takes the march, and the ally gets its quiet line
//     once the army is there; the same line on this page, when the ally's army passes: in the notices with no number, and under
//     the map;
//   - around a nation that is no friend, with how much longer that takes;
//   - no way round: the question, and "Go to war with Zatra", which opens a casus belli for Zatra and declares nothing by itself;
//   - the server refuses a march through Zatra's land as a friend's;
//   - dark, and at a phone's width with nothing wider than the screen.
// That nothing of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-passage.test.mjs's and
// test/ca-send.test.mjs's.
//   npm run test:ca-passage
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', ALLY = 'e2e-ally', ZATRA = 'e2e-zatra', P1 = 'e2ePassAAAAAAAAAAAA1';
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
/* three pairs of hexes near the capital (at: a hex to look from, or the nation's own capital), each x and t two apart in a
   straight line, with every land hex round t: each pair a small map of its own, for a division at x and a march to t. And a
   capital for each of the other two nations, away from them. The land between the pairs is nobody's, so no way leads from
   one to another */
const spots = at => O.evaluate(at => {
  const { MAP } = G, n = G.S.nation, cap = at === null ? n.loc.r * MAP.COLS + n.loc.c : at, T = G.territory(), my = T.byId[G.S.uid], nb = (c, d) => MAP.nbr[c * 6 + d], ring = c => [0, 1, 2, 3, 4, 5].map(d => nb(c, d)).filter(x => x >= 0);
  const free = c => MAP.T[c] >= 2 && (T.owner[c] < 0 || T.owner[c] === my), steps = new Map([[cap, 0]]), q = [cap], pairs = [], caps = [], taken = new Set();
  for (let i = 0; i < q.length; i++) { const k = steps.get(q[i]); if (k < 26) for (const x of ring(q[i])) if (!steps.has(x)) { steps.set(x, k + 1); q.push(x); } }
  /* far: no nearer than this to anything taken */
  const clear = (l, far) => { let s = new Set(l); for (let k = 0; k < far; k++) for (const c of [...s]) for (const x of ring(c)) s.add(x); return ![...s].some(c => taken.has(c)); };
  for (const t of q) {
    if (pairs.length === 3) break; const k = steps.get(t); if (k < 8 || k > 18) continue;
    for (let d = 0; d < 3; d++) { const z = nb(t, d), x = z >= 0 ? nb(z, d) : -1, R = ring(t); if (x < 0 || R.length < 6 || R.includes(x)) continue;
      const all = [t, x, ...R, ...ring(x)]; if (ring(x).length < 6 || !all.every(free) || !clear(all, 2)) continue;
      pairs.push({ t, x, z, R, X: ring(x) }); for (const c of all) taken.add(c); break; }
  }
  for (const c of q) { if (caps.length === 2) break; const k = steps.get(c); if (k < 10 || !free(c) || ring(c).length < 6 || ring(c).some(x => !free(x)) || !clear([c, ...ring(c)], 4)) continue; caps.push(c); taken.add(c); }
  return { cap, cols: MAP.COLS, pairs, caps };
}, at);
const roomy = P => !!P && P.pairs.length === 3 && P.caps.length === 2;
await settle(O, async c => roomy(await spots(c))); await establish(O);
await until(async () => (await who(O)).adm, 30000);
const mineRec = async () => { const d = await frGet('nations/' + me); return d && JSON.parse(fieldsText(d.fields) || '{}'); };
await until(async () => !!((await mineRec()) || {}).loc, 20000);
/* the rules let a save grow 1.35 times a day from the last saved figure, so that figure is raised first (as ca-pact-e2e does) */
const grow = async pop => { for (let i = 0; i < 5; i++) { await put('nations/' + me, { pop }, true); await O.evaluate(p => { const n = G.clone(G.S.nation); n.pop = p; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop);
  if (await until(async () => ((await mineRec()) || {}).pop >= pop - 0.1, 8000)) return true; } return false; };
check('the test nation grows to 40 million people', await grow(40));

/* ── 2. an ally, Zatra, and a base with one division at each pair ── */
const place = await spots(null); check('there is room for three small maps and two other nations', roomy(place), JSON.stringify(place).slice(0, 400));
const [A1, B1, C1] = place.pairs, t0 = Date.now() - 60000;
/* A: the ally's land all round t. B: Zatra's. C: Zatra's too, but for a way of the nation's own on one side */
const nbrs = c => O.evaluate(c => [0, 1, 2, 3, 4, 5].map(d => G.MAP.nbr[c * 6 + d]), c);
/* that way: from x by one hex beside z to another beside both z and t */
const aroundZ = await nbrs(C1.z), a = aroundZ.find(c => C1.X.includes(c) && c !== C1.t && !C1.R.includes(c)), nA = a === undefined ? [] : await nbrs(a), b = nA.find(c => aroundZ.includes(c) && C1.R.includes(c));
check('and a way round Zatra’s hex', a !== undefined && b !== undefined, JSON.stringify([C1, a, b]));
const mineLand = [A1.t, A1.x, B1.t, B1.x, C1.t, C1.x, a, b], claims = l => l.map((c, i) => ({ c, t: t0 + i }));
const src = await frGet('nations/' + me), rec = JSON.parse(fieldsText(src.fields)), locOf = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const { z: _z, ...fields } = src.fields;
const save = (uid, n, more) => fetch(root + 'nations/' + uid, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: n.name }, j: { stringValue: JSON.stringify(n) }, cl: { integerValue: String(n.claims.length) }, ...more } }) }).then(r => r.status === 200);
const other = (uid, name, c, pop, land) => { const n = { ...rec, name, capital: name + 'holm', founded: t0 - 5 * 86400000, loc: locOf(c), claims: claims(land), conq: [], log: [], wars: {}, pop, pk: pop, popAt: Date.now(), cities: (rec.cities || []).slice(0, 1).map(x => ({ ...x, c, nm: name + 'holm' })) };
  for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete n[k]; return save(uid, n, { pop: { doubleValue: pop }, army: { doubleValue: 0.1 } }); };
check('an ally, and Zatra, with land of their own in the way', await other(ALLY, 'Brask', place.caps[0], 41, A1.R) && await other(ZATRA, 'Zatra', place.caps[1], 42, [...B1.R, ...C1.R.filter(c => c !== b)]));
await O.evaluate(l => { const n = G.clone(G.S.nation); n.claims = (n.claims || []).concat(l); G.commit(n); G.PG.saveSoon(); }, claims(mineLand));
check('the nation’s own claims are saved', await until(async () => { const r = await mineRec(); return mineLand.every(c => (r.claims || []).some(e => e.c === c)); }, 25000), JSON.stringify(((await mineRec()) || {}).claims).slice(0, 300));
/* a trade bloc, not a defence pact: any alliance is enough */
const now0 = Date.now(), mem = [ALLY, me];
await put('alliances/' + P1, { v: 1, reg: FR, name: 'Harbour League', mo: '', col: '#3A8FD1', ty: 'trade', acc: 'apply', t: now0, fd: ALLY, ld: ALLY, mem: Object.fromEntries(mem.map(u => [u, { t: now0 }])), npc: {}, iv: {}, rq: {}, xp: 0, tt: now0, tr: {}, dn: {}, pj: {}, log: [] });
for (const u of mem) await put('allyOf/' + u, { v: 2, reg: FR, t: 1, s: { trade: P1 }, w: {}, a: '' });
const slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 }), led = c => ({ ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caLedger/' + me, led(36));
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: Object.fromEntries([1, 2, 3].map(i => ['D' + i, { b: 'b' + i, n: i, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(12)] }])) });
for (const [i, P] of place.pairs.entries()) await put(`caForces/${me}/bas/b${i + 1}`, { v: 1, t: t0, reg: FR, c: P.x, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort ' + ['Alder', 'Birch', 'Cedar'][i] });
/* Zatra's army is as large as the nation's, or it would be too small to attack (#839) */
await put('caLedger/' + ZATRA, led(36)); await put('caForces/' + ZATRA, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(36)] } } });
await put(`caForces/${ZATRA}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.caps[1], lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Zatra' });
await O.reload(); await ready(O);
const U = (f, x) => O.evaluate(f, x), sec = () => U(() => { const e = document.querySelector('#map-panel .csn'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
check('the page has the two nations, the alliance and its own army', await until(() => U(([a, z]) => !!G.S.world[a] && !!G.S.world[z] && !!window.EDICTUM_PROBE.caMarches.CMR.all && window.EDICTUM_PROBE.caSend.here() && window.EDICTUM_PROBE.caPassage.friend(a) && !window.EDICTUM_PROBE.caPassage.friend(z), [ALLY, ZATRA]), 40000), JSON.stringify(await U(([a, z]) => [!!G.S.world[a], !!G.S.world[z], window.EDICTUM_PROBE.caSend.here(), window.EDICTUM_PROBE.caPassage.friend(a)], [ALLY, ZATRA])));
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 15000); await until(() => U(() => !!window.EDICTUM_PROBE.caSend.mod()), 20000);
const owners = () => U(([l, ids]) => { const T = G.territory(); return l.map(c => ids.indexOf((T.list[T.owner[c]] || {}).id)); }, [[A1.x, A1.z, A1.t, B1.x, B1.z, B1.t, C1.x, C1.z, C1.t, a, b], [me, ALLY, ZATRA]]);
check('the land is laid out as it was written', await until(async () => (await owners()).join() === '0,1,0,0,2,0,0,2,0,0,0', 20000), (await owners()).join());
const army = async () => doc(await frGet('caForces/' + me)), mar = async id => doc(await frGet(`caForces/${me}/mar/${id}`)), dues = async () => ((await frGet('caDue?pageSize=100')) || { documents: [] }).documents.map(d => ({ id: d.name.split('/').pop(), ...doc(d) }));
const pick = async c => { await U(c => window.EDICTUM_PROBE.caSend.pick(c), c); await until(async () => !!(await O.$('#map-panel [data-csn="mv"]')), 10000); if (await O.$('#map-panel [data-csn="mv"][aria-expanded="false"]')) await O.click('#map-panel [data-csn="mv"]'); await sleep(300); };
const pic = async n => { await O.locator('#map-panel .csn').scrollIntoViewIfNeeded(); await sleep(400); await O.locator('#map-panel .csn').screenshot({ path: `${OUT}/ca-passage-${n}.png` }); };
const D = id => `#map-panel .csn-div[data-id="${id}"]`, sendTo = async id => { await O.click(`${D(id)} [data-csn="send"]`); let m = null; await until(async () => { const d = (await army()).div[id]; m = d.mr ? { id: d.mr, ...(await mar(d.mr)) } : null; return !!m; }, 15000); return m; };

/* ── 3. through the ally's land ── */
await pick(A1.t);
check('the way through the ally’s land is offered, and says whose it is', await until(async () => /It passes through the land of Brask, as a friend\./.test(await sec()), 10000) && !/Go to war with/.test(await sec()), await sec()); await pic('friend');
const M1 = await sendTo('D1'); check('the server takes the march, and knows its host', !!M1 && M1.k === 'mv' && M1.to === A1.t && /f/.test(M1.g) && M1.fr.length === 1 && M1.fr[0].u === ALLY, JSON.stringify(M1) + await sec());
const pass = (await dues()).find(d => d.k === 'pass'); check('an event waits for when it comes onto that land', !!pass && pass.u === me && pass.x === M1.id && pass.at === M1.at[M1.fr[0].i], JSON.stringify(pass));
/* its time put forward, so that it is on the ally's land now (test/ca-send-e2e.mjs): not yet across it */
const by = pass.at - Date.now() + 1500, arr = (await dues()).find(d => d.k === 'arrive' && d.x === M1.id);
await put(`caForces/${me}/mar/${M1.id}`, { at: M1.at.map(x => x - by), dep: M1.dep - by, end: M1.end - by }, true); await put('caDue/' + arr.id, { at: arr.at - by }, true); await put('caDue/' + pass.id, { at: pass.at - by }, true);
const line = async (u, f) => doc(await frGet(`caForces/${u}/pas/${f}`)); await sleep(1600); await U(() => window.claude.use('referee').then(r => r.caResolve()).catch(() => {}));
check('the ally hears of it: whose army, and until when', await until(async () => { const l = await line(ALLY, me); return !!l && l.f === me && l.m.join() === M1.id && l.x === M1.at[M1.fr[0].j + 1] - by; }, 60000), JSON.stringify([await line(ALLY, me), M1.at, by]));
check('the map says where it passes', await until(() => U(() => /It passes through the land of Brask, as a friend\./.test(document.querySelector('#map-panel').innerText)), 15000), (await text(O, '#map-panel')).slice(0, 500));
/* and the same line at this nation, when the ally's army passes: quiet, with no number on the bell */
const fresh = () => U(() => { const n = G.S.nation; return window.EDICTUM_PROBE.caPassage.bell().map(x => [x.txt, x.read]); });
await put(`caForces/${me}/pas/${ALLY}`, { v: 1, t: Date.now(), reg: FR, f: ALLY, a: Date.now() - 60000, x: Date.now() + 20 * 60000, m: ['m1'] });
check('the host sees one quiet line in its notices', await until(async () => { const l = await fresh(); return l.length === 1 && /^Troops of Brask are passing through your land, as your friends, until \d\d:\d\d\.$/.test(l[0][0]) && l[0][1] === true; }, 20000), JSON.stringify(await fresh()));
await U(() => { Object.assign(G.S, { mapSel: null, mapCell: null, mapTarget: null, mapInspect: null }); G.updateMapPanel(); });
check('and one under the map', await until(async () => /Troops of Brask are passing through your land until \d\d:\d\d\. Friends never fight, take a hex or stop on it\./.test(await text(O, '#map-panel')), 10000), (await text(O, '#map-panel')).slice(0, 400));

/* ── 4. around Zatra's ── */
const warBox = () => U(z => { const T = G.territory(), x = T.list[T.byId[z]]; return window.EDICTUM_PROBE.caCasus.warControls(x).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }, ZATRA);
check('a war can be declared on Zatra, by the server’s word too', await until(async () => /Send a casus belli/.test(await warBox()) && await U(z => { const v = window.EDICTUM_PROBE.caPower.CPW.vs.get(z); return !!(v && v.vs && v.vs.out.why === ''); }, ZATRA), 20000), await warBox());
await pick(C1.t);
check('the way round Zatra’s land is offered, with the extra time', await until(async () => /It goes round the land of Zatra, which takes .+ longer\./.test(await sec()), 10000) && /The straight way there crosses Zatra\. Going round takes .+ longer\. Its land is closed to your army: .+ Go to war with Zatra\?/.test(await sec()), await sec()); await pic('round');
const M3 = await sendTo('D3'); check('sent, it keeps to the nation’s own land', !!M3 && M3.g === 'oooo' && M3.h.join() === [C1.x, a, b, C1.t].join() && M3.fr === undefined, JSON.stringify(M3));

/* ── 5. no way round: the question, which opens a declaration against Zatra ── */
await pick(B1.t);
check('with no way round, it says so and asks', await until(async () => /The way there crosses Zatra, and there is no way round\./.test(await sec()), 10000) && !(await O.$('#map-panel .csn-div')), await sec()); await pic('closed');
await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500); await pic('dark'); await O.emulateMedia({ colorScheme: 'light' });
await O.setViewportSize({ width: 375, height: 812 }); await sleep(700);
const wide = await U(() => { const W = document.documentElement.clientWidth, l = [...document.querySelectorAll('#map-panel .csn, #map-panel .csn *')].filter(e => e.getBoundingClientRect().width > 1); return { seen: l.length, over: l.filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName).slice(0, 5) }; });
check('at phone width nothing of it is wider than the screen', wide.seen > 5 && wide.over.length === 0, JSON.stringify(wide)); await O.locator('#map-panel .csn').scrollIntoViewIfNeeded(); await pic('phone'); await O.setViewportSize({ width: 1280, height: 900 }); await sleep(500);
await O.click('#map-panel [data-csn="too"]');
const dlg = () => text(O, '#cas-dlg');
check('“Go to war with Zatra” opens a declaration against Zatra, with its own rules', await until(async () => /A casus belli for Zatra/.test(await dlg()) && /Choose your reason\./.test(await dlg()), 20000), await dlg());
check('and nothing is declared or sent by that alone', (await U(z => !(G.S.nation.wars || {})[z], ZATRA)) && !(await army()).div.D2.mr && !((await frGet('caCasus')) || {}).documents);
await O.keyboard.press('Escape'); check('closed, the plan is where it was', await until(async () => !(await O.$('#cas-dlg')) && /The way there crosses Zatra/.test(await sec()), 8000), await sec());

/* ── 6. once the alliance is over, that land is closed too: the page asks, and the server refuses ── */
const told = await U(([d, h, g, f]) => window.claude.use('civic').then(c => c.request({ op: 'caMarch', rv: window.EDICTUM_PROBE.caDivs.CDV.army.rv, d, h, g, e: {}, f })).then(r => r, e => ({ err: e.message })), ['D2', [B1.x, B1.z, B1.t], 'ofo', { [B1.z]: ZATRA }]);
check('the server lets nobody through the land of a nation that is no friend', /closed to your army/.test(told.err || ''), JSON.stringify(told));

await finish();
