// The War Room (#861; docs/ca-war-room.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - quiet first: the page is in the menu, in the war office's place, and says of each thing that there is none;
//   - then the player's test nation has two bases, one of them under siege, and four divisions: one tired, one behind the
//     current mark, one on its way to attack and one going home; an enemy next door, a war with a score, an attack its border
//     patrols have seen, and more battles in the last day than the page follows by itself. All of it is written to the
//     Reach's database (as in test/ca-warnings-e2e.mjs), and every section shows it;
//   - Order home is pressed there, on the server; a thing that changes shows with no reload; the menu's number is the map's;
//   - in the dark theme, and at a phone's width: one list, the wars folded, nothing wider than the screen.
// That a real region keeps its war office while ca1 is off is the suite ca-dark's; the words are test/ca-war-room.test.mjs's.
//   npm run test:ca-war-room
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { blueprintOf, designNext } from '../functions/ca-designs.js';
import { warFought, warNew, warSpans } from '../functions/ca-war-core.js';
import CONFIG from '../functions/ca-config.json' with { type: 'json' };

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
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2, 'alert.bonus': 0.25 }, note: 'The War Room for the e2e suite' });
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

/* ── 2. quiet: no base, no war ── */
const MIN = 60000, HOUR = 60 * MIN;
const text = (sel, p = O) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel), sec = async id => { const l = O.locator('#cwm-' + id); if (!(await l.count())) return ''; await l.scrollIntoViewIfNeeded(); return text('#cwm-' + id); };
const menu = () => O.evaluate(() => [...document.querySelectorAll('.nav [data-act="go"][data-v]')].map(b => b.dataset.v));
const VALS = { ...Object.fromEntries(Object.entries(CONFIG.entries).map(([k, e]) => [k, e.def])), ...STAND_IN };
check('the War Room is in the menu, after Diplomacy', await until(async () => { const m = await menu(); return m.includes('war') && m.indexOf('war') > m.indexOf('diplomacy'); }, 15000), (await menu()).join());
await O.evaluate(() => document.querySelector('.nav [data-act="go"][data-v="war"]').click());
check('its page opens from there, and the menu marks it', await until(async () => (await view(O)) === 'war' && !!(await O.$('#cwm-muster')) && (await O.evaluate(() => { const b = document.querySelector('.nav [data-v="war"]'); return b.getAttribute('aria-current') === 'page' || /\bon\b/.test(b.className); })), 25000), await text('main'));
check('with no base and no war it says so', /You have no military base yet, so no division\./.test(await sec('muster')) && /You are at war with nobody, and nobody demands anything of you\./.test(await sec('wars')) && /No base or capital of yours is under siege, and you besiege none\./.test(await sec('sieges')) && /Units lost None No battle of yours\./.test(await sec('losses')), [await sec('muster'), await sec('wars'), await sec('sieges'), await sec('losses')].join(' | '));
await O.locator('.cwm').scrollIntoViewIfNeeded(); await O.screenshot({ path: `${OUT}/ca-war-room-quiet.png`, fullPage: true });

