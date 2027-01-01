// The Armed Forces page (#806; docs/ca-army.md), in a real game page on the emulators, in the Forbidden Reach at 4×:
//   - the page is in the menu after Cities; with no base it says what an army begins with;
//   - then the player's test nation has two bases and three divisions, one behind its marks, one on a march and one tired, written to
//     the Reach's database (as in test/ca-war-room-e2e.mjs). The simple view has a line for each, with the strength the
//     server works out, its readiness and its refit; Refit is pressed there, on the server, and its end shows with no reload;
//   - the expert view, opened and walked through with the keyboard alone: the Order of Battle, a division with its marks, sections,
//     tags and self-defence, the counter table; news leaves what is open and where the focus is; names, headings and tables for a screen reader;
//   - in the dark theme, and at a phone's width: one compact list, nothing wider than the screen.
// That a real region has none of it while ca1 is off is the suite ca-dark's; the words are test/ca-army.test.mjs's.
//   npm run test:ca-army
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, pastBattles, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { blueprintOf, designNext } from '../functions/ca-designs.js';
import { armyOf, strCfg } from '../functions/ca-strength.js';
import CONFIG from '../functions/ca-config.json' with { type: 'json' };

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', RES = ['iron', 'oil', 'goods'];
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

/* the battle formula's stand-in numbers, and refits that take half a minute here */
const NUM = { ...STAND_IN, 'refit.minutes': 2, 'refit.perMark': 0 };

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
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: NUM, note: 'The Armed Forces page for the e2e suite' });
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
await settle(O); await establish(O);
await until(async () => (await who(O)).adm, 30000);
await until(async () => { const d = await frGet('nations/' + me); return !!d && JSON.parse(fieldsText(d.fields) || '{}').loc; }, 20000);

/* ── 2. no army yet: the page is in the menu, and says what it begins with ── */
const MIN = 60000, VALS = { ...Object.fromEntries(Object.entries(CONFIG.entries).map(([k, e]) => [k, e.def])), ...NUM };
const text = (sel, p = O) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel), main = () => text('#main');
const menu = () => O.evaluate(() => [...document.querySelectorAll('.nav [data-act="go"][data-v]')].map(b => b.dataset.v));
check('the Armed Forces page is in the menu, after Cities', await until(async () => { const m = await menu(); return m.includes('army') && m.indexOf('army') > m.indexOf('cities'); }, 15000), (await menu()).join());
await O.evaluate(() => document.querySelector('.nav [data-act="go"][data-v="army"]').click());
check('its page opens from there, and the menu marks it', await until(async () => (await view(O)) === 'army' && /Armed Forces/.test(await text('#main h1')) && (await O.evaluate(() => { const b = document.querySelector('.nav [data-v="army"]'); return b.getAttribute('aria-current') === 'page' || /\bon\b/.test(b.className); })), 25000), await main());
check('with no base it says what an army begins with', await until(async () => /You have no military base yet\./.test(await main()), 25000), await main());

/* ── 3. an army: three bases' worth of it, one division behind its marks, one away, one tired ── */
async function grant() {
  await goTo(O, 'nation'); await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000); await O.click('.fr-bar [data-act="frt-go"]');
  await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-iron')), 15000); for (const r of RES) await O.fill('#frt-' + r, '400'); await O.click('[data-act="frt-mat"]');
}
await grant();
const stock = () => O.evaluate(() => window.EDICTUM_PROBE.caOrders.stock()), granted = () => until(async () => { const s = await stock(); return s.iron >= 300 && s.oil >= 100 && s.goods >= 100; }, 25000);
let has = await granted(); if (!has) { await O.reload(); await ready(O); has = await granted(); } check('the tester tools grant the materials of a refit', has, JSON.stringify(await stock()));
const spot = await O.evaluate(() => { const { MAP } = G, T = G.territory(), my = T.byId[G.S.uid], cap = G.S.nation.loc.r * MAP.COLS + G.S.nation.loc.c, own = [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[cap * 6 + d]).filter(x => x >= 0 && MAP.T[x] >= 2 && T.owner[x] === my && !T.isCap[x]); return { cap, own }; });
check('there is land of its own beside the capital', spot.own.length >= 2, JSON.stringify(spot));
const t0 = Date.now(), slot = (m, u, more = {}) => ({ m, x: 0, pk: Object.values(u).reduce((a, b) => a + b, 0), u, wc: 0, ...more }), design = (m, k) => { let r = blueprintOf(m); for (let i = 0; i < k; i++) r = designNext(r, i % 6, { sb: 0.02 }); return r; };
const des = { landship: design('landship', 7), boltRifle: design('boltRifle', 2) }, ARMY = { v: 1, t: t0, reg: FR, rv: 1, bm: { b1: 100, b2: 40 }, rs: { b1: [slot('boltRifle', { 3: 12 })] }, div: {
  D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 1, t: t0 }, s: [slot('boltRifle', { 3: 40 }, { x: 2 }), slot('boltRifle', { 3: 30 })] },
  D2: { b: 'b1', n: 2, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot('landship', { 7: 10, 8: 20 }), slot('landship', { 8: 15 })] },
  D3: { b: 'b2', n: 3, at: t0, mr: 'M3', rd: { gr: 1, p: 2, t: t0 }, s: [slot('landship', { 7: 20 })] } } };
