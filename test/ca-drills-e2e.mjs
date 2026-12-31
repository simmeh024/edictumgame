// The 10-minute drill (#805; docs/ca-drills.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - an admin makes drills short in the portal, and the wait between two;
//   - in their own real region the op is refused (ca_off) while ca1 is off, and nothing is written there;
//   - their test nation in the Reach has a base with a Training Range and two divisions: one with rifles that are Green, rifles
//     nearly Veteran and tanks beyond it, and one of Veterans alone (written to the Reach's database: founding, building and
//     forming have suites of their own), and food from the tester tools;
//   - the card: the price, the time and what it teaches; Start a drill takes just that food and starts it;
//   - meanwhile no Disband and no Move, and the server refuses them too;
//   - done, brought in when the page asks: the experience in the record, Veteran at the most, and the seal in the ledger;
//   - the card then says when it can drill again, and it can;
//   - the phone's width, with nothing wider than the screen; in the dark.
// Every rule is test/ca-drills.test.mjs's; that nothing shows in a real region is the suite ca-dark's.
//   npm run test:ca-drills
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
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

/* ── 1. an admin, who makes drills short ones ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const ask = (api, q) => O.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
const page0 = await ask('admin', { op: 'caCfg' });
check('the portal has the ten minutes, the food, the experience and the wait', page0 && page0.vals && page0.vals['drill.minutes'] === 10 && page0.vals['drill.food'] === 1 && page0.vals['drill.xp'] === 0.05 && page0.vals['drill.rest'] === 21, JSON.stringify(page0 && (page0.err || Object.entries(page0.vals || {}).filter(([k]) => k.startsWith('drill.')))));
/* a drill of two minutes is 30 seconds here, the wait of 0.12 hours 108 */
const NEW = { 'drill.minutes': 2, 'drill.rest': 0.12 };
const set = await ask('admin', { op: 'caCfgSet', base: page0.v, set: NEW, note: 'Quick drills for the e2e suite' });
check('and takes short ones', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 200));

/* ── 2. in the real region: refused, nothing written ── */
const home = await reg(O), real = (await ask('civic', { op: 'caDrill', rv: 0, d: 'D1', pay: 'cbRealRegio1' })).code;
check('in a real region the op is refused while Citadel Ares 1 is off', home !== FR && real === 'ca_off', JSON.stringify([home, real]));
check('and nothing is written there', !(await getDoc('caForces/' + uidO, '(default)')) && !(await getDoc('caLedger/' + uidO, '(default)')) && (await listDocs('caDue', '(default)')).length === 0);

