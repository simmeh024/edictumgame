// Spies in the fog of war (#853; docs/ca-spies.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - an admin sets the numbers in the portal (made-up ones), and their own test nation gathers intelligence on another nation
//     there, which has a division, a base and a summary of its own (written to the Reach's database, as in
//     test/ca-hold-e2e.mjs);
//   - the file: the page asks for it once the mission is saved, and shows ranges and models. Neither the page, its record nor
//     the server's document has the enemy's division, its size or its strength;
//   - the file is the spy's alone, and the secret its ranges hang on nobody's: both are closed to a second player's page;
//   - hostile missions: counted beside the operation, the third of a week refused by the page; and one the page did not know
//     to be too many refused by the server with the save that carries it, taken back out of the record with its cost, after
//     which saving goes on;
//   - in the odds of an attack the file is what the panel goes by; dark, and at a phone's width with nothing wider than it.
// That nothing of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-spies.test.mjs's.
//   npm run test:ca-spies
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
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

/* ── 1. an admin, who sets the numbers in the portal, and their own test nation in the Reach ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
/* a second admin, who stays in the real world: a test nation's account has no console */
const A = await player('admin');
await setClaims(await open(A), { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
const admin = q => A.evaluate(q => window.claude.use('admin').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e) })), q);
await until(async () => !(await admin({ op: 'caCfg' })).err, 20000);
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'spy.divs': 2, 'spy.strength': 0.4, 'spy.fresh': 10 }, note: 'Spies for the e2e suite' });
check('the portal takes the spies’ numbers', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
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
await settle(O); await establish(O);
await until(async () => (await who(O)).adm, 30000);
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);

/* ── 2. another nation, with forces of its own ── */
const mine = await frGet('nations/' + me), rec = JSON.parse(fieldsText(mine.fields)), t0 = Date.now(), D5 = 5 * 86400000;
const cap = await O.evaluate(() => { const { MAP } = G, l = G.S.nation.loc, T = G.territory(), own = l.r * MAP.COLS + l.c; let best = -1, far = Infinity;
  for (let c = 0; c < MAP.N; c++) { if (MAP.T[c] < 2 || T.owner[c] >= 0) continue; const d = Math.abs(Math.floor(c / MAP.COLS) - l.r) + Math.abs(c % MAP.COLS - l.c); if (d > 9 && d < far) { far = d; best = c; } } return { own, best, cols: MAP.COLS }; });
