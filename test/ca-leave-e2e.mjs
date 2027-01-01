// Leave, made safe (#852; docs/ca-leave.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - Settings › Edicts has the card Leave in place of Holiday mode, with the days there are and the 24 hours' wait (six real hours in
//     the Reach); asked for, it is in the army record and the saved record, and the first page says so; it can be called off;
//   - its day comes: the division in the field is called home, the summary and the base map say until when, and the War Room and the
//     Armed Forces page have it; the server refuses a march and a casus belli to a computer nation; the army costs the reserve's share;
//   - ended after a question: the record has its end, and a march may set out again;
//   - another nation on leave: its page says until when, and there is no war to declare;
//   - "Going away?" on a phone, put away; dark, and nothing wider than the screen;
//   - in a real region Settings has Holiday mode as it was.
// The division, its march and the base are written to the Reach's database, as in test/ca-war-room-e2e.mjs; so is the day it begins.
//   npm run test:ca-leave
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, FR = 'forbidden', MIN = 60000, HOUR = 60 * MIN;
await clearEmulators();
const base = db => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/`;
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, { method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }) });
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));
const raw = (path, db = FR) => fetch(base(db) + path, { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = async (path, db) => { const d = await raw(path, db); return d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null; };
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encAll(v) } };
const encAll = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
const put = (path, o, some = false) => fetch(base(FR) + path + (some ? '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&') : ''), { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
const view = p => p.evaluate(() => G.S.view), reg = p => p.evaluate(() => G.WAKE().REG.id), goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
const who = p => p.evaluate(() => ({ nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const ask = (p, api, q) => p.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
async function press(p, sel) { for (let i = 0; i < 2; i++) { const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false); await p.click(sel); if (await load) return true; } return false; }

/* ── 1. a player, first in a real region, then in the Reach ── */
const O = await player('owner'), uidO = await open(O); await found(O, 'Ownerland');
/* the card, without the word every part of Settings has that says who it is for */
const card = async () => (await txt(O, '#away-box')).replace(/ all your devices/i, '');
const edicts = async () => { const up = () => O.evaluate(() => { const e = document.getElementById('away-box'); return !!e && e.offsetParent !== null; }); await goTo(O, 'settings/edicts'); if (await until(up, 8000)) return true; await O.click('#sg-tab-edicts', { timeout: 8000 }).catch(() => {}); return until(up, 8000); };
check('a real region has Holiday mode as it was', await edicts() && /^Holiday mode Going away\?/.test(await card()) && !(await O.$('#away-box [data-lve]')), await card());
const A = await player('admin'), uidA = await open(A); await found(A, 'Adminland'); await setClaims(uidA, { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
await until(async () => !(await ask(A, 'admin', { op: 'caCfg' })).err, 20000); await setClaims(uidO, { dc: 'e2e-owner', dcn: 'Owner' });
const role = await ask(A, 'admin', { op: 'setFr', uid: uidO, on: true }); check('the player gets the Forbidden Reach role', role.fr === true, JSON.stringify(role));
await O.reload(); await ready(O); await until(async () => (await who(O)).role, 15000); await goTo(O, 'forbidden'); await until(async () => (await view(O)) === 'forbidden', 15000);
await O.click('.fbr-rules [data-act="fbr-ack"]'); await until(async () => !(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
check('the way in takes them in', await press(O, '.fbr-enter [data-act="fbr-enter"]')); await ready(O);
check('the tab is in the Reach, with a test nation of its own', await until(async () => (await reg(O)) === FR, 25000) && await until(async () => (await who(O)).nation === 'Ownerland', 40000), JSON.stringify(await who(O)));
const me = await O.evaluate(() => G.S.uid); await settle(O); await establish(O);
const mineRec = async () => { const d = await raw('nations/' + me); return d ? JSON.parse(fieldsText(d.fields) || '{}') : {}; }; await until(async () => !!(await mineRec()).loc, 20000);
const grow = async pop => { for (let i = 0; i < 5; i++) { await put('nations/' + me, { pop }, true); await O.evaluate(p => { const n = G.clone(G.S.nation); n.pop = p; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop); if (await until(async () => (await mineRec()).pop >= pop - 0.1, 8000)) return true; } return false; };
check('the test nation grows to 40 million people', await grow(40));

/* ── 2. a base, a division at it and one holding a hex of its own; and another nation ── */
await ready(O);
const way = await O.evaluate(() => { const { MAP } = G, T = G.territory(), my = T.byId[G.S.uid], n = G.S.nation, cap = n.loc.r * MAP.COLS + n.loc.c, nb = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0 && MAP.T[x] >= 2), own = nb(cap).find(x => T.owner[x] === my);
  let ring = new Set([cap]), far = -1; const seen = new Set(ring); for (let k = 0; k < 12 && far < 0; k++) { const next = new Set(); for (const c of ring) for (const x of nb(c)) if (!seen.has(x)) { seen.add(x); next.add(x); } ring = next; if (k >= 7) far = [...ring].find(c => T.owner[c] < 0 && nb(c).length === 6) ?? -1; } return { cap, own, far, cols: MAP.COLS }; });
check('there is a hex of its own, and room for another nation', way.own >= 0 && way.far >= 0, JSON.stringify(way));
const t0 = Date.now(), div = (n, m, c, more = {}) => ({ b: 'b1', n, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [{ m, x: 0, pk: c, u: { 1: c }, wc: 0 }], ...more }), BASES = [{ id: 'b1', hex: way.cap, lv: 5, nm: 'Camp Vigil' }], FOE = 'e2eBrask';
await put('caLedger/' + me, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'boltRifle', mk: 1, c: 300 }, { k: 'build', m: 'landship', mk: 1, c: 200 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: div(1, 'boltRifle', 300), D2: div(2, 'landship', 200, { mr: 'M2' }) } });
await put(`caForces/${me}/mar/M2`, { v: 1, t: t0, reg: FR, div: 'D2', b: 'b1', st: 'in', ar: t0 - HOUR, hd: true, k: 'mv', h: [way.cap, way.own], g: 'o', at: [t0 - 2 * HOUR, t0 - HOUR], dep: t0 - 2 * HOUR, end: t0 - HOUR, sp: 1, m: 1, rp: false, rd: 1, rl: 1, sea: false, to: way.own, fo: '', pt: 0, cs: false, cv: 0, rt: 0 });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: way.cap, lv: 5, at: t0, k: 'camp', w: 'Vigil', nm: 'Camp Vigil', so: 'f' });
const src = await raw('nations/' + me), rec = JSON.parse(fieldsText(src.fields)), other = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - 5 * 864e5, loc: { ...rec.loc, r: Math.floor(way.far / way.cols), c: way.far % way.cols }, claims: [], conq: [], log: [], wars: {}, popAt: t0, cities: (rec.cities || []).slice(0, 1).map(x => ({ ...x, c: way.far, nm: 'Braskholm' })) };
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs', 'away']) delete other[k]; const { z: _z, ...fields } = src.fields;
check('another nation stands in the Reach', (await fetch(base(FR) + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(other) }, army: { doubleValue: 0.1 } } }) })).status === 200);
const TILL = t0 + 30 * HOUR; for (const [u, f] of [[me, { title: 'militia', bases: BASES }], [FOE, { bases: [], lv: TILL }]]) await putSummary(u, { v: 1, t: t0, reg: FR, ...f });
await O.reload(); await ready(O); const lv = async () => ((await doc('caForces/' + me)) || {}).lv || {}, away = async () => (await mineRec()).away || null, near = (x, y, d = 5000) => Math.abs(x - y) < d;

/* ── 3. asked for, and called off ── */
check('the Reach has Leave in place of it, with the days there are and its wait', await edicts() && await until(async () => /^Leave Going away\? Ask for leave, for 14 days at the most, and no more than 21 days in any 60\./.test(await card()), 20000) && (await O.$$('#lve-n option')).length === 14 && /It begins .+, in 6 h/.test(await card()), await card());
await O.locator('#away-box').screenshot({ path: `${OUT}/ca-leave-card.png` }); await O.selectOption('#lve-n', '4'); await O.click('[data-lve="ask"]');
check('asked for: it says when it begins and ends, a day later in the Reach’s time', await until(async () => /^Leave Your leave begins .+ and ends .+ you can be attacked as ever/.test(await card()), 20000), await card());
let X = await lv(); check('it is in the army record, 6 real hours from now and for 24', near(X.a, Date.now() + 6 * HOUR, 60000) && X.b - X.a === 24 * HOUR && !X.on, JSON.stringify(X)); check('and the saved record has the same', await until(async () => { const w = await away(); return w && w.a === X.a && w.b === X.b; }, 25000), JSON.stringify(await away()));
check('a second one is refused', (await ask(O, 'civic', { op: 'caLeave', a: 'ask', n: 1 })).code === 'ca_lv_asked'); await goTo(O, 'nation'); check('the first page says so', await until(async () => /Your leave begins .+, if you are at peace then\./.test(await txt(O, '.lve-n')), 15000), await txt(O, '.lve-n'));
await edicts(); await O.click('[data-lve="sure"]'); check('calling it off asks first', await until(async () => /Call it off\?/.test(await card()), 5000), await card()); await O.click('[data-lve="end"]'); check('called off: the saved record has no holiday', await until(async () => /Going away\?/.test(await card()) && !(await away()), 25000), await card() + JSON.stringify(await away()));

/* ── 4. its day comes ── */
await O.selectOption('#lve-n', '4'); await O.click('[data-lve="ask"]'); await until(async () => (await lv()).a > 0, 20000); X = await lv(); const a1 = Date.now() - 1000, b1 = a1 + 24 * HOUR;
await put('caForces/' + me, { lv: { ...X, a: a1, b: b1 } }, true); await put('caDue/' + X.due, { at: a1 }, true); const res = await O.evaluate(() => window.claude.use('referee').then(a => a.caResolve()).then(r => r, e => ({ err: String(e && e.message) })));
check('it begins', await until(async () => (await lv()).on === true, 30000), JSON.stringify([await lv(), res])); const M2 = await doc(`caForces/${me}/mar/M2`), B1 = await doc(`caForces/${me}/bas/b1`), P = await doc('caPublic/' + me), MP = ((await doc('caBaseMap/' + FR)) || {}).n || {};
check('its division comes home and its base is on Hold', (!M2 || M2.st === 'back') && B1.so === 'h', JSON.stringify([M2 && M2.st, B1.so])); check('everybody can read until when, and the base stays on the map', P.lv === b1 && MP[me].lv === b1 && P.bases.length === 1 && P.title === 'militia', JSON.stringify([P, MP[me]]));
check('the card says until when, with no reload', await until(async () => /^Leave On leave until .+ Nobody can begin a war with you/.test(await card()), 20000), await card()); await O.locator('#away-box').screenshot({ path: `${OUT}/ca-leave-on.png` });
for (const v of ['nation', 'war', 'army']) { await goTo(O, v); check(`and the page ${v}`, await until(async () => /Nobody can begin a war with you until .+ Your divisions stay home\./.test(await txt(O, '.lve-n')), 20000), await txt(O, '.lve-n')); } await sleep(900); await O.screenshot({ path: `${OUT}/ca-leave-army.png` });
const npc = await O.evaluate(() => window.EDICTUM_PROBE.frScen().frsNpcs()[0].id), no = [await ask(O, 'civic', { op: 'caMarch', rv: (await doc('caForces/' + me)).rv, d: 'D1', h: [way.cap, way.own], g: 'oo' }), await ask(O, 'civic', { op: 'caCasus', id: 'cbE2Eleave01', d: npc, r: 'land', m: [{ k: 'sorry' }] })];
check('the server refuses a march and a casus belli', no.map(x => x.code).join() === 'ca_mar_leave,ca_cas_away' && no.every(x => /^Your nation is on leave/.test(x.err)), JSON.stringify(no));
await O.evaluate(() => { const n = G.clone(G.S.nation); G.commit(n); G.PG.saveSoon(); }); const cost = () => O.evaluate(() => { const P = window.EDICTUM_PROBE; return { held: P.caUpkeep.held(), bill: P.caLeave.bill(), on: P.caLeave.on() }; }); check('its army costs what a reserve costs', await until(async () => { const c = await cost(); return c.on && c.held && c.held.lv && c.held.food > 0 && c.bill.food > 0 && c.bill.food < c.held.food / 2; }, 25000), JSON.stringify(await cost()));

/* ── 5. another nation on leave ── */
const visit = id => O.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = id; document.querySelector('.layout').appendChild(b); b.click(); b.remove(); }, id);
await until(() => O.evaluate(id => !!G.S.world[id], FOE), 20000); await visit(FOE); check('another nation on leave: its page says until when', await until(async () => /On leave until /i.test(await txt(O, 'main')), 20000), (await txt(O, 'main')).slice(0, 500));

/* ── 6. ended ── */
await edicts(); await O.click('[data-lve="sure"]'); check('ending it asks first', await until(async () => /You can be attacked again at once/.test(await card()), 5000), await card()); await O.click('[data-lve="end"]');
check('ended: what it had counts, and the saved record has its end', await until(async () => { const v = await lv(), w = await away(); return !v.a && v.l && v.l.length === 1 && w && w.a === a1 && w.b === v.l[0].b; }, 30000), JSON.stringify([await lv(), await away()])); check('nobody reads it any more', (await doc('caPublic/' + me)).lv === undefined && ((await doc('caBaseMap/' + FR)).n[me] || {}).lv === undefined);
const after = await ask(O, 'civic', { op: 'caMarch', rv: (await doc('caForces/' + me)).rv, d: 'D1', h: [way.cap, way.own], g: 'oo' }); check('a division may set out again', after.ok === true, JSON.stringify(after));
await visit(FOE); check('and the other nation still cannot be attacked, with the reason', await until(async () => /Brask is on leave\. Nobody can begin a war with it until it is back\./.test(await txt(O, '.rel-card')), 25000) && !(await O.$('.rel-card [data-act="war-ask"]:not([disabled])')), await txt(O, '.rel-card')); await O.locator('.rel-card').first().screenshot({ path: `${OUT}/ca-leave-foe.png` });

/* ── 7. a phone, in the dark ── */
await O.setViewportSize({ width: 375, height: 812 }); await O.emulateMedia({ colorScheme: 'dark' }); await goTo(O, 'nation'); const seen = () => O.evaluate(() => { const e = document.querySelector('.lve-go'); return !!e && e.offsetParent !== null; });
check('a phone asks before going away', await until(seen, 15000) && /Going away\? Ask for leave a day ahead\./i.test(await txt(O, '.lve-go')), await txt(O, 'main').then(t => t.slice(0, 300))); await O.locator('.lve-go').screenshot({ path: `${OUT}/ca-leave-phone-ask.png` });
await edicts(); await sleep(500); const wide = await O.evaluate(() => { const w = document.documentElement.clientWidth, l = [...document.querySelectorAll('#away-box, #away-box *')]; return { n: l.length, over: l.filter(e => e.getBoundingClientRect().right > w + 1).length, page: document.documentElement.scrollWidth - w }; }); check('nothing is wider than the screen', wide.n > 5 && !wide.over && wide.page <= 0, JSON.stringify(wide)); await O.screenshot({ path: `${OUT}/ca-leave-phone-dark.png` });
await goTo(O, 'nation'); await until(seen, 15000); await O.click('.lve-go [data-lve="later"]'); check('Not now puts it away', await until(async () => !(await seen()), 8000)); await O.reload(); await ready(O); await sleep(1500); check('and it stays away', !(await seen()));
await finish();
