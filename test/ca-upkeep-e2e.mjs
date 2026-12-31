// Upkeep, the reserve and base morale (#804; docs/ca-upkeep.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - in their own real region nothing is charged, not even for a bill that stands in the save;
//   - their test nation in the Reach has a base and one division of rifles and tanks (written to the Reach's database: founding and
//     forming have suites of their own);
//   - the section Upkeep: the food, oil and iron a day, four days of the region's in a real one; the stock gains that much less, on a
//     line of its own; the bill stands in the private half of the save, never in the half others read;
//   - half the rifles put in reserve: a quarter of the upkeep for them; called up again: the page says how many points of
//     readiness are left, and the server has shared them out;
//   - the first change began the base's days of morale; a day of it by the resolver, asked for by the page: the morale, where it goes
//     and what makes it, on the base's card;
//   - a base with very low morale: units desert, out of the ledger, and the card says so;
//   - the phone's width, with nothing wider than the screen; in the dark.
// Every rule is test/ca-upkeep.test.mjs's; that nothing shows in a real region is the suite ca-dark's.
//   npm run test:ca-upkeep
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { ENTRIES } from '../functions/ca-config-core.js';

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

/* ── 1. an admin, at home in a real region: nothing charged there ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const ask = (api, q) => O.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
const page0 = await ask('admin', { op: 'caCfg' });
check('the portal has the numbers of upkeep and morale', page0 && page0.vals && page0.vals['upkeep.food'] === ENTRIES['upkeep.food'].def && page0.vals['upkeep.reserve'] === 0.25 && page0.vals['morale.start'] === 60 && page0.vals['morale.played'] === 48, JSON.stringify(page0 && (page0.err || Object.entries(page0.vals || {}).filter(([k]) => /^(upkeep|morale)/.test(k)))));
const home = await reg(O), dark = await O.evaluate(() => { /* what a nation makes moves with the clock, so it stands still between the two */
  const U = window.EDICTUM_PROBE.caUpkeep, real = Date.now, t = real(); Date.now = () => t;
  try { const a = JSON.stringify(U.stock()); G.S.nation.cup = { food: 50, oil: 5, iron: 5, q: 1 }; const b = JSON.stringify(U.stock()), h = U.held(); return { same: a === b, a, b, h, sec: !!document.getElementById('cup-sec') }; }
  finally { Date.now = real; delete G.S.nation.cup; } });