check('there is room for another nation', cap.best >= 0, JSON.stringify(cap));
const spyOld = () => O.evaluate(t => { const n = G.clone(G.S.nation); n.founded = t; G.commit(n); G.PG.saveSoon(); }, t0 - D5);
const foe = { ...rec, name: 'Brask', capital: 'Braskholm', founded: t0 - D5, loc: { ...rec.loc, r: Math.floor(cap.best / cap.cols), c: cap.best % cap.cols }, claims: [], conq: [], log: [], cities: (rec.cities || []).slice(0, 1).map(c => ({ ...c, c: cap.best, nm: 'Braskholm' })) };
for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete foe[k];
const { z: _z, ...fields } = mine.fields;
const wrote = await fetch(root + 'nations/' + FOE, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: 'Brask' }, j: { stringValue: JSON.stringify(foe) } } }) });
check('the other nation is in the Reach', wrote.status === 200, String(wrote.status));
const div = (n, c) => ({ b: 'b1', n, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [{ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 }] }), units = c => ({ ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caLedger/' + FOE, units(37)); await put('caForces/' + FOE, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { SECRET1: div(1, 24), SECRET2: div(2, 13) } });
await put(`caForces/${FOE}/bas/b1`, { v: 1, t: t0, reg: FR, c: cap.best, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Brask' });
await putSummary(FOE, { v: 1, t: t0, reg: FR, title: 'militia', bases: [{ id: 'b1', hex: cap.best, lv: 1, nm: 'Fort Brask' }] });
/* an army of about its size: neither is too small for the other */
await put('caLedger/' + me, units(40)); await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: div(1, 40) } });
/* covert operations open three days after founding */
await spyOld(); await until(async () => { const d = await frGet('nations/' + me); return JSON.parse(fieldsText(d.fields)).founded === t0 - D5; }, 30000);
await O.reload(); await ready(O);
const spy = (f, a) => O.evaluate(f, a), P = () => spy(() => { const C = window.EDICTUM_PROBE.caSpies; return { all: !!C.CSP.all, foe: !!G.S.world['e2e-foe'], old: Date.now() - G.S.nation.founded > 4 * 86400000 }; });
await goTo(O, 'intel');
check('the Intelligence page is open, with the nation’s own files followed', await until(async () => { const p = await P(); return p.all && p.foe && p.old && (await view(O)) === 'intel'; }, 30000), JSON.stringify(await P()));
const text = sel => spy(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const file = async () => doc(await frGet(`caForces/${me}/spy/${FOE}`)), saved = async () => JSON.parse(fieldsText((await frGet('nations/' + me)).fields));
/* the service ready again: its last missions out of the record, its agents rested, its stock full */
const rested = () => spy(() => { const n = G.clone(G.S.nation); n.cov = []; delete n.ag; n.stock = Object.fromEntries(Object.keys(n.stock || {}).map(k => [k, 150])); n.stockAt = Date.now(); n._stockSet = true; G.commit(n); G.render(); });
const choose = async k => { await O.selectOption('#cv-tg', FOE); await O.click(`[data-act="cv-k"][data-k="${k}"]`); await sleep(200); };
const launched = () => spy(() => (G.S.nation.cov || []).map(o => ({ id: o.id, k: o.k, ok: G.IB().cvRoll(o).ok })));
const canGo = () => until(() => spy(() => { const b = document.querySelector('[data-act="cv-launch"]'); return !!b && !b.disabled; }), 15000);

/* ── 3. gathering intelligence, until it succeeds ── */
let won = null;
for (let i = 0; i < 14 && !won; i++) { await rested(); await choose('g'); if (!(await canGo())) break; await O.click('[data-act="cv-launch"]'); await until(async () => (await launched()).length > 0, 5000); won = (await launched()).find(o => o.ok); }
check('a gathering succeeds', !!won, JSON.stringify([won, await text('#cv-result'), await spy(() => G.S.cvMsg)]));
check('the server writes its file, once the mission is saved', await until(async () => { const f = await file(); return !!f && !!f.f && f.f.i === 'g' + won.id; }, 30000), JSON.stringify([await file(), await spy(() => [...window.EDICTUM_PROBE.caSpies.CSP.ask.values()])]));
const F = await file();
check('a range of its two divisions, a range of their strength, and the model', F.f.dv[0] <= 2 && F.f.dv[1] >= 2 && F.f.dv[1] > F.f.dv[0] && F.f.st[1] > F.f.st[0] * 1.5 && F.f.md.join() === 'landship' && !F.w, JSON.stringify(F));
check('and nothing else: no private document of theirs', Object.keys(F.f).sort().join() === 'dv,i,md,st,t' && !/SECRET|Fort Brask|"div"|37|"u"/.test(JSON.stringify({ ...F, t: 0, f: { ...F.f, t: 0, i: '', st: 0 } })), JSON.stringify(F));
const own = await spy(id => { const n = G.S.nation; return JSON.stringify([n.ifl && n.ifl[id], [...window.EDICTUM_PROBE.caSpies.CSP.all.values()]]); }, FOE), rf = JSON.parse(own)[0];
check('the page’s own file copies no exact army or readiness, and keeps the rest', !!rf && rf.a.b === null && rf.a.rd === null && typeof rf.a.dp === 'number' && !/SECRET|Fort Brask/.test(own), own.slice(0, 700));
await O.click('[data-act="ib-tab"][data-t="files"]'); await sleep(300); await spy(id => { G.S.ibFile = id; G.render(); }, FOE);
const card = () => text('.csp-file');
check('shown in the file on them, as ranges', await until(async () => /^Armed forces .*Divisions \d+ to \d+ Strength together \d+ to [\d,]+ Models seen Landship Agents bring home a range/i.test(await card()), 10000), (await card()) + ' | ' + (await text('.ib-file')).slice(0, 500));
const pic = async n => { await O.locator('.csp-file').scrollIntoViewIfNeeded(); await sleep(400); await O.screenshot({ path: `${OUT}/ca-spies-${n}.png` }); };
await pic('file'); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500); await pic('dark'); await O.emulateMedia({ colorScheme: 'light' });
await O.setViewportSize({ width: 375, height: 812 }); await sleep(700); await pic('phone');
const wide = await spy(() => { const W = document.documentElement.clientWidth, all = [...document.querySelectorAll('.csp-file, .csp-file *')].filter(e => e.getBoundingClientRect().width > 1); return { n: all.length, over: all.filter(e => e.getBoundingClientRect().right > W + 1).length, page: document.documentElement.scrollWidth - W }; });
check('at phone width nothing is wider than the screen', wide.n > 6 && wide.over === 0 && wide.page <= 1, JSON.stringify(wide));
await O.setViewportSize({ width: 1280, height: 900 }); await sleep(400);

/* ── 4. closed to everyone else, and the secret to everyone ── */
const read = (p, path) => p.evaluate(async path => { const db = G.S.db || await window.claude.use('db'); try { const d = await db.doc(path).get(); return 'open: ' + JSON.stringify(d.data ? d.data() : d).slice(0, 80); } catch (e) { return /permission|insufficient|false for '(get|list)'|No matching allow/i.test((e && e.code) + ' ' + (e && e.message)) ? 'closed' : 'other: ' + (e && e.message); } }, path);
check('the nation reads its own file', /^open: .*"dv"/.test(await read(O, `caForces/${me}/spy/${FOE}`)), await read(O, `caForces/${me}/spy/${FOE}`));
const shut = [await read(O, 'referee/spy'), await read(O, 'caForces/' + FOE), await read(O, `caForces/${FOE}/spy/${me}`)];
check('not the secret the ranges hang on, nor anything of the other’s', shut.every(x => x === 'closed'), JSON.stringify(shut));
check('the secret is there, on the server', typeof ((doc(await frGet('referee/spy')) || {}).s) === 'string');

/* ── 5. hostile missions: two a week ── */
await O.click('[data-act="ib-tab"][data-t="ops"]'); await sleep(200);
const line = () => text('.csp-left'), sent = async () => ((await file()) || {}).w || [];
for (const [i, k] of [[1, 's'], [2, 'c']]) {
  await rested(); await choose(k);
  check(`${i - 1} of 2 so far, said beside the operation`, await until(async () => (await line()).startsWith(`Hostile missions against Brask within a week: ${i - 1} of 2.`), 10000), await line());
  if (i === 1) await O.screenshot({ path: `${OUT}/ca-spies-ops.png` });
  check('it may go', await canGo(), JSON.stringify([await spy(() => G.S.cvMsg), await text('.cv-go'), await text('main')]).slice(0, 700));
  await O.click('[data-act="cv-launch"]'); await until(async () => (await launched()).length > 0, 5000); await spy(() => G.PG.saveSoon());
  check(`the server counts ${i}`, await until(async () => (await sent()).length === i, 30000), JSON.stringify([await file(), await launched()]));
}
await rested(); await choose('s');
check('the third has to wait: the page says until when, and the button is off', await until(() => spy(() => { const b = document.querySelector('[data-act="cv-launch"]'); return !!b && b.disabled && /You have run 2 hostile missions against Brask within a week\. The next is possible in/.test(document.body.innerText); }), 10000), await text('main').then(t => t.slice(0, 900)));
await spy(() => document.querySelector('.csp-left').scrollIntoView({ block: 'center' })); await sleep(400);
await O.screenshot({ path: `${OUT}/ca-spies-limit.png` });
await choose('g'); check('gathering intelligence is still open', await canGo());

/* ── 6. a page that does not know: the server refuses, and the mission is taken back ── */
await rested(); await spy(id => { G.PG.saveSoon(); const C = window.EDICTUM_PROBE.caSpies.CSP; C.all.set(id, { ...C.all.get(id), w: [] }); G.render(); }, FOE); await choose('s');
const goods = () => spy(() => window.EDICTUM_PROBE.caSpies.stockNow(G.S.nation, Date.now()).goods), had = await goods(), before = await spy(() => { const n = G.S.nation; return { gw: JSON.stringify(n.gw || {}), cov: (n.cov || []).length, ag: JSON.stringify(n.ag || null) }; });
await O.click('[data-act="cv-launch"]'); await spy(() => { window.__sent = (G.S.nation.cov || []).length; G.PG.saveSoon(); });
check('the save with it is refused, and the page takes it back', (await spy(() => window.__sent)) === before.cov + 1 && await until(() => spy(() => (G.S.nation.cov || []).length === 0 && /You have run 2 hostile missions against Brask within a week\. More have to wait\./.test(document.body.innerText)), 30000), JSON.stringify([await launched(), await spy(() => G.S.cvMsg)]));
const after = await spy(() => { const n = G.S.nation; return { gw: JSON.stringify(n.gw || {}), cov: (n.cov || []).length, ag: JSON.stringify(n.ag || null) }; });
check('with the agent, and what it did to the two nations', JSON.stringify(after) === JSON.stringify(before), JSON.stringify([before, after]));
check('and its price: a scandal costs 16 goods', had > 40 && Math.abs((await goods()) - had) < 4, JSON.stringify([had, await goods()]));
check('the server has still counted two', (await sent()).length === 2, JSON.stringify(await sent()));
await spy(() => { const n = G.clone(G.S.nation); n.motto = 'Two and no more'; G.commit(n); G.PG.saveSoon(); });
check('and the nation goes on saving', await until(async () => { const n = await saved(); return n.motto === 'Two and no more' && !(n.cov || []).length; }, 30000), JSON.stringify((await saved()).motto));

/* ── 7. the odds of an attack go by the file ── */
const odds = await spy(async ([c, f]) => { const api = await window.claude.use('civic'); return api.request({ op: 'caOdds', c, f, d: [['D1', 0]] }).then(r => r, e => ({ err: e.code + ' ' + e.message })); }, [cap.best + 1, FOE]);
check('the server’s odds have the file’s higher number', !!odds.foe && odds.foe.seen && odds.foe.seen.hi === F.f.st[1] && odds.foe.seen.t === F.f.t, JSON.stringify(odds).slice(0, 600));

await finish();
