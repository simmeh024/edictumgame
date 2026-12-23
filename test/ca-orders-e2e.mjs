// Orders for units (#819, #820; docs/ca-orders.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - an admin sets the tanks' batch to a minute in the portal, a quarter of that in the Reach;
//   - in their own real region the op is refused (ca_off) while ca1 is off, and nothing is written there;
//   - their test nation in the Reach has a base with a Motor Pool and an Armoury and a division of 35 Landships (written
//     to the Reach's database: founding and building are test/ca-base-e2e.mjs's), and materials from the tester tools;
//   - ten tanks: the price and the time shown at once, as the server then charges and keeps them; sealed in the ledger;
//     built and brought in by the resolver when the page asks: the division's battalion filled up, a new one beside it;
//   - a request sent again places nothing;
//   - two orders of rifles, one behind the other; the first called off: all of its price back in the stock, once, through
//     a reload too, and the second moves up;
//   - with the Motor Pool at level III, sixty tanks: 5% off, on two lines, both of their batches brought in together; called
//     off after that: the units built cost what an order of that many does, and the rest is given back;
//   - the phone's width, with nothing wider than the screen; in the dark.
// Every rule is test/ca-orders.test.mjs's; that nothing shows in a real region is the suite ca-dark's.
//   npm run test:ca-orders
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { ordPrice } from '../functions/ca-order-core.js';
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