const head = ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'boltRifle', mk: 3, c: 82 }, { k: 'build', m: 'landship', mk: 7, c: 30 }, { k: 'build', m: 'landship', mk: 8, c: 35 }], { now: t0, o: 'e2e' }).head;
for (const [m, r] of Object.entries(des)) await put(`caForces/${me}/des/${m}`, { v: 1, t: t0, ...r, reg: FR });
await put('caLedger/' + me, { ...head, reg: FR }); await put('caForces/' + me, ARMY);
await put(`caForces/${me}/mar/M3`, { v: 1, t: t0, reg: FR, div: 'D3', b: 'b2', h: [spot.own[1], spot.cap], g: 'oo', at: [t0, t0 + 40 * MIN], dep: t0, end: t0 + 40 * MIN, sp: 1, m: 1, rp: false, rd: 1, rl: 1, sea: false, due: 'dueM3', to: spot.cap, fo: '', pt: 0, cs: false, cv: 0, rt: 0, st: 'go', k: 'mv' });
await put('caDue/dueM3', { reg: FR, k: 'arrive', at: t0 + 40 * MIN, dep: t0, t: t0, u: me, x: 'M3' });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: spot.cap, lv: 3, at: t0, k: 'camp', w: 'Vigil', nm: 'Camp Vigil', bb: { motor: { lv: 1, at: t0 }, armoury: { lv: 1, at: t0 } } });
await put(`caForces/${me}/bas/b2`, { v: 1, t: t0, reg: FR, c: spot.own[1], lv: 1, at: t0 + 1, k: 'fort', w: 'Aquila', nm: 'Fort Aquila' });
await putSummary(me, { v: 1, t: t0, reg: FR, title: 'militia', bases: [{ id: 'b1', hex: spot.cap, lv: 3, nm: 'Camp Vigil' }, { id: 'b2', hex: spot.own[1], lv: 1, nm: 'Fort Aquila' }] });
await O.reload(); await ready(O);
await until(() => O.evaluate(k => window.EDICTUM_PROBE.caCfg.caCfg('battle.cap.forces') === k, NUM['battle.cap.forces']), 30000);

/* ── 4. the simple view, which a player starts with ── */
const N = armyOf(head, des, ARMY, strCfg(k => VALS[k]).cfg), num = x => String(Math.round(x)), row = id => text(`.cay-d[data-id="${id}"]`);
await goTo(O, 'army');
check('a line for each division, in the simple view', await until(async () => (await O.$$('.cay-d')).length === 3 && !!(await O.$('#cay-v-simple[aria-pressed="true"]')), 40000), await main());
check('each with the strength the server works out for it', await until(async () => { for (const id of ['D1', 'D2', 'D3']) if (!new RegExp(` ${num(N.divs[id].s)} strength `).test(await row(id))) return false; return true; }, 25000), JSON.stringify([N.divs.D1.s, N.divs.D2.s, N.divs.D3.s, await row('D1'), await row('D2'), await row('D3')]));
check('and the whole army’s at the top', new RegExp(`^${num(N.total)} strength, and \\d+ in reserve 3 divisions 147 units`).test(await text('.cay-fig')), await text('.cay-fig'));
check('its base, what it is doing and its readiness', /1st Division INFANTRY Camp Vigil, at its base · 70 squads .+1 of \d · next in \d+ min/i.test(await row('D1')) && /Fort Aquila, on a march/.test(await row('D3')), [await row('D1'), await row('D3')].join(' | '));
check('and its refit: one is up to date, one is behind, and one is away', await until(async () => /Up to date$/.test(await row('D1')) && /Refit 1 battalion: \d+ iron/.test(await row('D2')) && /away on a march: units are refitted at their base alone\.$/.test(await row('D3')), 25000), [await row('D1'), await row('D2'), await row('D3')].join(' | '));
await O.evaluate(() => window.scrollTo(0, 0)); await sleep(400); await O.screenshot({ path: `${OUT}/ca-army-simple.png`, fullPage: true });