/* ── 3. their own test nation in the Reach: a base with a Training Range, two divisions, food ── */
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
const t0 = Date.now(), cap = await O.evaluate(() => G.S.nation.loc.r * G.MAP.COLS + G.S.nation.loc.c);
await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c: 10 }, { k: 'build', m: 'boltRifle', mk: 1, c: 60 }], { now: t0, o: 'e2e' }).head, reg: FR });
const bat = (m, c, x) => ({ m, x, pk: c, u: { 1: c }, wc: 0 }), rd = { gr: 1, p: 3, t: t0 };
await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd, s: [bat('boltRifle', 20, 0), bat('boltRifle', 20, 1.99), bat('landship', 10, 2.5)] }, D2: { b: 'b1', n: 2, at: t0, rd, s: [bat('boltRifle', 20, 2)] } } });
await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: cap, lv: 5, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', bb: { range: { lv: 1, at: t0 } } });
await O.reload(); await ready(O);
const cfgOn = () => O.evaluate(() => window.EDICTUM_PROBE.caCfg.caCfg('drill.minutes'));
check('the page has the drill’s minutes from the Reach’s copy of the numbers', await until(async () => (await cfgOn()) === NEW['drill.minutes'], 30000), JSON.stringify(await cfgOn()));
await goTo(O, 'cities');
const card = d => `.cdv-div[data-id="${d}"]`, sec = (d = 'D1') => text(O, card(d)).catch(() => ''), probe = () => O.evaluate(() => { const { CDV } = window.EDICTUM_PROBE.caDivs; return { msg: CDV.msg, busy: CDV.busy, rv: CDV.army && CDV.army.rv, cbe: G.S.nation.cbe || null }; });
const shot = async name => { const l = O.locator(card('D1')); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-drills-${name}.png` }); };
const army = async () => doc(await getDoc('caForces/' + uid)), ledger = async () => doc(await getDoc('caLedger/' + uid)), dues = async () => (await listDocs('caDue')).map(doc).filter(d => d.k === 'drillUp');
const go = card('D1') + ' [data-cdv="drill"]', can = () => O.$eval(go, b => !b.disabled).catch(() => false);

/* ── 4. the card, and a drill begun ── */
const FOOD = Math.ceil(40 * ENTRIES['crew.infantry'].def[0] / 1000), XP = 0.055;
check('the card has the time, what it teaches and the price, and says who stands aside', await until(async () => new RegExp(`Drill\\s*Training takes [^.]*\\. Every battalion below Veteran gains 5\\.5% of the way to its next rank, the Training Range’s 10% extra included\\. 1 battalion stands aside: only battles teach it more\\.[\\s\\S]*Start a drill\\s*${FOOD} food`).test(await sec()) && await can(), 30000), (await sec()).slice(0, 1500));
check('a division of Veterans has nothing to drill for', /Every battalion is Veteran or better: only real battles teach it more\./.test(await sec('D2')) && !(await O.$(card('D2') + ' [data-cdv="drill"]')), (await sec('D2')).slice(0, 900));
await shot('card');
const s1 = await stock();
await O.click(go);
let A = null;
check('Start a drill: it is under way, with the time and the experience shown', await until(async () => { A = await army(); return A.div.D1.dl && A.div.D1.dl.due; }, 25000) && A.div.D1.dl.end - A.div.D1.dl.t === 30000 && A.div.D1.dl.xp === XP && A.rv === 2 && !A.div.D2.dl, JSON.stringify(A).slice(0, 900));
check('the page paid that food, and nothing stays set aside', await until(async () => { const p = await probe(); return p.cbe === null && !p.busy; }, 15000) && Math.abs(s1.food - (await stock()).food - FOOD) <= 3, JSON.stringify([await probe(), s1.food, (await stock()).food, FOOD]));
check('the card says so: under way, and that it stays', await until(async () => /Drill\s*Under way[\s\S]*Until then the division cannot march or change its battalions\. It defends as usual\./.test(await sec()), 10000), (await sec()).slice(0, 1500));
check('with no Disband and no Move; the other division keeps both', (await O.$$(`${card('D1')} [data-cdv="dis"], ${card('D1')} [data-cdv="mv"]`)).length === 0 && (await O.$$(`${card('D2')} [data-cdv="dis"], ${card('D2')} [data-cdv="mv"]`)).length === 2);
await shot('under-way');
const no = []; for (const q of [{ op: 'caDivDisband', d: 'D1' }, { op: 'caDivMove', from: { d: 'D1', i: 0 }, to: { b: 'b1' }, u: { 1: 5 } }, { op: 'caDivMove', from: { d: 'D2', i: 0 }, to: { d: 'D1' }, u: { 1: 5 } }]) no.push((await ask('civic', { rv: A.rv, ...q })).code);
check('the server refuses those as well', no.join() === 'ca_div_drill,ca_div_drill,ca_div_drill' && (await army()).rv === A.rv, JSON.stringify(no));
check('nothing is learned yet, and one event waits for its end', (await ledger()).n === 2 && (await dues()).length === 1 && A.div.D1.s[0].x === 0, JSON.stringify([(await ledger()).n, (await dues()).length]));

/* ── 5. done ── */
check('done, and brought in when the page asks the server: a little experience, Veteran at the most', await until(async () => { A = await army(); return A.div.D1.dl && !A.div.D1.dl.due; }, 90000) && A.div.D1.s.map(s => s.x).join() === `${XP},2,2.5` && A.div.D2.s[0].x === 2, JSON.stringify(A.div).slice(0, 900));
check('sealed in the army ledger, with no unit made or lost', (await ledger()).n === 3 && (await dues()).length === 0, JSON.stringify(await ledger()).slice(0, 500));
check('the card shows the experience, and when it can drill again', await until(async () => /Green \(OR-1\), 5% of the way to Trained[\s\S]*Veteran \(OR-5\)[\s\S]*It has drilled already\. The next drill can start in /.test(await sec()) && !(await can()), 20000), (await sec()).slice(0, 1500));
await shot('rests');
const PAID = 20 * ENTRIES['crew.infantry'].def[0] / 1000;
await until(() => Date.now() > A.div.D1.dl.t + 108500, 110000); await goTo(O, 'nation'); await until(async () => (await view(O)) === 'nation', 10000); await goTo(O, 'cities');
check('then it can again, for the food of the one battalion still below Veteran', await until(can, 30000) && new RegExp(`2 battalions stand aside: only battles teach them more\\.[\\s\\S]*${PAID} food`).test(await sec()), (await sec()).slice(0, 1500));

/* ── 6. a phone's width, and the dark ── */
await shot('desktop');
await O.setViewportSize({ width: 375, height: 812 });
await sleep(500);
const wide = () => O.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cdv-sec, #cdv-sec *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className || e.tagName).slice(0, 5); });
await O.locator(card('D1')).scrollIntoViewIfNeeded(); await sleep(500);
check('at phone width nothing of the section is wider than the screen', (await wide()).length === 0, JSON.stringify(await wide()));
await shot('phone');
await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500);
await shot('phone-dark');
await O.setViewportSize({ width: 1280, height: 900 }); await sleep(300);
await shot('desktop-dark');

await finish();