/* ── 1. an admin, who makes the tanks' batches short ones ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const ask = (api, q) => O.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
const page0 = await ask('admin', { op: 'caCfg' });
check('the portal lists the orders a factory holds, five by default', page0 && page0.vals && page0.vals['order.queue'] === 5, JSON.stringify(page0 && page0.err));
const set = await ask('admin', { op: 'caCfgSet', base: page0.v, set: { 'order.tanks.minutes': [1, 2, 3] }, note: 'Quick tanks for the e2e suite' });
check('and takes a shorter time for a batch of tanks', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 200));

/* ── 2. in the real region: refused, nothing written ── */
const home = await reg(O);
const real = await ask('civic', { op: 'caOrder', id: 'coRealRegio1', b: 'b1', m: 'landship', c: 10, to: '' }), realOff = await ask('civic', { op: 'caOrderOff', id: 'coRealRegio1' });
check('in a real region both ops are refused while Citadel Ares 1 is off', home !== FR && real.code === 'ca_off' && realOff.code === 'ca_off', JSON.stringify([home, real, realOff]));
check('and nothing is written there', (await listDocs(`caForces/${uidO}/ord`, '(default)')).length === 0 && !(await getDoc('caLedger/' + uidO, '(default)')) && (await listDocs('caDue', '(default)')).length === 0);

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
check('the tester tools grant the materials', await until(async () => { const s = await stock(); return s.iron >= 300 && s.oil >= 100 && s.goods >= 100; }, 25000), JSON.stringify(await stock()));
await until(async () => { const d = await getDoc('nations/' + uid); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);
const t0 = Date.now(), cap = await O.evaluate(() => G.S.nation.loc.r * G.MAP.COLS + G.S.nation.loc.c);
await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 35 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [{ m: 'landship', x: 0, pk: 35, u: { 1: 35 }, wc: 0 }] } } });
await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: cap, lv: 1, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', bb: { motor: { lv: 1, at: t0 }, armoury: { lv: 1, at: t0 } } });
await O.reload(); await ready(O);
const cfgOn = () => O.evaluate(() => window.EDICTUM_PROBE.caCfg.caCfg('order.tanks.minutes'));
check('the page has the shorter time from the Reach’s copy of the numbers', await until(async () => JSON.stringify(await cfgOn()) === '[1,2,3]', 30000), JSON.stringify(await cfgOn()));
await goTo(O, 'cities');
const sec = () => text(O, '#cor-sec').catch(() => ''), probe = () => O.evaluate(() => { const { COR } = window.EDICTUM_PROBE.caOrders; return { all: COR.all && COR.all.size, err: COR.err, msg: COR.msg, busy: COR.busy, coe: G.S.nation.coe || null, cor: G.S.nation.cor || [] }; });
const shot = async name => { const l = O.locator('#cor-sec'); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-orders-${name}.png` }); };
check('the Cities page has a Unit orders section, marked as Citadel Ares 1’s, above the divisions', await until(async () => !!(await O.$('#cor-sec[data-ca="ca1"] #cor-go')), 25000)
  && await O.evaluate(() => { const all = [...document.querySelectorAll('section')], i = id => all.findIndex(s => s.id === id); return i('cbb-sec') < i('cor-sec') && i('cor-sec') < i('cdv-sec'); }), JSON.stringify(await probe()));
check('both listeners are there while it is open', await O.evaluate(() => { const l = window.__edictum.listeners().list.map(x => x.name); return l.includes('ca.orders') && l.includes('ca.order-designs'); }));

/* ── 4. ten tanks ── */
const VALS = { ...Object.fromEntries(Object.entries(ENTRIES).filter(([, e]) => e.def !== undefined).map(([k, e]) => [k, e.def])), 'order.tanks.minutes': [1, 2, 3] };
const costOf = (ws, c) => ordPrice(VALS, { ws, tier: 1, c }).p, P10 = costOf('tanks', 10), says = p => Object.entries(p).map(([k, v]) => `${v} ${k}`).join(', ');
const orders = async () => (await listDocs(`caForces/${uid}/ord`)).map(d => ({ id: d.name.split('/').pop(), ...doc(d) }));
const order = async id => doc(await getDoc(`caForces/${uid}/ord/${id}`)), ledger = async () => doc(await getDoc('caLedger/' + uid)), army = async () => doc(await getDoc('caForces/' + uid));
const has = L => Object.values((L.u && L.u.landship) || {}).reduce((t, s) => t + (s.b || 0), 0);
await O.selectOption('#cor-m', 'landship'); await O.selectOption('#cor-to', 'D1');
await O.locator('#cor-n').fill(''); await O.locator('#cor-n').pressSequentially('10');
check('ten Landships: the price and the time at once, as they are typed', await until(async () => new RegExp(`${says(P10)} · all 10 built in (a moment|under a minute)`).test(await sec()) && await O.evaluate(() => document.activeElement && document.activeElement.id === 'cor-n' && document.activeElement.value === '10'), 10000), (await sec()).slice(0, 900));
await shot('form');
const quoted = await O.evaluate(() => { const Q = window.EDICTUM_PROBE.caOrders.mods().ui.quote(Date.now()); return { p: Q.P.p, bm: Q.P.bm, bt: Q.P.bt }; });
const before = await stock(), ledger0 = await ledger();
check('the button says what it orders', (await text(O, '#cor-go')) === 'Order 10 × Landship');
await O.click('#cor-go');
let mine = [];
check('the order is placed, with the price and the time shown', await until(async () => { mine = await orders(); return mine.length === 1; }, 20000) && JSON.stringify(Object.entries(mine[0].p).sort()) === JSON.stringify(Object.entries(quoted.p).sort())
  && mine[0].bm === quoted.bm && mine[0].bt === quoted.bt && mine[0].c === 10 && mine[0].to === 'D1' && mine[0].bm === 15000, JSON.stringify([mine, quoted]).slice(0, 600));
const first = mine[0];
check('the page paid that price, and nothing stays set aside', await until(async () => { const p = await probe(); return p.coe === null && !p.busy; }, 15000), JSON.stringify(await probe()));
const paid = await stock();
check('the price left the stock', RES.every(r => { const d = before[r] - paid[r]; return d > (P10[r] || 0) - 1.5 && d <= (P10[r] || 0) + 0.5; }), JSON.stringify({ before, paid, P10 }));
const ledger1 = await ledger();
check('the order is sealed in the army ledger, and no unit is there yet', ledger1.n >= ledger0.n + 1 && ledger1.h !== ledger0.h, JSON.stringify([ledger0.n, ledger1.n]));
check('built, and brought in when the page asks the server', await until(async () => (await order(first.id)).st === 'done', 60000), JSON.stringify(await order(first.id)));
const A1 = await army();
check('45 Landships in the ledger; the division’s battalion is full and a second one stands beside it', has(await ledger()) === 45 && JSON.stringify(A1.div.D1.s.map(s => s.u['1'])) === '[40,5]' && A1.rv === 2, JSON.stringify(A1).slice(0, 500));
check('the page shows them in the division, and no order', await until(async () => /40 of 40 tanks[\s\S]*5 of 40 tanks/.test(await text(O, '#cdv-sec')) && /No units are being built\./.test(await sec()), 20000), (await sec()).slice(-300));
const again = await ask('civic', { op: 'caOrder', id: first.id, b: 'b1', m: 'landship', c: 500, to: '' });
check('the same request again is answered with the order that stands', again.ok === true && again.dup === true && again.order.c === 10 && (await orders()).length === 1, JSON.stringify(again).slice(0, 300));
const unpaid = await ask('civic', { op: 'caOrder', id: 'coNeverPaid1', b: 'b1', m: 'landship', c: 10, to: '' });
check('one never paid for is refused', unpaid.code === 'ca_ord_unpaid' && (await orders()).length === 1, JSON.stringify(unpaid));

/* ── 5. two orders of rifles; the first called off ── */
await O.selectOption('#cor-m', 'boltRifle'); await O.selectOption('#cor-to', '');
const s5 = await stock();
async function orderNow(c) { const n = (await orders()).length; await O.locator('#cor-n').fill(String(c)); await O.click('#cor-go:not([disabled])'); await until(async () => (await orders()).length === n + 1 && !(await probe()).busy && (await probe()).coe === null, 25000); }
await orderNow(20); await orderNow(10);
const rifles = (await orders()).filter(o => o.m === 'boltRifle').sort((a, b) => a.s - b.s), [R1, R2] = rifles;
check('two orders at the Armoury, the second behind the first', rifles.length === 2 && R1.c === 20 && R2.c === 10 && R2.s === R1.s + 2 * R1.bm && R1.bm === 150000, JSON.stringify(rifles).slice(0, 600));
check('the page shows both, one being built and one waiting', await until(async () => /Fort Ardent, Armoury 1 line · 2 of 5 orders\s*20 × Bolt-action rifle Being built[\s\S]*10 × Bolt-action rifle Waiting/.test(await sec()), 15000), (await sec()).slice(-700));
await O.click(`#cor-sec [data-cor="off"][data-id="${R1.id}"]`);
const P20 = costOf('arms', 20);
check('Call off says what comes back, before it does', await until(async () => new RegExp(`20 will not be built, and ${says(P20)} come back to your stock\\.`).test(await sec()), 10000), (await sec()).slice(-700));
await shot('call-off');
const s5b = await stock();
await O.click('#cor-sec [data-cor="off-go"]');
check('called off: every unit’s price given back', await until(async () => (await order(R1.id)).st === 'off', 20000) && JSON.stringify(Object.entries((await order(R1.id)).rf).sort()) === JSON.stringify(Object.entries(R1.p).sort()), JSON.stringify(await order(R1.id)));
check('it is back in the stock, listed once', await until(async () => (await probe()).cor.filter(x => x === R1.id).length === 1, 15000), JSON.stringify(await probe()));
const s5c = await stock();
check('to the last unit of it', RES.every(r => { const d = s5c[r] - s5b[r]; return d >= (P20[r] || 0) - 0.01 && d < (P20[r] || 0) + 1.5; }), JSON.stringify({ s5b, s5c, P20 }));
const R2b = await order(R2.id);
check('the second starts now', R2b.s === (await order(R1.id)).off && R2b.st === 'on', JSON.stringify(R2b));
await sleep(6000); await O.reload(); await ready(O); await goTo(O, 'cities');
await until(async () => (await probe()).all !== null && !!(await O.$('#cor-go')), 25000); await sleep(3500);
const s5d = await stock();
check('kept through a reload, and not given back twice', (await probe()).cor.filter(x => x === R1.id).length === 1 && RES.every(r => s5d[r] - s5c[r] < 3 && s5d[r] >= s5c[r] - 0.5), JSON.stringify({ s5c, s5d, p: await probe() }));

/* ── 6. a Motor Pool of level III has two lines (#820): sixty tanks, called off once some are built ── */
await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: cap, lv: 3, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', bb: { motor: { lv: 3, at: t0 }, armoury: { lv: 1, at: t0 } } });
await grant();
await until(async () => (await stock()).iron >= 345, 25000);
await goTo(O, 'cities'); await until(async () => !!(await O.$('#cor-go')), 25000);
await O.selectOption('#cor-m', 'landship'); await O.locator('#cor-n').fill('60');
check('the price has 5% off, and two lines build twenty at a time', await until(async () => new RegExp(`${says(costOf('tanks', 60))} · 5% off · all 60 built in [\\s\\S]*The first 20 are ready in .*, then 20 more every`).test(await sec()) && /on 2 lines/.test(await sec()), 25000), (await sec()).slice(0, 1200));
await orderNow(60);
const T = (await orders()).filter(o => o.m === 'landship' && o.c === 60)[0];
check('sixty Landships are ordered, on both lines from the start', !!T && T.st === 'on' && T.dc === 0.05 && JSON.stringify(T.l) === JSON.stringify([T.s, T.s]) && T.p.iron === 342, JSON.stringify(T));
await until(async () => (await order(T.id)).n >= 10, 45000);
check('two batches came in together', [20, 40].includes((await order(T.id)).n), JSON.stringify(await order(T.id)));
await O.click(`#cor-sec [data-cor="off"][data-id="${T.id}"]`); await until(async () => !!(await O.$('#cor-sec [data-cor="off-go"]')), 10000);
check('Call off says what the built units cost, when some of the discount goes', await until(async () => { const t = await sec(); return /The 20 built are yours, at the price of an order for 20: the full discount was for all 60\. 40 will not be built, and 222 iron, 74 oil, 56 goods come back/.test(t) || /The 40 built are yours\. 20 will not be built, and 114 iron, 38 oil, 29 goods come back/.test(t); }, 5000), (await sec()).slice(-700));
await O.click('#cor-sec [data-cor="off-go"]');
check('called off after a batch or more', await until(async () => (await order(T.id)).st === 'off', 20000), JSON.stringify(await order(T.id)));
const T2 = await order(T.id), kept = costOf('tanks', T2.cut);
check('the built ones cost what an order of that many does; the rest is given back', T2.cut >= 20 && T2.cut < 60 && T2.cut % 20 === 0 && RES.every(r => (T2.rf[r] || 0) + (kept[r] || 0) === (T2.p[r] || 0)), JSON.stringify(T2));
check('the built ones are the nation’s', await until(async () => has(await ledger()) === 45 + T2.cut, 45000), String(has(await ledger())) + ' ' + JSON.stringify(await order(T.id)));

/* ── 7. a phone's width, and the dark ── */
await O.locator('#cor-n').fill('500');
check('typing a number presses its button too', await until(async () => await O.evaluate(() => [...document.querySelectorAll('#cor-quick button')].map(b => b.getAttribute('aria-pressed')).join()) === 'false,false,false,true', 5000));
await shot('desktop');
await O.setViewportSize({ width: 375, height: 812 });
await sleep(500);
const wide = () => O.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cor-sec, #cor-sec *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className || e.tagName).slice(0, 5); });
await O.locator('#cor-sec').scrollIntoViewIfNeeded(); await sleep(500);
check('at phone width nothing of the section is wider than the screen', (await wide()).length === 0, JSON.stringify(await wide()));
const snap = name => O.screenshot({ path: `${OUT}/ca-orders-${name}.png` });
await O.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('.cor-form').getBoundingClientRect(); window.scrollBy(0, r.top - 130); }); await sleep(500);
await snap('phone');
await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500);
await snap('phone-dark');
await O.setViewportSize({ width: 1280, height: 900 }); await sleep(300);
await shot('desktop-dark');

await finish();