/* ── 5. Refit, from there ── */
await O.locator('#crf-b-D2').click();
check('Refit there places it on the server', await until(async () => { const a = doc(await frGet('caForces/' + me)); return !!(a.div.D2.s[0].rf && a.div.D2.s[0].rf.to === 8); }, 30000), JSON.stringify([doc(await frGet('caForces/' + me)).div.D2, await row('D2')]));
check('and the line says so, with no reload', await until(async () => /In refit, done in|Up to date/.test(await row('D2')) && /in refit/i.test(await row('D2')), 15000), await row('D2'));
check('until it is done, by itself', await until(async () => { const a = doc(await frGet('caForces/' + me)); return !a.div.D2.s[0].rf && /at its base .+Up to date$/.test(await row('D2')); }, 75000), await row('D2'));

/* ── 6. the expert view, with the keyboard alone ── */
const active = () => O.evaluate(() => { const a = document.activeElement; return a ? a.id || a.tagName : ''; });
await O.focus('#cay-v-simple'); await O.keyboard.press('Tab'); check('the switch is reached with Tab', (await active()) === 'cay-v-expert', await active()); await O.keyboard.press('Enter');
check('Enter opens the expert view, and the focus stays on the switch', await until(async () => !!(await O.$('#cay-v-expert[aria-pressed="true"]')) && /Order of Battle/.test(await main()) && (await active()) === 'cay-v-expert', 20000), await active());
check('both bases are open, their divisions folded', await O.evaluate(() => [...document.querySelectorAll('.cay details')].map(d => d.dataset.uxk + (d.open ? '+' : '')).join()) === 'b:b1+,d:D1,d:D2,r:b1,b:b2+,d:D3,r:b2', await O.evaluate(() => [...document.querySelectorAll('.cay details')].map(d => d.dataset.uxk + (d.open ? '+' : '')).join()));
check('a base has its strength and morale', /Camp Vigil FORT 2 of \d divisions · strength \d+ · morale 100 of 100/i.test(await text('#cay-s-b-b1')), await text('#cay-s-b-b1'));
await O.focus('#cay-s-b-b1'); await O.keyboard.press('Tab'); await O.keyboard.press('Tab'); check('Tab goes down the tree', (await active()) === 'cay-s-d-D2', await active()); await O.keyboard.press('Enter'); await sleep(300);
const card = () => text('.cay details[data-uxk="d:D2"]');
check('Enter opens a division: its battalions with marks, sections, tags and self-defence', await until(async () => /Mk 8 · 30 tanks · strength \d+/.test(await card()) && !!(await O.$('details[data-uxk="d:D2"] .cay-secs')) && /Weak /.test(await card()) && /Self-defence Landship: smoke launchers \(level 1 of 5\), still without spaced armour/i.test(await card()), 15000), await card());
/* news while it is open: a battalion gains experience; nothing folds, and the focus stays */
await put('caForces/' + me, { bm: { b1: 60, b2: 40 }, rv: 50, t: Date.now() }, true);
check('news is there with no reload, and leaves what is open and where the focus is', await until(async () => /morale 60 of 100/.test(await text('#cay-s-b-b1')), 15000) && !!(await O.$('details[data-uxk="d:D2"][open]')) && (await active()) === 'cay-s-d-D2', JSON.stringify([await text('#cay-s-b-b1'), await active()]));
check('the orders of its card work there: Disband asks first', await (async () => { await O.locator('details[data-uxk="d:D2"] [data-cdv^="disband"], details[data-uxk="d:D2"] [data-cdv="dis"]').first().click(); return until(async () => /Disband[\s\S]*(Keep|Cancel|No)/i.test(await card()), 8000); })(), await card());
await O.evaluate(() => { window.EDICTUM_PROBE.caDivs.CDV.ui = {}; }); await goTo(O, 'nation'); await until(async () => (await view(O)) === 'nation', 8000); await goTo(O, 'army');
check('the counter table has the formula’s numbers', await until(async () => /Tanks \+15% – +\+5%/.test((await text('.cay-t')).replace(/no difference/g, '')), 15000), await text('.cay-t'));
check('the view and the open division are kept when one comes back', !!(await O.$('#cay-v-expert[aria-pressed="true"]')) && !!(await O.$('details[data-uxk="d:D2"][open]')));
/* what a screen reader needs: names, headings in order, tables with heads */
const heard = await O.evaluate(() => { const c = document.querySelector('#main'), nm = e => (e.getAttribute('aria-label') || e.textContent || '').trim() || (e.labels && e.labels[0] && e.labels[0].textContent) || '', hs = [...c.querySelectorAll('h1,h2,h3,h4')].filter(h => h.offsetParent).map(h => +h.tagName[1]);
  return { noName: [...c.querySelectorAll('.cay button,.cay summary,.cay select,.cay input')].filter(e => e.offsetParent && !nm(e)).map(e => e.outerHTML.slice(0, 120)), hs: hs.join(''), jump: hs.some((h, i) => i && h > hs[i - 1] + 1), th: [...c.querySelectorAll('.cay-t')].every(t => t.caption && [...t.querySelectorAll('th')].every(h => h.scope)), twice: [...c.querySelectorAll('[id]')].map(e => e.id).filter((x, i, l) => l.indexOf(x) !== i) }; });