check('in a real region nothing is charged, whatever the save says', home !== FR && dark.same && dark.h === null && !dark.sec, JSON.stringify([home, dark]));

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
await goTo(O, 'nation');
await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
await O.click('.fr-bar [data-act="frt-go"]');
await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-food')), 15000);
await O.fill('#frt-food', '400'); await O.click('[data-act="frt-mat"]');
const stock = () => O.evaluate(() => window.EDICTUM_PROBE.caOrders.stock()), granted = () => until(async () => (await stock()).food >= 200, 25000);
let has = await granted(); if (!has) { console.log('the grant comes with a reload: ' + await text(O, 'main').catch(() => '')); await O.reload(); await ready(O); has = await granted(); }
check('the tester tools grant the food', has, JSON.stringify(await stock()));
await until(async () => { const d = await getDoc('nations/' + uid); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);
/* ── 3. the army, and what it uses ── */
const t0 = Date.now(), cap = await O.evaluate(() => G.S.nation.loc.r * G.MAP.COLS + G.S.nation.loc.c);
const bat = (m, c, x) => ({ m, x, pk: c, u: { 1: c }, wc: 0 }), V = k => ENTRIES[k].def;
await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 2 }, { k: 'build', m: 'boltRifle', mk: 1, c: 4 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 5, p: 8, t: t0 }, s: [bat('boltRifle', 4, 1), bat('landship', 2, 1)] } } });
await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: cap, lv: 5, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', bb: { staff: { lv: 1, at: t0 } } });
await O.reload(); await ready(O);
await goTo(O, 'cities');
const look = () => O.evaluate(() => { const U = window.EDICTUM_PROBE.caUpkeep; return { cup: G.S.nation.cup || null, stock: U.stock(), rate: U.rate(), clock: U.clock(), now: U.now() || null }; });
const sec = () => text(O, '#cup-sec').catch(() => ''), army = async () => doc(await getDoc('caForces/' + uid)), ledger = async () => doc(await getDoc('caLedger/' + uid));
const own = async () => { const d = await getDoc('nationp/' + uid); return d ? (JSON.parse(fieldsText(d.fields) || '{}').cup || null) : null; };
const near = (a, b, by = 0.06) => Math.abs(a - b) <= by, r2 = x => Math.round(x * 100) / 100;
const need = (rif, tank, rRif = 0) => { const e = rif + rRif / 4; return { food: r2((e * V('crew.infantry')[0] + tank * V('crew.tanks')[0]) / 1000 * V('upkeep.food')), oil: r2(tank * V('upkeep.oil')[0]), iron: r2((e + tank) * V('upkeep.iron')[0]) }; };
const bill = (c, w) => !!c && ['food', 'oil', 'iron'].every(r => near(c[r], w[r], 0.011));
/* an army a new nation can feed on the Reach’s clock wherever it starts (it gains 8 to 11 food a day) */
const N1 = need(4, 2);
check('the page works the bill out and saves it by itself', await until(async () => bill((await look()).cup, N1), 45000), JSON.stringify([await look(), N1]));
check('the section says it, a real day: four of the Reach’s', await until(async () => /Upkeep[\s\S]*a day for 6 units\./.test(await sec()), 15000) && (await sec()).includes(`${Math.round(N1.food * 40) / 10} food`), (await sec()).slice(0, 700));
const l1 = await look();
check('the stock gains that much less, and never less than nothing', l1.clock === 4 && ['food', 'oil', 'iron'].every(r => near(l1.stock[r], Math.max(0, l1.rate[r] - 4 * N1[r]))) && near(l1.stock.timber, l1.rate.timber), JSON.stringify(l1));
check('and there is food to charge it to', l1.rate.food > 4 * N1.food, JSON.stringify(l1.rate));
const line = await O.evaluate(() => window.EDICTUM_PROBE.caUpkeep.parts('food').stock.map(x => [x[0], Math.round(x[1] * 100) / 100]));
check('on a line of its own in the stockpile’s day', line.some(([k, v]) => k === 'Your army: upkeep' && near(v, -4 * N1.food)), JSON.stringify(line));
const six = await O.evaluate(D => { const U = window.EDICTUM_PROBE.caUpkeep, now = Date.now(); return U.accrue({ food: 0, timber: 0, iron: 0, oil: 0, goods: 0 }, now - D, now); }, DAY / 4);
check('six hours here are a day of the region’s: one whole day’s upkeep comes off what the stock gained in them', ['food', 'iron'].every(r => near(six[r], Math.max(0, l1.rate[r] / 4 - N1[r]))), JSON.stringify([six, l1.rate, N1]));
check('the bill is in the private half of the save alone', await until(async () => bill(await own(), N1), 30000) && !/"cup"/.test(fieldsText((await getDoc('nations/' + uid)).fields) || '') && !/"cup"/.test(JSON.stringify(await getDoc('nationx/' + uid))), JSON.stringify(await own()));
const shot = async (name, sel = '#cup-sec') => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(400); await l.screenshot({ path: `${OUT}/ca-upkeep-${name}.png` }); };
await shot('section');

/* ── 4. in and out of the reserve ── */
const D = '.cdv-div[data-id="D1"]', RS = '.cdv-rs', probe = () => O.evaluate(() => { const { CDV } = window.EDICTUM_PROBE.caDivs; return { msg: CDV.msg, busy: CDV.busy, rv: CDV.army && CDV.army.rv }; });
await until(() => O.$(`${D} .cdv-bat [data-cdv="mv"]`), 20000);
await O.click(`${D} .cdv-bat [data-cdv="mv"]`); await until(() => O.$('#cdv-n'), 8000);
await O.fill('#cdv-n', '2'); await O.click('[data-cdv="mv-go"]');
let A = null;
check('half the rifles go into the reserve; the division keeps its readiness', await until(async () => { A = await army(); return A.rs && A.rs.b1 && A.rs.b1[0].u[1] === 2; }, 25000) && A.div.D1.rd.p === 8, JSON.stringify([A, await probe()]).slice(0, 900));
const N2 = need(2, 2, 2);
check('for a quarter of the upkeep, saved by itself', await until(async () => bill((await look()).cup, N2) && bill(await own(), N2), 45000), JSON.stringify([await look(), N2]));
check('the section counts them, and the reserve’s own heading says it', /for 6 units, 2 of them in reserve\./.test(await sec()) && /Reserve 25% of the upkeep, no readiness/.test((await text(O, '#cdv-sec')).replace(/\s+/g, ' ')), (await sec()).slice(0, 500));
const due = (await listDocs('caDue')).map(d => ({ ...doc(d), id: d.name.split('/').pop() })).filter(d => d.k === 'morale');
check('the change began the base’s days of morale', due.length === 1 && A.mo && A.mo.due === due[0].id && A.mo.nx === due[0].at && A.mo.nx - Date.now() < DAY / 4, JSON.stringify([A.mo, due]));
await until(() => O.$(`${RS} [data-cdv="mv"]`), 15000); await O.click(`${RS} [data-cdv="mv"]`); await until(() => O.$('#cdv-to'), 8000);
const join = () => text(O, '#cdv-join').catch(() => '');
check('calling them up says what is left of the division’s readiness first', /Units from the reserve have no readiness: the 1st Division goes from 8 points to 5, and gains them back in time\./.test(await join()), await join());
await O.fill('#cdv-n', '1'); check('and follows the number', await until(async () => /from 8 points to 6,/.test(await join()), 5000), await join());
await shot('call-up', '.cdv-form'); await O.fill('#cdv-n', '2'); await O.click('[data-cdv="mv-go"]');
check('called up, and the readiness is shared out over them all', await until(async () => { A = await army(); return A.div.D1.s[0].u[1] === 4; }, 25000) && A.div.D1.rd.p === 5 && A.div.D1.rd.gr === 5, JSON.stringify([A.div, await probe()]).slice(0, 700));
check('the whole upkeep again', await until(async () => bill((await look()).cup, N1), 45000), JSON.stringify(await look()));

