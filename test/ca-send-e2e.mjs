// A division for a hex (#826; docs/ca-odds.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - an admin sets the battle's numbers in the portal (CI's stand-in set, tools/ca-balance.mjs), and their own test nation
//     has a base, three divisions of 12, 40 and 25 landships, and an enemy nation next door with one of its own (written to
//     the Reach's database, as in test/ca-hold-e2e.mjs);
//   - tapping a hex of the enemy's on the World map lists the three, each with its odds as a range, one the Best choice, and
//     names nothing of the enemy's army: neither the page nor the server's answer has its division;
//   - one opened shows the four buckets; a number pressed shows its parts and keeps the keyboard's place;
//   - sent, it marches on that hex, and the battle the server fights there has a chance inside the range shown;
//   - a division moves onto the nation's own land from the same panel;
//   - dark, and at a phone's width with nothing wider than the screen.
// That nothing of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-odds.test.mjs's and
// test/ca-send.test.mjs's.
//   npm run test:ca-send
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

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
const slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 }), ids = ['D1', 'D2', 'D3'];
const head = ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 77 }], { now: t0, o: 'e2e' }).head;
await put('caLedger/' + me, { ...head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: Object.fromEntries(ids.map((id, i) => [id, { b: 'b1', n: i + 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot([12, 40, 25][i])] }])) });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.cap, lv: 5, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Secret' });
/* the enemy's own division, in range of its border: four landships against forty */
await put('caLedger/' + FOE, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 4 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + FOE, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { SECRET1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(4)] } } });
await put(`caForces/${FOE}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.best, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Brask' });
/* and what everyone may know of it: its title, and where its base is */
await putSummary(FOE, { v: 1, t: t0, reg: FR, title: 'militia', bases: [{ id: 'b1', hex: place.best, lv: 1, nm: 'Fort Brask' }] });
await O.reload(); await ready(O);
const cas = f => O.evaluate(f, FOE), sec = () => O.evaluate(() => { const e = document.querySelector('#map-panel .csn'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
check('the page follows its own marches, and the war', await until(() => cas(foe => !!window.EDICTUM_PROBE.caMarches.CMR.all && window.EDICTUM_PROBE.caSend.here() && !!G.S.world[foe]), 30000), JSON.stringify(await cas(() => window.EDICTUM_PROBE.caMarches.CMR.err)));
/* as it is read on screen */
const seen = sel => O.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const civicSent = () => O.evaluate(() => window.EDICTUM_PROBE.caSend.CSN.asked), army = async () => doc(await frGet('caForces/' + me)), mar = async id => doc(await frGet(`caForces/${me}/mar/${id}`));

/* ── 3. a hex of the enemy's, tapped on the map ── */
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 15000);
await until(() => O.evaluate(() => !!window.EDICTUM_PROBE.caSend.mod()), 20000);
const target = () => cas(foe => { const M = window.EDICTUM_PROBE.caSend.mod(); if (!M) return -1; const T = G.territory(), en = T.byId[foe]; let best = -1, ms = Infinity;
  for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === en && !T.isCap[c]) { const Z = M.choices(T, c, foe); if (Z.rows.length === 3 && Z.rows[0].w.ms < ms) { ms = Z.rows[0].w.ms; best = c; } } return best; });
await until(async () => (await target()) >= 0, 20000);
const to = await target(); check('a hex of the enemy’s that all three divisions can reach', to >= 0, String(to));
/* a real tap on that hex, where it is drawn: near the map's edge the view cannot put it in the middle */
await O.evaluate(c => window.EDICTUM_PROBE.caMarchMap.view(c), to); await sleep(900);
const tapHex = async c => {
  const cv = O.locator('canvas.map-cv[data-map="main"]'); await cv.scrollIntoViewIfNeeded();
  const [x, y] = await O.evaluate(c => {
    const { MAP } = G, cv = document.querySelector('canvas.map-cv[data-map="main"]'), P = G.MTP(), v = P.viewOf('main', cv), s = P.mapScale(cv, v), r = cv.getBoundingClientRect();
    window.e2eTap = null; document.addEventListener('pointerdown', e => { const q = cv.getBoundingClientRect(); window.e2eTap = { on: e.target.tagName + '.' + String(e.target.className.baseVal ?? e.target.className), off: [Math.round(e.clientX - q.left - q.width / 2), Math.round(e.clientY - q.top - q.height / 2)], there: cv.isConnected }; }, { capture: true, once: true });
    return [r.left + cv.clientWidth / 2 + (MAP.cx[c] - v.cx) * s, r.top + cv.clientHeight / 2 + (MAP.cy[c] - v.cy) * s];
  }, c);
  await O.mouse.click(x, y);
};
/* what a tap did that did not choose the hex: where it landed, and what on the map took it (a story's pin, a find, a route) */
const tapSays = () => O.evaluate(() => {
  const S = G.S, cv = document.querySelector('canvas.map-cv[data-map="main"]');
  return JSON.stringify({ tap: window.e2eTap, look: S.mapInspect, own: S.mapCell, target: S.mapTarget, story: S.nwsOpen, find: S.flSel, trade: S.trSel, site: S.mapSite, window: [innerWidth, innerHeight, scrollY],
    pins: ((cv._nws || {}).items || []).map(i => [Math.round(i.x - cv.clientWidth / 2), Math.round(i.y - cv.clientHeight / 2), i.c]) });
});
/* On GitHub (26 Dec 2026, twice, then not again on the same code) the one tap chose nothing at all, and the log did not say
   why; here 78 of 78 taps reached the map. So at most three taps, and every miss is in the log, with what took it */
const missed = [];
for (let k = 0; k < 3; k++) {
  await tapHex(to); if (await until(async () => (await O.evaluate(() => window.EDICTUM_PROBE.caSend.cell())) === to, 3000)) break;
  missed.push(await tapSays());
}
check('a tap on it chooses it', missed.length < 3, missed.length ? `MISSED ${missed.length}: ${missed.join(' ')}` : 'the first one');
check('the panel lists the divisions that can attack it, each with its odds', await until(async () => ((await sec()).match(/\d+ to \d+%/g) || []).length === 3, 25000), (await sec()).slice(0, 900));
const list = await sec();
check('one is the Best choice: the forty landships', (list.match(/Best choice/gi) || []).length === 1 && /Best choice/i.test(await seen('#map-panel .csn-div[data-id="D2"]')), list.slice(0, 900));
check('with readiness, the way and what counts there', /Readiness 3 of \d, grade I · \d+ hex(es)?, there in .+ \(\d\d:\d\d/.test(list) && /Against it: .*untried/.test(list), list.slice(0, 900));
check('at war: nothing holds the order back', !/not at war|truce/.test(list), list.slice(0, 300));
check('and what is known of the enemy, in words', /Brask is a Militia\. Its Home Guard here is worth \d+; its divisions are not known to you, so the odds are a range\./.test(list), list.slice(0, 500));
const answer = await O.evaluate(() => { const q = [...window.EDICTUM_PROBE.caSend.CSN.q.values()].pop(); return q && q.r; });
check('the server’s answer names nothing of its army', !!answer && answer.ok === true && !/SECRET1|Fort Brask|"div"/.test(JSON.stringify(answer)) && !/SECRET1|Fort Brask/.test(list), String(JSON.stringify(answer)).slice(0, 600));
const asked = await civicSent(); await O.evaluate(() => { for (let i = 0; i < 5; i++) G.updateMapPanel(); }); await sleep(500);
check('drawn again, it asks nothing again', (await civicSent()) === asked, String(await civicSent()));

/* ── 4. one opened: the four buckets, and a number's parts ── */
const D = id => `#map-panel .csn-div[data-id="${id}"]`, pic = async n => { await O.locator('#map-panel .csn').scrollIntoViewIfNeeded(); await sleep(400); await O.locator('#map-panel .csn').screenshot({ path: `${OUT}/ca-send-${n}.png` }); };
await pic('list');
await O.click(`${D('D2')} [data-csn="div"]`);
check('one opened shows the four buckets for both sides', await until(async () => /You Brask Forces .+ Situation .+ Ground .+ Support .+ Strength in all .+/.test(await seen(`${D('D2')} .csn-t`)), 8000), await seen(D('D2')));
await O.focus(`${D('D2')} [data-p="df"]`); await O.keyboard.press('Enter');
check('a number pressed shows what it is made of: the enemy’s only as far as known', await until(async () => /At best its Home Guard alone: .+ At worst one division with everything Brask may have.+it is a Militia, so all its forces together are under 100\..*nobody can tell you yet/.test(await seen('#csn-part')), 8000), await seen(D('D2')));
check('and the keyboard keeps its place', await O.evaluate(() => document.activeElement && document.activeElement.dataset.p === 'df' && document.activeElement.getAttribute('aria-expanded') === 'true'));
await O.click(`${D('D2')} [data-p="af"]`);
check('one’s own, battalion by battalion', await until(async () => /Landship Mk 1: 40 units worth/.test(await seen('#csn-part')), 8000), await seen('#csn-part'));
await pic('open');
await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500); await pic('dark'); await O.emulateMedia({ colorScheme: 'light' });
await O.setViewportSize({ width: 375, height: 812 }); await sleep(700);
await O.locator('#map-panel .csn').scrollIntoViewIfNeeded(); await sleep(400);
const wide = await O.evaluate(() => { const W = document.documentElement.clientWidth, seen = [...document.querySelectorAll('#map-panel .csn, #map-panel .csn *')].filter(e => e.getBoundingClientRect().width > 1); return { seen: seen.length, over: seen.filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName).slice(0, 5) }; });
check('at phone width nothing of it is wider than the screen', wide.seen > 40 && wide.over.length === 0, JSON.stringify(wide));
await pic('phone'); await O.setViewportSize({ width: 1280, height: 900 }); await sleep(500);