/* ── 3. an army, an enemy next door, a war, and all that goes with it ── */
const place = await enemySpot(null).catch(e => ({ best: -1, err: String(e) }));
check('there is room for an enemy nation five hexes from the capital, with a way to its land', place.best >= 0, JSON.stringify(place));
const second = await O.evaluate(cap => { const { MAP } = G, T = G.territory(), my = T.byId[G.S.uid]; for (let d = 0; d < 6; d++) { const x = MAP.nbr[cap * 6 + d]; if (x >= 0 && MAP.T[x] >= 2 && T.owner[x] === my && !T.isCap[x]) return x; } return -1; }, place.cap);
check('and a second hex of the nation’s own for its other base', second >= 0, String(second));
const mine = await frGet('nations/' + me), rec = JSON.parse(fieldsText(mine.fields)), t0 = Date.now(), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const foe = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - 5 * 86400000, loc: at(place.best), claims: [], conq: [], log: [], cities: (rec.cities || []).slice(0, 1).map(c => ({ ...c, c: place.best, nm: 'Braskholm' })), wars: { [me]: { t: t0 - 2000, g: 'c' } } };
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete foe[k];
const { z: _z, ...fields } = mine.fields;
const wrote = await fetch(root + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(foe) }, army: { doubleValue: 0.1 } } }) });
check('the enemy nation is in the Reach, at war with the test nation', wrote.status === 200, String(wrote.status));
/* the way from the base to a hex of the enemy's, by land, and the hexes of one's own the enemy asks for */
const way = await O.evaluate(([base, foe, n]) => { const { MAP } = G, T0 = G.territory(), w = G.S.world; void w; const nb = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0 && MAP.T[x] >= 2), my = T0.byId[G.S.uid], at = new Map([[base, -1]]), q = [base]; let end = -1;
  while (q.length && end < 0) { const c = q.shift(); for (const x of nb(c)) if (!at.has(x) && T0.owner[x] === my) { at.set(x, c); q.push(x); } else if (!at.has(x) && T0.owner[x] !== my && at.size > n) { at.set(x, c); end = x; break; } }
  const h = []; for (let c = end; c >= 0; c = at.get(c)) h.unshift(c); const own = [...at.keys()].filter(c => T0.owner[c] === my && !T0.isCap[c]); return { h, own }; }, [place.cap, place.best, 4]);