check('every button has a name, the headings go in order, the tables have heads, no id is there twice', !heard.noName.length && !heard.jump && heard.th && !heard.twice.length, JSON.stringify(heard));
await O.evaluate(() => window.scrollTo(0, 0)); await sleep(400); await O.screenshot({ path: `${OUT}/ca-army-expert.png`, fullPage: true });

/* ── 7. the dark theme, and a phone ── */
await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500); await O.screenshot({ path: `${OUT}/ca-army-expert-dark.png`, fullPage: true });
await O.evaluate(() => { const f = G.UX.UXP.data.folds; for (const k of Object.keys(f)) if (/^native:army:/.test(k)) delete f[k]; for (const k of Object.keys(sessionStorage)) if (/^edictum\.ux:/.test(k)) { const d = JSON.parse(sessionStorage.getItem(k)); d.folds = {}; sessionStorage.setItem(k, JSON.stringify(d)); } }); await O.setViewportSize({ width: 375, height: 812 }); await O.reload(); await ready(O); await goTo(O, 'army');
check('after a reload the expert view is still chosen; on a phone its bases are folded into one list', await until(async () => !!(await O.$('#cay-v-expert[aria-pressed="true"]')) && (await O.$$('.cay-b')).length === 2 && !(await O.$('.cay details[open]')), 40000), await main());
const wide = async () => O.evaluate(() => { const w = document.documentElement.clientWidth, l = [...document.querySelectorAll('.cay *')].filter(e => e.getBoundingClientRect().width > 1 && !e.closest('.u-sr')); return { n: l.length, over: l.filter(e => e.getBoundingClientRect().right > w + 1).map(e => String(e.className || e.tagName)).slice(0, 6), page: document.documentElement.scrollWidth - w }; });
await O.click('#cay-s-b-b1'); await sleep(200); await O.click('#cay-s-d-D2'); await until(async () => !!(await O.$('details[data-uxk="d:D2"] .cay-secs')), 10000); await sleep(300); const w1 = await wide();
check('opened, nothing of it is wider than the screen', w1.n > 60 && !w1.over.length && w1.page <= 0, JSON.stringify(w1)); await O.evaluate(() => window.scrollTo(0, 0)); await sleep(300); await O.screenshot({ path: `${OUT}/ca-army-expert-phone.png`, fullPage: true });
await O.click('#cay-v-simple'); await until(async () => (await O.$$('.cay-d')).length === 3 && /Up to date$/.test(await row('D1')), 15000); const w2 = await wide(), tall = await O.evaluate(() => [...document.querySelectorAll('.cay-d')].map(e => Math.round(e.getBoundingClientRect().height)));
check('the simple view is one compact list there', !w2.over.length && w2.page <= 0 && tall.every(h => h < 190), JSON.stringify([w2, tall])); await O.evaluate(() => window.scrollTo(0, 0)); await sleep(300); await O.screenshot({ path: `${OUT}/ca-army-simple-phone.png`, fullPage: true });
await O.emulateMedia({ colorScheme: 'light' }); await sleep(300); await O.screenshot({ path: `${OUT}/ca-army-simple-phone-light.png`, fullPage: true });

/* ── 8. the way there from the Cities page ── */
await O.setViewportSize({ width: 1280, height: 900 }); await goTo(O, 'cities'); await until(async () => !!(await O.$('#cdv-sec .cdv-all button')), 25000); await O.locator('#cdv-sec .cdv-all button').click();
check('the Divisions section leads to it, and has the same cards as before', await until(async () => (await view(O)) === 'army' && !!(await O.$('.cay-d')), 10000));

await finish();