/* ── 5. sent: it marches, and the battle's chance is inside the range shown ── */
const range = answer.d.D2.p;
await O.click(`${D('D2')} [data-csn="send"]`);
check('sent, the page says when it is there', await until(() => O.evaluate(() => /The 2nd .+ is on its way to attack\. It is there at \d\d:\d\d/.test(document.body.innerText)), 15000), (await sec()).slice(0, 600));
const sent = (await army()).div.D2, M = sent.mr && await mar(sent.mr);
check('the server has the march: an attack on that hex, a readiness point spent', !!M && M.k === 'at' && M.to === to && M.fo === FOE && sent.rd.p === 2, JSON.stringify([sent, M]).slice(0, 500));
check('it is off the list, and counted as on its way', await until(async () => { const t = await sec(); return /1 division is on the way somewhere/.test(t) && !(await O.$(D('D2'))); }, 15000), (await sec()).slice(0, 600));
/* its time put forward to now (test/ca-hold-e2e.mjs) */
const by = M.end - Date.now() + 500, look = ((doc(await frGet('caDue/' + M.due)).d || {}).wn || {}).i, seen0 = look && doc(await frGet('caDue/' + look));
check('and it will be looked at on its way: the enemy’s border patrols (#856)', !!seen0 && seen0.k === 'warn' && seen0.at < M.end && seen0.at > M.at.at(-2), JSON.stringify(seen0));
if (look) await put('caDue/' + look, { at: seen0.at - by }, true); await put('caDue/' + M.due, { at: M.end - by }, true); await put(`caForces/${me}/mar/${sent.mr}`, { at: M.at.map(x => x - by), dep: M.dep - by, end: M.end - by }, true);
let won = null;
check('the battle is fought', await until(async () => { won = await mar(sent.mr); return !!won.bt && won.st !== 'go'; }, 60000), JSON.stringify(won).slice(0, 400));
check('at a chance inside the range shown', won.p >= range[0] - 1e-9 && won.p <= range[1] + 1e-9, JSON.stringify([won.p, range]));

/* ── 6. a move, from the same panel ── */
const home = await cas(() => { const T = G.territory(), M = window.EDICTUM_PROBE.caSend.mod(), my = T.byId[G.S.uid]; for (let c = 0; c < G.MAP.N; c++) if (T.owner[c] === my && !T.isCap[c] && M.choices(T, c, '').rows.some(r => r.id === 'D3')) return c; return -1; });
await O.evaluate(c => window.EDICTUM_PROBE.caSend.pick(c), home);
await until(async () => !!(await O.$('#map-panel [data-csn="mv"]')), 10000); await O.click('#map-panel [data-csn="mv"]');
check('on the nation’s own land: the divisions that can move there, with their time', await until(async () => /3rd .+ hex(es)?, there in .+ in supply here/.test(await sec()), 8000), (await sec()).slice(0, 600));
await O.click(`${D('D3')} [data-csn="send"]`);
const moved = await until(async () => { const d = (await army()).div.D3; return !!d.mr && (await mar(d.mr)).k === 'mv'; }, 15000);
check('sent, it moves there and spends no readiness', moved && (await army()).div.D3.rd.p === 3, JSON.stringify((await army()).div.D3));

await finish();