check('and a road over the nation’s own land to the hex beyond it', way.h.length >= 2 && way.own.length >= 4, JSON.stringify(way));
const slot = (m, c, mk = 1) => ({ m, x: 0, pk: c, u: { [mk]: c }, wc: 0 }), div = (b, n, m, c, more = {}) => ({ b, n, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(m, c)], ...more });
const design = (m, k) => { let r = blueprintOf(m); for (let i = 0; i < k; i++) r = designNext(r, i % 6, { sb: 0.01 }); return r; };
await put('caLedger/' + me, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'boltRifle', mk: 1, c: 90 }, { k: 'build', m: 'landship', mk: 1, c: 40 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: div('b1', 1, 'boltRifle', 30, { rd: { gr: 1, p: 1, t: t0 } }), D2: div('b2', 2, 'boltRifle', 40), D3: div('b1', 3, 'landship', 20, { mr: 'M3' }), D4: div('b1', 4, 'landship', 10, { mr: 'M4' }) } });
await put(`caForces/${me}/des/boltRifle`, { v: 1, t: t0, ...design('boltRifle', 2), reg: FR });
const leg = 10 * MIN, h = way.h, g = 'o'.repeat(Math.max(0, h.length - 2)) + 'e', mar = (id, d, hs, gs, ats, more) => put(`caForces/${me}/mar/${id}`, { v: 1, t: t0, reg: FR, div: d, b: 'b1', h: hs, g: gs, at: ats, dep: ats[0], end: ats.at(-1), sp: 1, m: 1, rp: false, rd: 1, rl: 1, sea: false, due: 'due' + id, to: hs.at(-1), fo: '', pt: 0, cs: false, cv: 0, rt: 0, ...more });
const hs4 = h.slice(0, 2);
await mar('M3', 'D3', h, g, h.map((_, i) => t0 - 2 * MIN + i * leg), { st: 'go', k: 'at', fo: FOE, pt: 1 }); await mar('M4', 'D4', hs4, 'o', [t0 - 30 * MIN, t0 - 20 * MIN], { st: 'back', k: 'mv', bk: t0 - 2 * MIN, hm: t0 + 8 * MIN });
await put('caDue/dueM3', { reg: FR, k: 'arrive', at: t0 - 2 * MIN + (h.length - 1) * leg, dep: t0 - 2 * MIN, t: t0, u: me, x: 'M3' }); await put('caDue/dueM4', { reg: FR, k: 'home', at: t0 + 8 * MIN, dep: t0 - 2 * MIN, t: t0, u: me, x: 'M4' });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.cap, lv: 5, at: t0, k: 'camp', w: 'Vigil', nm: 'Camp Vigil' });
await put(`caForces/${me}/bas/b2`, { v: 1, t: t0, reg: FR, c: second, lv: 3, at: t0 + 1, k: 'fort', w: 'Aquila', nm: 'Fort Aquila', sg: { by: FOE, m: 'MSIEGE', t: t0 - 10 * MIN, end: t0 + 95 * MIN, due: 'none' } });
await put('caPublic/' + me, { v: 1, t: t0, reg: FR, title: 'militia', bases: [{ id: 'b1', hex: place.cap, lv: 5, nm: 'Camp Vigil' }, { id: 'b2', hex: second, lv: 3, nm: 'Fort Aquila' }] });
await put(`caForces/${FOE}/bas/b1`, { v: 1, t: t0, reg: FR, c: place.best, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Brask' });
await put('caPublic/' + FOE, { v: 1, t: t0, reg: FR, title: 'militia', bases: [{ id: 'b1', hex: place.best, lv: 1, nm: 'Fort Brask' }] });
/* the war: they ask for two hexes, have won two battles and one of the hexes, and lost one battle */
const PAIR = [me, FOE].sort().join('~'), asks = way.own.slice(-2); let W = warNew({ id: 'cbE2Ewarroom', reg: FR, p: PAIR, u: FOE, un: 'Brask', d: me, dn: 'Ownerland', m: [{ k: 'hex', c: asks }], r: 'land', a: 0 }, asks, t0 - 1500, warSpans(VALS, ms => Math.round(ms / 4)));
W = warFought(W, { u: FOE, t: t0 - 1000, c: asks[0], took: true }); W = warFought(W, { u: FOE, t: t0 - 900, c: asks[0], took: false }); W = warFought(W, { u: me, t: t0 - 800, c: asks[1], took: false }); await put('caWars/' + PAIR, W);
/* an attack the border patrols have seen, and ten battles of the last day beside one of the day before */
await put(`caForces/${me}/wrn/MSEEN1`, { v: 1, t: t0, reg: FR, l: 1, sn: t0, c: asks[1], end: t0 + 25 * MIN, f: FOE });
const report = (id, ago, l, more = {}) => put(`caForces/${me}/rep/${id}`, { v: 1, reg: FR, k: 'at', s: 'a', o: FOE, c: place.best, at: t0 - ago, t: t0 - ago, w: l < 3, p: 55, q: 40, ls: '', g: { terrain: 'plains', forest: false }, me: { d: 'D3', n: 3, ty: 'tanks', u: [{ i: 0, m: 'landship', mk: 1, c: 40, l }], k: l * 2, w: l * 3, xg: 0.1, rd: { p: 2, m: 3 }, f: {} }, him: { n: 1, ty: 'infantry', u: [{ b: 'infantry', m: ['boltRifle'], lo: 0, hi: 24 }] }, ...more });
for (let i = 0; i < 10; i++) await report('old' + i, (i + 1) * 20 * MIN, i % 4); await report('before', 26 * HOUR, 30);   /* 0+1+2+3+0+1+2+3+0+1 = 13 lost of what is left and that; eight won */
await O.reload(); await ready(O);
const known = () => O.evaluate(f => { const P = window.EDICTUM_PROBE; return { wars: P.caWarnings.war(), warn: P.caWarnings.CWN.all.size, foe: !!G.S.world[f], mar: P.caMarches.CMR.all ? P.caMarches.CMR.all.size : -1, reps: P.caPopup.CRP.all.length }; }, FOE);
check('the page follows all of it', await until(async () => { const k = await known(); return k.wars && k.warn === 1 && k.foe && k.mar === 2 && k.reps === 8; }, 40000), JSON.stringify(await known()));

/* ── 4. every section, with what is so ── */
await goTo(O, 'war'); await until(async () => (await view(O)) === 'war' && !!(await O.$('#cwm-muster')), 20000);
check('the muster: readiness, a division that has less, and when its next point comes', await until(async () => /Readiness 1\d of 12 points|Readiness 10 of 12 points/i.test(await sec('muster')) && /1st Division: 1 of 3, the next in /.test(await sec('muster')), 20000), await sec('muster'));
check('refits due: the battalions behind the mark of their model', await until(async () => /Refits due 2 battalions In 2 divisions, behind the current mark of their models\./i.test(await sec('muster')), 15000), await sec('muster'));
check('and the warnings: an attack on its way, and the siege', /Warnings 2 warnings Troops of Brask are coming to your land .+: there in 2\d min\. Fort Aquila is under siege\. The final storm comes in 1 h/i.test(await sec('muster')), await sec('muster'));
check('the war, open, with its score, the demand and the battles', await until(async () => !!(await O.$('#cwm-wars details.front[open]')) && /Brask holds 1 of the 2 hexes it demands of you\./.test(await sec('wars')) && /You have won one battle, Brask 2 battles\./.test(await sec('wars')) && !!(await O.$('#cwm-wars .cwr-bar')), 15000), await sec('wars'));
const M = await sec('marches');
check('the attack that is coming, with when, the alert’s place and the map', /Coming to your land Troops of Brask 2\d min Coming to your land .+: there at \d\d:\d\d/i.test(M), M);
check('its own marches, the next to arrive first', /Your own 4th Division Going home .+ 3rd Division Attacking On its way to attack .+Order home/i.test(M) && /2 divisions are at their bases\./.test(M), M);
check('the siege of its base, with what lifts it', /Fort Aquila Under siege Brask besieges it\. The final storm comes in 1 h.+Win its hex back before then/i.test(await sec('sieges')), await sec('sieges'));
check('today’s losses: ten battles, the two beyond the eight it follows read for it, and none of the day before', await until(async () => /In the last 21 hours\. Units lost 13 of 143 10 battles, 8 won\. Landship: 13\. 26 soldiers killed, 39 wounded\. In your defence 33 more units can be destroyed for now\. Beyond that yours are battered, not lost\. Hexes lost 0 of 28 The most you can lose in 21 hours/.test(await sec('losses')), 15000), await sec('losses'));
check('with the day’s limit on the hexes it takes, once on the page', (await O.$$('.cwm .gs-meter')).length === 1 && !!(await O.$('#cwm-losses .gs-meter')), await sec('losses'));
await O.click('#cwm-losses details[data-uxk="fights"] > summary'); check('and the battles, each to see again', await until(async () => (await O.$$('#cwm-losses [data-crp="see"]')).length === 10, 10000), await sec('losses'));
await O.locator('#cwm-losses [data-crp="see"]').first().click(); check('See the battle opens it', await until(() => O.evaluate(() => !!document.getElementById('crp-dlg')), 10000)); await O.keyboard.press('Escape'); await until(() => O.evaluate(() => !document.getElementById('crp-dlg')), 5000);
check('the regular army comes last, with its cards', await O.evaluate(() => { const a = document.querySelector('.cwm-old'), b = document.getElementById('cwm-losses'); return !!a && !!(b.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) && !!a.querySelector('.wo-strip'); }));
await O.click('#cwm-losses details[data-uxk="fights"] > summary'); await O.evaluate(() => window.scrollTo(0, 0)); await sleep(300); await O.screenshot({ path: `${OUT}/ca-war-room.png`, fullPage: true });

/* ── 5. news with no reload, and Order home from here ── */
await put(`caForces/${me}/wrn/MSEEN2`, { v: 1, t: t0, reg: FR, l: 1, sn: t0, c: asks[0], end: Date.now() + 15 * MIN, f: FOE });
check('a second attack seen is there by itself, the nearest first', await until(async () => /Coming to your land Troops of Brask 1\d min .+Troops of Brask 2\d min/i.test(await sec('marches')) && /3 warnings/.test(await sec('muster')), 15000), await sec('marches'));
await O.click('#cwm-wars details.front > summary'); await sleep(200); await put(`caForces/${me}/bas/b2`, { sg: null, sl: { by: FOE, t: Date.now(), how: 'left' } }, true);
check('a siege lifted is gone by itself, and a war the player folded stays folded, its score in one line', await until(async () => /No base or capital of yours is under siege/.test(await sec('sieges')), 15000) && !(await O.$('#cwm-wars details.front[open]')) && /Score \d+ against you · 1 of 2 demanded hexes theirs · ends in /.test(await sec('wars')), await sec('wars'));
await O.click('#cwm-marches [data-cdv="home"][data-id="D3"]'); check('Order home asks first', await until(async () => /Order the 3rd Division home Leave it there/.test(await sec('marches')), 5000), await sec('marches'));
await O.click('#cwm-marches [data-cdv="home-go"][data-id="D3"]'); check('and the server turns it round', await until(async () => (doc(await frGet(`caForces/${me}/mar/M3`))).st === 'back' && /3rd Division Going home/i.test(await sec('marches')), 25000), JSON.stringify([doc(await frGet(`caForces/${me}/mar/M3`)), await sec('marches')]));
await O.reload(); await ready(O); await goTo(O, 'war'); check('folded still after a reload', await until(async () => !!(await O.$('#cwm-wars details.front:not([open])')), 25000)); await O.click('#cwm-wars details.front > summary'); await sleep(200);

/* ── 6. the dark theme, and a phone ── */
await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500); await O.screenshot({ path: `${OUT}/ca-war-room-dark.png`, fullPage: true }); await O.emulateMedia({ colorScheme: 'light' });
/* as on a device where the player has folded nothing yet */
await O.evaluate(() => { const f = G.UX.UXP.data.folds; for (const k of Object.keys(f)) if (/^native:war:/.test(k)) delete f[k]; for (const k of Object.keys(sessionStorage)) if (/^edictum\.ux:/.test(k)) { const d = JSON.parse(sessionStorage.getItem(k)); d.folds = {}; sessionStorage.setItem(k, JSON.stringify(d)); } }); await O.setViewportSize({ width: 375, height: 812 }); await O.reload(); await ready(O); await goTo(O, 'war');
check('on a phone the war is folded, its score in its line', await until(async () => !!(await O.$('#cwm-wars details.front:not([open])')) && /Brask .*Score \d+ against you/.test(await sec('wars')), 25000), await sec('wars'));
const tops = await O.evaluate(() => ['cwm-muster', 'cwm-wars', 'cwm-marches', 'cwm-sieges', 'cwm-losses'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + scrollY)]; }));
check('and so are the regular army’s cards', await O.evaluate(() => { const d = document.querySelector('.cwm-old details'); return !!d && !d.open; }));
check('everything in one list, the muster first', tops.every((r, i) => !i || (r[1] > tops[i - 1][1] && r[0] === tops[1][0])), JSON.stringify(tops));
for (const id of ['muster', 'wars', 'marches', 'sieges', 'losses']) await sec(id);
await O.click('#cwm-wars details.front > summary'); await sleep(300);
const wide = await O.evaluate(() => { const w = document.documentElement.clientWidth, l = [...document.querySelectorAll('.cwm *')].filter(e => e.getBoundingClientRect().width > 1 && !e.closest('.cwm-old')); return { n: l.length, over: l.filter(e => e.getBoundingClientRect().right > w + 1).map(e => e.className || e.tagName).slice(0, 6), page: document.documentElement.scrollWidth - w }; });
check('nothing of it is wider than the screen', wide.n > 60 && !wide.over.length && wide.page <= 0, JSON.stringify(wide));
await O.click('#cwm-wars details.front > summary'); await O.evaluate(() => window.scrollTo(0, 0)); await sleep(300); await O.screenshot({ path: `${OUT}/ca-war-room-phone.png`, fullPage: true });

await finish();
