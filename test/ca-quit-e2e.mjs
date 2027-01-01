// An army nobody commands, and leaving the region (#851; docs/ca-quit.md), in a real game page on the emulators:
//   - a real region: while Citadel Ares 1 is off a nation at war may move as before; once it is on, the World page says why it
//     cannot (at war, a division away) instead of asking; a move the server refuses all the same is taken back, and the nation stays;
//   - the Forbidden Reach at 4×: the scenario “Let my army fade” by its card: Neglected, with units that desert out of the ledger and a
//     base card that says so, then “I play it again”; Dormant, when the whole army leaves and the Cities page says what went and
//     what is kept;
//   - the phone's width, with nothing wider than the screen; in the dark.
// Every rule is test/ca-quit.test.mjs's; that nothing shows in a real region is the suite ca-dark's.
//   npm run test:ca-quit
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty, ledgerCount } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', DAY = 864e5;
await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const at = (db, path) => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`;
const getDoc = (path, db = FR) => fetch(at(db, path), { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const listDocs = (path, db = FR) => fetch(at(db, path) + '?pageSize=300', { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null)).then(j => (j && j.documents) || []);
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = d => (d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null);
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encAll(v) } };
const encAll = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
const put = (path, o, db = FR) => fetch(at(db, path), { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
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

/* ── 1. a real region: the switch off, then on ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const ask = (api, q) => O.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
const home = await reg(O), away = home === 'meridian' ? 'frostmarch' : 'meridian';
const held = () => O.evaluate(() => window.EDICTUM_PROBE.caQuit.held()), said = sel => text(O, sel).then(t => t.replace(/\s+/g, ' ')).catch(() => '');
await until(async () => { const d = await getDoc('nations/' + uidO, '(default)'); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);
const base = { v: 1, t: Date.now(), reg: home, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: 1, mr: 'M1', s: [{ m: 'boltRifle', x: 1, pk: 4, u: { 1: 4 }, wc: 0 }] } } };
await put('caForces/' + uidO, base, '(default)');
await goTo(O, 'world'); await until(async () => (await view(O)) === 'world' && !!(await O.$(`[data-act="wr-sel"][data-id="${away}"]`)), 15000);
const sheet = async () => { await O.evaluate(() => { G.S.wrAsk = null; }); if (!(await O.$('.wr-detail [data-act="wr-ask"]')) && !(await O.$('.wr-ask'))) await O.click(`[data-act="wr-sel"][data-id="${away}"]`); await until(() => O.$('.wr-detail [data-act="wr-ask"], .wr-ask'), 10000); if (await O.$('.wr-detail [data-act="wr-ask"]')) await O.click('.wr-detail [data-act="wr-ask"]'); await until(() => O.$('.wr-ask'), 8000); return said('.wr-ask'); };
const s0 = await sheet();
check('while the update is off nothing holds a nation back: the page asks as before', (await held()).length === 0 && /^Move Ownerland to /.test(s0) && !(await O.$('.wr-held')), JSON.stringify([await held(), s0.slice(0, 200)]));
await O.click('.wr-ask [data-act="wr-cancel"]');
const sw = at('(default)', 'regionStatus/_ca'), on = await fetch(sw, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll({ parts: { ca1: true }, t: Date.now() }) }) }), onAt = Date.now();
check('Citadel Ares 1 is turned on, and the open page hears it', on.status === 200 && await until(async () => (await held()).length === 1, 25000), JSON.stringify(await held()));
const s1 = await sheet();
check('a division away: the page says why instead of asking', /^Ownerland cannot move now ?One of your divisions is away from its base\. Call it home first\. ?Stay$/.test(s1.trim()) && !(await O.$('[data-act="wr-go"]')) && /^You cannot move now\. One of your divisions is away/.test((await said('.wr-status')).trim()), s1 + ' ' + await said('.wr-status'));
await O.locator('.wr-ask').scrollIntoViewIfNeeded(); await O.screenshot({ path: `${OUT}/ca-quit-held.png` });
await O.evaluate(() => window.EDICTUM_PROBE.caQuit.move(G.S.wrAsk)); check('and moving is refused in those words', await O.evaluate(() => !G.S.moving) && await reg(O) === home, await reg(O));
/* a page that does not know it yet: the server reads its switches at most half a minute late */
await sleep(Math.max(0, 32000 - (Date.now() - onAt)));
const revOf = async () => { const d = await getDoc('nations/' + uidO, '(default)'); return [Number(plain(d.fields.rev)), plain(d.fields.reg)]; }, r0 = await revOf();
await O.evaluate(to => { window.EDICTUM_PROBE.caDivs.CDV.army = { ...window.EDICTUM_PROBE.caDivs.CDV.army, div: {} }; window.__here = 1; window.EDICTUM_PROBE.caQuit.move(to); }, away);
check('a move the server refuses is taken back, without a reload: the nation stays as it was', await until(() => O.evaluate(h => window.__here === 1 && !G.S.moving && G.S.nation.reg === h && !!G.S.nation.loc && window.EDICTUM_PROBE.caQuit.CQU.was === null, home), 25000), JSON.stringify(await O.evaluate(() => [window.__here, G.S.moving, G.S.nation.reg, !!G.S.nation.loc])));
check('and it says why', await until(async () => /with divisions away from their bases\. Call them home first\./.test(await said('#toast')), 30000), await said('#toast'));
check('on the server too, and its saves go through again', await until(async () => { const r = await revOf(); return r[1] === home && r[0] > r0[0]; }, 30000), JSON.stringify([r0, await revOf()]));
await O.reload(); await ready(O); check('still at home after a reload', await reg(O) === home && await O.evaluate(() => G.S.nation.reg) === home, await reg(O));
await fetch(sw, { method: 'DELETE', headers: OWNER }); await fetch(at('(default)', 'caForces/' + uidO), { method: 'DELETE', headers: OWNER });

/* ── 2. their own test nation in the Reach: one base, one division and a reserve ── */
const role = await ask('admin', { op: 'setFr', uid: uidO, on: true });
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
const uid = await O.evaluate(() => G.S.uid);
await settle(O); await establish(O);
check('with the Reach’s tools, as an admin’s own test account', await until(async () => (await who(O)).adm, 30000), JSON.stringify(await who(O)));
/* ── 3. nobody commands it ── */
const t0 = Date.now(), cap = await O.evaluate(() => G.S.nation.loc.r * G.MAP.COLS + G.S.nation.loc.c);
await until(async () => { const d = await getDoc('nations/' + uid); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);
const bat = (m, c, x) => ({ m, x, pk: c, u: { 1: c }, wc: 0 });
await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'boltRifle', mk: 1, c: 100 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: { b1: [bat('boltRifle', 40, 1)] }, bm: { b1: 60 }, div: { D1: { b: 'b1', n: 1, at: t0, s: [bat('boltRifle', 60, 1)] } } });
await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: cap, lv: 5, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', bb: { staff: { lv: 1, at: t0 } } });
await O.reload(); await ready(O);
const army = async () => doc(await getDoc('caForces/' + uid)), ledger = async () => doc(await getDoc('caLedger/' + uid));
const fade = async st => { await goTo(O, 'frscen'); await until(async () => (await view(O)) === 'frscen' && !!(await O.$('#frs-stage')), 20000); await O.selectOption('#frs-stage', st); await O.click('[data-act="frs-run"][data-k="fade"]'); };
const card = () => said('.cab-card'), cities = async () => { await goTo(O, 'cities'); await until(async () => (await view(O)) === 'cities', 10000); };
let A = null;
await fade('neglect');
check('the scenario asks how long nobody has played, and for no computer nation', !(await O.$('#frs-npc-fade')) && await until(async () => /Your army counts as one nobody has commanded for 25 days\./.test(await said('main')), 25000), (await said('main')).slice(0, 600));
check('a day passes: units desert, out of the ledger, and the morale falls a step', await until(async () => { A = await army(); return !!(A.mo && A.mo.q); }, 45000) && A.mo.q.s === 'neglect' && A.mo.q.c === 5 && A.bm.b1 === 55 && ledgerCount(await ledger(), 'boltRifle', 1) === 95, JSON.stringify([A.mo, A.bm, await ledger()]).slice(0, 900));
await cities();
check('the base’s card says since when, and what goes on', await until(async () => /5 units have deserted this base\. Soldiers leave an army that nobody has commanded for weeks\./.test(await card()) && /Nobody has commanded your army since [^.]+\. Its morale falls day by day, units desert it, and units you order wait at the factory\. That ends on the first day after you are back/.test(await card()), 25000), (await card()).slice(0, 1200));
const shot = async (name, sel = '.cab-card') => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(400); await l.screenshot({ path: `${OUT}/ca-quit-${name}.png` }); };
await shot('neglected');
await O.setViewportSize({ width: 375, height: 812 }); await sleep(500);
const wide = sel => O.evaluate(sel => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className || e.tagName).slice(0, 5); }, sel);
check('at phone width nothing of it is wider than the screen', (await wide('.cab-card, .cab-card *')).length === 0, JSON.stringify(await wide('.cab-card, .cab-card *')));
await shot('phone'); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(400); await shot('phone-dark'); await O.setViewportSize({ width: 1280, height: 900 }); await O.emulateMedia({ colorScheme: 'light' });

/* ── 4. back again ── */
await fade('active');
check('played again: the next day counts as one with a commander', await until(async () => { A = await army(); return !A.qt && A.mo && A.mo.q && A.mo.q.b > 0; }, 45000) && A.mo.q.c === 5, JSON.stringify([A.qt, A.mo]));
await cities();
check('and the card says it rises again', await until(async () => /It fell while nobody commanded your army, and 5 units deserted\. Now it goes by the life at your bases again\./.test(await card()), 25000) && !/Nobody has commanded/.test(await card()), (await card()).slice(0, 900));
await shot('back');

/* ── 5. the whole army leaves ── */
await fade('dormant');
check('Dormant: the army and its base leave, sealed in the ledger', await until(async () => { A = await army(); return !!A.lf; }, 45000) && A.lf.u === 95 && A.lf.b === 1 && Object.keys(A.div || {}).length === 0 && ledgerCount(await ledger(), 'boltRifle', 1) === 0 && !(await getDoc(`caForces/${uid}/bas/b1`)), JSON.stringify([A, await ledger()]).slice(0, 900));
await cities();
check('the Cities page says what went, and what is kept', await until(async () => /Your army left while nobody played Ownerland\. 1 military base and 95 units went with it on [^.]+\. What you have researched and designed is still yours: found a base to begin again\./.test(await said('.cqu-left')), 25000), await said('.cqu-left'));
await shot('left', '.cqu-left'); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(400); await shot('left-dark', '.cqu-left');
await O.setViewportSize({ width: 375, height: 812 }); await sleep(400); check('at phone width too', (await wide('.cqu-left, .cqu-left *')).length === 0, JSON.stringify(await wide('.cqu-left, .cqu-left *'))); await shot('left-phone-dark', '.cqu-left');

await finish();