/* ── 5. a day of morale, by the resolver ── */
/* its day is put on now, as if the hours had passed; the page asks the server, as it does for all that falls due */
const today = async more => { A = await army(); const now = Date.now(); await put('caDue/' + A.mo.due, { reg: FR, k: 'morale', u: uid, at: now, dep: now, t: now }); await put('caForces/' + uid, { ...A, mo: { ...A.mo, nx: now }, ...more }); await O.evaluate(() => window.claude.use('referee').then(a => a.caResolve()).catch(e => String(e))); };
const base = () => text(O, '.cab-card[data-id="b1"], .cab-card').then(t => t.replace(/\s+/g, ' ')).catch(() => '');
check('a new base’s morale is on its card, before its first day', await until(async () => /Morale 60 of 100/.test(await base()) && /worked out for the first time in/.test(await base()), 15000), (await base()).slice(0, 700));
await today();
/* the next day counts from when this one was due, so the seconds the server took to get to it are off */
check('a day of it moves the morale a step', await until(async () => { A = await army(); return A.bm && A.bm.b1 !== undefined && A.mo.b; }, 45000) && Math.abs(A.bm.b1 - 60) <= 5 && A.mo.nx - A.mo.t <= DAY / 4 && A.mo.nx - A.mo.t > DAY / 4 - 60000, JSON.stringify([A.bm, A.mo]));
const M = A.mo.b.b1;
check('from what is true of it: fed, nowhere to sleep, at peace', M.p.food === 5 && M.p.room === -10 && M.p.furlough === 5 && M.p.weary === 0 && M.g === Math.round(60 + M.p.food + M.p.pay + M.p.room + M.p.furlough), JSON.stringify(M));
await O.click('.cup-why summary').catch(() => {});
check('the card says where it goes, and what makes it', await until(async () => { const t = await base(); return t.includes(`Morale ${A.bm.b1} of 100`) && /What makes its morale\s*It starts from 60\s*Food \+5 fully fed\s*Pay [\s\S]*Room −10 [\s\S]*Furlough \+5 [\s\S]*War weariness \+0 none/.test(t); }, 20000), (await base()).slice(0, 1200));
await shot('morale', '.cab-card');

/* ── 6. very low: units desert ── */
const n0 = (await ledger()).n;
await today({ bm: { b1: 10 } });
check('units desert, the least experienced, out of the ledger', await until(async () => { A = await army(); return A.mo.d && A.mo.d.c.b1 > 0; }, 45000) && A.bm.b1 === 15 && A.mo.d.c.b1 === 1 && (await ledger()).n === n0 + 1, JSON.stringify([A.bm, A.mo, await ledger()]).slice(0, 900));
check('and the card says so', await until(async () => /1 unit has deserted this base\. Soldiers leave while its morale is under 25\./.test(await base()), 20000), (await base()).slice(0, 900));
check('the upkeep is less for it', await until(async () => { const c = (await look()).cup; return !!c && c.food < N1.food; }, 45000), JSON.stringify((await look()).cup));
await shot('desertion', '.cab-card');

/* ── 7. a phone's width, and the dark ── */
await O.setViewportSize({ width: 375, height: 812 });
await sleep(500);
const wide = () => O.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cup-sec, #cup-sec *, .cab-card, .cab-card *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className || e.tagName).slice(0, 5); });
check('at phone width nothing of it is wider than the screen', (await wide()).length === 0, JSON.stringify(await wide()));
await shot('phone', '.cab-card'); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500); await shot('phone-dark', '.cab-card'); await shot('phone-section-dark');
await O.setViewportSize({ width: 1280, height: 900 }); await sleep(300); await shot('desktop-dark', '.cab-card');

await finish();
