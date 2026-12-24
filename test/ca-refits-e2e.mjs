// Refits at the base (#821; docs/ca-refits.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - an admin sets short refit times in the portal, the minutes a mark adds among them, which have no default;
//   - in their own real region the three ops are refused (ca_off) while ca1 is off, and nothing is written there;
//   - their test nation in the Reach has a base with a Motor Pool and an Armoury, designs above Mk 1, and a division of two
//     battalions of Landships 24 marks behind and one of rifles one mark behind (written to the Reach's database: founding,
//     building and upgrading have suites of their own), and materials from the tester tools;
//   - the card: the 5-marks warning, the price and the time of all three; Refit all charges and keeps just that;
//   - meanwhile no Disband and no Move, and the server refuses them too;
//   - the battalion that waits for a bay called off: all of its price back in the stock, once, through a reload too;
//   - the others done, brought in when the page asks: the new marks in the division and in the ledger;
//   - Keep current: the battalion left behind goes in by itself, and the card ends at "Every unit has the current mark";
//   - a casus belli comes in while the designs are further up: its pop-up has a button for refits, which leads to Refit all;
//   - the phone's width, with nothing wider than the screen; in the dark.
// Every rule is test/ca-refits.test.mjs's; that nothing shows in a real region is the suite ca-dark's.
//   npm run test:ca-refits
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { ordUnit } from '../functions/ca-order-core.js';
import { rfPrice, rfSum } from '../functions/ca-refit-core.js';
import { blueprintOf, designNext } from '../functions/ca-designs.js';
import { ENTRIES } from '../functions/ca-config-core.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', RES = ['iron', 'oil', 'goods'];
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
const put = (path, o) => fetch(at(FR, path), { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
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

/* ── 1. an admin, who makes refits short ones ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const ask = (api, q) => O.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
const page0 = await ask('admin', { op: 'caCfg' });
check('the portal has the ten minutes, the two hours and the 20%; the minutes a mark adds wait for a value', page0 && page0.vals && page0.vals['refit.minutes'] === 10 && page0.vals['refit.most'] === 120 && page0.vals['refit.weak'] === 0.2 && page0.vals['refit.perMark'] == null, JSON.stringify(page0 && (page0.err || Object.entries(page0.vals || {}).filter(([k]) => /^refit/.test(k)))));
/* the tanks are 24 marks behind: 2.5 minutes, 37.5 seconds here. That far, a refit costs enough to tell its price from what
   the nation makes meanwhile (24% of a unit's price) */
const TIMES = { 'refit.minutes': 1, 'refit.perMark': 0.0625 }, TOP = 25, TOP2 = 31;
const set = await ask('admin', { op: 'caCfgSet', base: page0.v, set: TIMES, note: 'Quick refits for the e2e suite' });
check('and takes short ones', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 200));

/* ── 2. in the real region: refused, nothing written ── */
const home = await reg(O), real = [];
for (const q of [{ op: 'caRefit', id: 'cfRealRegio1', rv: 0, at: { d: 'D1' } }, { op: 'caRefitOff', rv: 0, at: { d: 'D1' } }, { op: 'caRefitKeep', rv: 0, d: 'D1', on: true }]) real.push((await ask('civic', q)).code);
check('in a real region all three ops are refused while Citadel Ares 1 is off', home !== FR && real.join() === 'ca_off,ca_off,ca_off', JSON.stringify([home, real]));
check('and nothing is written there', !(await getDoc('caForces/' + uidO, '(default)')) && !(await getDoc('caLedger/' + uidO, '(default)')) && (await listDocs('caDue', '(default)')).length === 0);

/* ── 3. their own test nation in the Reach: a base with both factories, a division, materials ── */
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
/* materials, as many as a new nation's storage holds: 400 of each */
async function grant() {
  await goTo(O, 'nation');
  await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
  await O.click('.fr-bar [data-act="frt-go"]');
  await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-iron')), 15000);
  for (const r of RES) await O.fill('#frt-' + r, '400');
  await O.click('[data-act="frt-mat"]');
}
await grant();
const stock = () => O.evaluate(() => window.EDICTUM_PROBE.caOrders.stock());
const granted = () => until(async () => { const s = await stock(); return s.iron >= 300 && s.oil >= 100 && s.goods >= 100; }, 25000);
/* a grant reaches the game the next time it is open: one that has not come in by then comes with a reload */
let has = await granted(); if (!has) { console.log('the grant comes with a reload: ' + await text(O, 'main').catch(() => '')); await O.reload(); await ready(O); has = await granted(); }
check('the tester tools grant the materials', has, JSON.stringify(await stock()));
await until(async () => { const d = await getDoc('nations/' + uid); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);
const t0 = Date.now(), cap = await O.evaluate(() => G.S.nation.loc.r * G.MAP.COLS + G.S.nation.loc.c);
const des = (m, k) => { let r = blueprintOf(m); for (let i = 0; i < k; i++) r = designNext(r, i % 6, { sb: 0.01 }); return r; };
await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 30 }, { k: 'build', m: 'boltRifle', mk: 1, c: 20 }], { now: t0, o: 'e2e' }).head, reg: FR });
for (const [m, k] of [['landship', TOP - 1], ['boltRifle', 1]]) await put(`caForces/${uid}/des/${m}`, { v: 1, t: t0, ...des(m, k), reg: FR });
const bat = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 });
await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [bat('landship', 20), bat('landship', 10), bat('boltRifle', 20)] } } });
await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: cap, lv: 1, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', bb: { motor: { lv: 1, at: t0 }, armoury: { lv: 1, at: t0 } } });
await O.reload(); await ready(O);
const cfgOn = () => O.evaluate(() => window.EDICTUM_PROBE.caCfg.caCfg('refit.perMark'));
check('the page has the minutes a mark adds from the Reach’s copy of the numbers', await until(async () => (await cfgOn()) === TIMES['refit.perMark'], 30000), JSON.stringify(await cfgOn()));
await goTo(O, 'cities');
const sec = () => text(O, '.cdv-div[data-id="D1"]').catch(() => ''), probe = () => O.evaluate(() => { const { CRF } = window.EDICTUM_PROBE.caRefits, { CDV } = window.EDICTUM_PROBE.caDivs; return { msg: CRF.msg, busy: CDV.busy, rv: CDV.army && CDV.army.rv, reads: CRF.reads, key: CRF.key, cfe: G.S.nation.cfe || null, cfb: G.S.nation.cfb || [] }; });
const shot = async name => { const l = O.locator('.cdv-div[data-id="D1"]'); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-refits-${name}.png` }); };
const army = async () => doc(await getDoc('caForces/' + uid)), ledger = async () => doc(await getDoc('caLedger/' + uid)), dues = async () => (await listDocs('caDue')).map(doc).filter(d => d.k === 'refitUp');
const marks = async () => (await army()).div.D1.s.map(s => Object.entries(s.u).map(([k, c]) => `${s.m} ${c} Mk ${k}`).join('+')).join(', ');
const near = (a, b, p, up) => RES.every(r => { const d = (up ? b[r] - a[r] : a[r] - b[r]) - (p[r] || 0); return Math.abs(d) <= 1.5; });

/* ── 4. the card, and Refit all ── */
const VALS = { ...Object.fromEntries(Object.entries(ENTRIES).filter(([, e]) => e.def !== undefined).map(([k, e]) => [k, e.def])), ...TIMES };
const P1 = rfPrice(VALS, { 1: 20 }, TOP, ordUnit(VALS, 'tanks', 1)), P2 = rfPrice(VALS, { 1: 10 }, TOP, ordUnit(VALS, 'tanks', 1)), P3 = rfPrice(VALS, { 1: 20 }, 2, ordUnit(VALS, 'arms', 1)), P4 = rfPrice(VALS, { 2: 20 }, 3, ordUnit(VALS, 'arms', 1)), ALL = rfSum([P1, P2, P3]);
const says = p => RES.filter(r => p[r]).map(r => `${p[r]} ${r}`).join(', ');
check('the division’s card has the price and the time of all three battalions, before anything is asked', await until(async () => new RegExp(`Refit 3 battalions to the current mark: ${says(ALL)} · all done in `).test(await sec()), 30000), (await sec()).slice(0, 1200));
check('and warns of the units 24 marks behind, not of those one behind', /Weak:[\s\S]*30 of 30 Landship are 5 marks or more behind/.test(await sec()) && (await O.$$('.cdv-div[data-id="D1"] .crf-old')).length === 2 && /1 mark behind/.test(await sec()), (await sec()).slice(0, 1200));
check('Keep current is off, and no listener follows the designs for it', await O.evaluate(() => !document.querySelector('[data-crf="keep"]').checked && !window.__edictum.listeners().list.some(l => l.name === 'ca.refit-designs')));
await shot('card');
const s1 = await stock();
await O.click('.cdv-div[data-id="D1"] [data-crf="go"]');
let A = null;
check('Refit all: every battalion has its refit, with the price and the time shown', await until(async () => { A = await army(); return A.div.D1.s.every(s => s.rf); }, 25000)
  && JSON.stringify(A.div.D1.s.map(s => says(s.rf.p))) === JSON.stringify([P1, P2, P3].map(says)) && JSON.stringify(A.div.D1.s.map(s => [s.rf.to, s.rf.ms])) === `[[${TOP},37500],[${TOP},37500],[2,15938]]` && A.div.D1.s[1].rf.s === A.div.D1.s[0].rf.s + 37500 && A.rv === 2, JSON.stringify(A).slice(0, 900));
check('the page paid that price, and nothing stays set aside', await until(async () => { const p = await probe(); return p.cfe === null && !p.busy; }, 15000) && near(s1, await stock(), ALL), JSON.stringify([await probe(), s1, await stock(), ALL]));
check('nothing is sealed yet: a refit counts when it is done', (await ledger()).n === 2 && (await dues()).length >= 2, JSON.stringify([(await ledger()).n, (await dues()).length]));
check('the card says which is in a bay and which waits, and that the division stays', await until(async () => /In refit to Mk 25[\s\S]*Waiting for a refit bay[\s\S]*In refit to Mk 2[\s\S]*Until then the division cannot march or disband/.test(await sec()), 10000), (await sec()).slice(0, 1500));
check('with no Disband and no Move', (await O.$$('.cdv-div[data-id="D1"] [data-cdv="dis"], .cdv-div[data-id="D1"] [data-cdv="mv"]')).length === 0);
const dis = await ask('civic', { op: 'caDivDisband', rv: A.rv, d: 'D1' }), again = await ask('civic', { op: 'caRefit', id: A.div.D1.s[0].rf.id.slice(0, 12), rv: 1, at: { d: 'D1' } });
check('the server refuses to disband it, and answers the same request again without a second refit', dis.code === 'ca_div_refit' && again.ok === true && again.dup === true && (await army()).rv === A.rv, JSON.stringify([dis, again]).slice(0, 400));
await shot('in-refit');

/* ── 5. the one that waits, called off ── */
const off = `.cdv-div[data-id="D1"] [data-crf="off"][data-at='{"d":"D1","i":1}']`;
await O.click(off);
check('Call off says what comes back, before it does', await until(async () => new RegExp(`The refit stops, and the units keep the mark they have\\. ${says(P2)} come back to your stock\\.`).test(await sec()), 10000), (await sec()).slice(0, 1500));
await shot('call-off');
const s2 = await stock();
await O.click('.cdv-div[data-id="D1"] [data-crf="off-go"]');
check('called off: its price is back in the stock, listed once', await until(async () => (await probe()).cfb.length === 1, 20000) && near(s2, await stock(), P2, true) && !(await army()).div.D1.s[1].rf, JSON.stringify([await probe(), s2, await stock(), P2]));

/* ── 6. the others done ── */
check('done, and brought in when the page asks the server: the new marks in the division', await until(async () => (await marks()) === `landship 20 Mk ${TOP}, landship 10 Mk 1, boltRifle 20 Mk 2`, 90000), await marks());
const L = await ledger(), n = (m, k, c) => ((L.u[m] || {})[k] || {})[c] || 0;
check('and in the army ledger, mark by mark', n('landship', 1, 'ro') === 20 && n('landship', TOP, 'ri') === 20 && n('boltRifle', 1, 'ro') === 20 && n('boltRifle', 2, 'ri') === 20 && L.n === 4, JSON.stringify(L).slice(0, 700));
const s3 = await stock();
await sleep(6000); await O.reload(); await ready(O); await goTo(O, 'cities');
await until(async () => /Refit 1 battalion to the current mark/.test(await sec()), 30000); await sleep(3500);
const s4 = await stock();
check('through a reload the price came back only once', (await probe()).cfb.length === 1 && RES.every(r => s4[r] - s3[r] < 3), JSON.stringify([s3, s4, await probe()]));

/* ── 7. Keep current ── */
await O.click('.cdv-div[data-id="D1"] [data-crf="keep"]');
check('Keep current is on, and the battalion left behind goes in by itself', await until(async () => { const a = await army(); return a.div.D1.kc === true && !!a.div.D1.s[1].rf; }, 40000), JSON.stringify([await army(), await probe()]).slice(0, 900));
check('at its price, with the designs followed meanwhile', await until(async () => (await probe()).cfe === null, 15000) && near(s4, await stock(), P2) && await O.evaluate(() => window.__edictum.listeners().list.some(l => l.name === 'ca.refit-designs')), JSON.stringify([s4, await stock(), P2]));
await goTo(O, 'nation');
check('done too, on another page of the game', await until(async () => (await marks()) === `landship 20 Mk ${TOP}, landship 10 Mk ${TOP}, boltRifle 20 Mk 2`, 90000), await marks());
await goTo(O, 'cities');
check('the card says every unit has the current mark, and Keep current stays on', await until(async () => /Every unit has the current mark\.[\s\S]*Keep current/.test(await sec()) && await O.evaluate(() => document.querySelector('[data-crf="keep"]').checked), 20000), (await sec()).slice(0, 1200));
await O.click('.cdv-div[data-id="D1"] [data-crf="keep"]');
check('off again: the designs are no longer followed', await until(async () => !(await army()).div.D1.kc && await O.evaluate(() => !window.__edictum.listeners().list.some(l => l.name === 'ca.refit-designs')), 20000), JSON.stringify(await probe()));

/* ── 8. the designs further up, and a casus belli against the nation (#841): the pop-up leads to Refit all ── */
for (const [m, k] of [['landship', TOP2 - 1], ['boltRifle', 2]]) await put(`caForces/${uid}/des/${m}`, { v: 1, t: t0, ...des(m, k), reg: FR });
await goTo(O, 'nation');
const foe = await O.evaluate(() => window.EDICTUM_PROBE.frScen().frsNpcs()[0].id), tc = Date.now(), dlg = () => O.evaluate(() => { const d = document.getElementById('cas-dlg'); return d ? d.innerText : ''; });
await put('caCasus/cbE2eRefit01', { v: 1, t: tc, reg: FR, p: [uid, foe].sort().join('~'), u: foe, un: 'A computer nation', d: uid, dn: 'Ownerland', r: 'border', m: [{ k: 'tribute', n: 14 }], at: tc, w: tc + 2250000, x: tc + 67000000, a: tc + 302000000, st: 'on', live: true, open: true, npc: true, cv: 1, due: '' });
check('the pop-up of a casus belli has a button for refits, as the division is behind', await until(async () => /What you can do now[\s\S]*Go to your divisions[\s\S]*Refit your divisions/i.test(await dlg()), 30000), await dlg());
await sleep(500); await O.screenshot({ path: `${OUT}/ca-refits-casus.png` });
await O.click('#cas-dlg [data-cas="ready"][data-k="refit"]');
check('it closes the pop-up and leads to Refit all', await until(async () => !(await O.$('#cas-dlg')) && (await view(O)) === 'cities' && !!(await O.$('.cdv-div[data-id="D1"] [data-crf="go"]')) && await O.evaluate(() => { const b = document.getElementById('cdv-sec').getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0; }), 20000), await view(O));

/* ── 9. a phone's width, and the dark ── */
await until(async () => /Refit 3 battalions to the current mark/.test(await sec()), 20000);
await O.click(`.cdv-div[data-id="D1"] [data-crf="one"][data-at='{"d":"D1","i":2}']`);
check('one battalion’s own refit, with its price and time', await until(async () => new RegExp(`20 units of Bolt-action rifle to Mk 3: ${says(P4)} · done in `).test(await sec()), 10000), (await sec()).slice(0, 1200));
await shot('desktop');
await O.setViewportSize({ width: 375, height: 812 });
await sleep(500);
const wide = () => O.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cdv-sec, #cdv-sec *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className || e.tagName).slice(0, 5); });
await O.locator('.cdv-div[data-id="D1"]').scrollIntoViewIfNeeded(); await sleep(500);
check('at phone width nothing of the section is wider than the screen', (await wide()).length === 0, JSON.stringify(await wide()));
await shot('phone');
await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500);
await shot('phone-dark');
await O.setViewportSize({ width: 1280, height: 900 }); await sleep(300);
await shot('desktop-dark');

await finish();
