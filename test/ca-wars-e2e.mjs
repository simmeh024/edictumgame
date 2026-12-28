// How a war ends (#844; docs/ca-wars.md), in a real game page on the emulators, in the Forbidden Reach at 4x:
//   - a war with a player's nation begins with its casus belli: its box shows the score, the demanded land and when it ends;
//   - a ceasefire in it (#845): offered in a form and taken back; the other side's taken; no attack while it holds, on the page
//     or by the referee; ended early after a warning; a computer nation takes one at once;
//   - the demanded hex is won with the game's own attack: the battle counts at once, and the war ends once it has been held;
//   - its time up, the page asks the server, which seals the peace: the card, once; the peace in this nation's record, in its
//     history, the bell and the ledger; a truce in the box, and the server refuses the next casus belli and the next war;
//   - a computer nation's war on this one: its demands accepted from the pop-up, line by line first, and the war is over;
//   - in the dark theme and at a phone's width, with nothing wider than the screen.
// Every rule is test/ca-wars.test.mjs's, the page's words test/ca-wars-page.test.mjs's, the ways it ends on the emulators alone
// test/ca-casus-store.test.mjs's.
//   npm run test:ca-wars
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, clickPast, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', EVEN = 'e2e-even';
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
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
/* a second admin, who stays in the real world: a test nation's account has no console */
const A = await player('admin');
await setClaims(await open(A), { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
const admin = q => A.evaluate(q => window.claude.use('admin').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e) })), q);
await until(async () => !(await admin({ op: 'caCfg' })).err, 20000);
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'cease.max': 5, 'cease.offer': 20 }, note: 'Strength for the e2e suite' });
check('the portal takes the numbers of strength', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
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
const mineRec = async () => { const d = await frGet('nations/' + me); return d && JSON.parse(fieldsText(d.fields) || '{}'); };
await until(async () => !!((await mineRec()) || {}).loc, 20000);
/* the rules let a save grow 1.35 times a day from the last saved figure, so that figure is raised first (as ca-base-e2e does) */
const grow = async pop => { for (let i = 0; i < 5; i++) { await put('nations/' + me, { pop }, true); await O.evaluate(p => { const n = G.clone(G.S.nation); n.pop = p; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop);
  if (await until(async () => ((await mineRec()) || {}).pop >= pop - 0.1, 8000)) return true; } return false; };

/* -- 2. the test nation, big enough for war, and a neighbour as big -- */
check('the test nation grows to 40 million people', await grow(40));
const t0 = Date.now(), slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 });
const army = async (uid, c, hex) => { await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c }], { now: t0, o: 'e2e' }).head, reg: FR });
  await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(c)] } } });
  await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: hex, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Secret' }); };
/* its neighbour, at least six hexes from every other capital */
const place = await O.evaluate(() => { const { MAP, territory } = G, l = G.S.nation.loc, cap = l.r * MAP.COLS + l.c, T = territory(), out = [];
  let ring = new Set([cap]); const seen = new Set(ring);
  for (let k = 0; k < 14 && !out.length; k++) { const next = new Set(); for (const c of ring) for (let d = 0; d < 6; d++) { const x = MAP.nbr[c * 6 + d]; if (x >= 0 && !seen.has(x)) { seen.add(x); next.add(x); } } ring = next;
    if (k >= 5) for (const c of ring) if (MAP.T[c] >= 2 && T.owner[c] < 0 && [0, 1, 2, 3, 4, 5].every(d => MAP.T[MAP.nbr[c * 6 + d]] >= 2)) { out.push(c); break; } }
  return { cap, out, cols: MAP.COLS }; });
check('there is room for a neighbour', place.out.length === 1, JSON.stringify(place));
const src = await frGet('nations/' + me), rec = JSON.parse(fieldsText(src.fields)), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const other = async (uid, name, c, pop) => { const n = { ...rec, name, capital: name + 'holm', founded: t0 - 5 * 86400000, loc: at(c), claims: [], conq: [], log: [], wars: {}, pop, pk: pop, popAt: Date.now(), cities: (rec.cities || []).slice(0, 1).map(x => ({ ...x, c, nm: name + 'holm' })) };
  for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete n[k];
  const { z: _z, ...fields } = src.fields;
  return (await fetch(root + 'nations/' + uid, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: name }, pop: { doubleValue: pop }, j: { stringValue: JSON.stringify(n) }, army: { doubleValue: 0.1 } } }) })).status === 200; };
check('and it stands in the Reach', await other(EVEN, 'Corvin', place.out[0], 41));
/* as strong as the test nation's Home Guard, or it would be too weak to attack */
await army(EVEN, 20, place.out[0]);
await O.reload(); await ready(O);
await until(() => O.evaluate(ids => ids.every(id => !!G.S.world[id]), [EVEN]), 20000);
const visit = id => O.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = id; document.querySelector('.layout').appendChild(b); b.click(); b.remove(); }, id);
const box = () => text(O, '.rel-card'), dlg = () => text(O, '#cas-dlg'), shot = async (sel, name) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-wars-${name}.png` }); };
const casus = async id => doc(await frGet('caCasus/' + id)), war = async id => doc(await frGet('caWars/' + [me, id].sort().join('~')));

/* -- 3. a war for one hex of the neighbour's, begun from its casus belli -- */
const HOUR = 3600000, h = HOUR / 4, pick = () => O.evaluate(id => { const keep = G.S.nation, n = G.clone(keep); n.wars = { ...(n.wars || {}), [id]: { t: Date.now() - 60000 } }; G.S.nation = n; try { const T = G.territory(), mi = T.byId[G.myId()], P = window.EDICTUM_PROBE.csg; let best = null;
  for (const [cell, reach] of G.frontier(T)) { const bi = T.owner[cell], o = T.list[bi]; if (!o || o.id !== id || T.isCap[cell] || (P && P.csgCity(T, cell))) continue; const p = G.battle(T, cell, mi, bi, reach).p; if (!best || p > best.p) best = { cell, p }; } return best; } finally { G.S.nation = keep; } }, EVEN);
/* the hex of the neighbour's with the best odds, seen as if the war were on: only an enemy's land can be attacked */
let goal = await until(pick, 15000);
check('its land borders Corvin’s', !!goal, JSON.stringify([place, goal]));
const cb = 'cbE2eWars001', tb = Date.now(), pair = [me, EVEN].sort().join('~');
check('its casus belli stands, and its time to answer has passed', await put('caCasus/' + cb, { v: 1, t: tb, reg: FR, p: pair, u: me, un: 'Ownerland', d: EVEN, dn: 'Corvin', r: 'land', m: [{ k: 'hex', c: [goal.cell] }, { k: 'sorry' }], at: tb - 3000000, w: tb - 1000, x: tb + 64800000, a: tb + 302400000, st: 'on', live: true, open: true, cv: 1, due: '' }));
await visit(EVEN); await until(async () => !!(await O.$('.rel-card [data-act="war-ask"]')), 25000);
await O.click('.rel-card [data-act="war-ask"]'); await O.waitForSelector('.rel-card [data-act="war-declare"]', { timeout: 10000 }); await O.click('.rel-card [data-act="war-declare"]');
check('the war begins, and the server keeps its goal', await until(async () => { const w = await war(EVEN); return !!w && w.st === 'war' && w.a === me && w.hex[0] === goal.cell && w.c === cb; }, 30000), JSON.stringify([await war(EVEN), ((await mineRec()) || {}).wars]) + await box());
check('its box has the score, the land and the end', await until(async () => /Even[\s\S]*You do not hold the hex you demand yet[\s\S]*No battle has been decided yet[\s\S]*Win a battle within[\s\S]*At the latest it ends/.test(await box()), 20000), await box());
await shot('.rel-card', 'even');

/* -- 3b. a ceasefire (#845) -- */
const over = sel => O.evaluate(sel => { const W = document.documentElement.clientWidth, seen = [...document.querySelectorAll(sel + ', ' + sel + ' *')].filter(e => e.getBoundingClientRect().width > 0); return { n: seen.length, over: seen.filter(e => e.getBoundingClientRect().right > W + 1).map(e => String(e.className || e.tagName)).slice(0, 5) }; }, sel); let wide;
await until(async () => !!(await O.$('.rel-card [data-ccf="ask-offer"]')), 15000); await O.click('.rel-card [data-ccf="ask-offer"]');
check('a ceasefire is offered in a form that says what it brings', await until(async () => /Offer Corvin a ceasefire[\s\S]*It is no peace[\s\S]*Marches against each other turn back[\s\S]*Sieges between you stand still[\s\S]*Corvin has 5 h/.test(await dlg()), 10000), await dlg());
const till = await text(O, '#ccf-u'); await O.selectOption('#ccf-n', '3'); check('and until when, for the days chosen', await until(async () => (await text(O, '#ccf-u')) !== till, 5000), till); await shot('#cas-dlg .cas', 'cease-form');
await O.click('#ccf-go'); check('offered: the server has it, and the box says so', await until(async () => { const w = await war(EVEN); return w.co && w.co.u === me && w.co.n === 3 && /You offered a ceasefire of 3 days/.test(await box()) && !(await O.$('#cas-dlg')); }, 25000), JSON.stringify((await war(EVEN)).co) + await box() + await dlg());
await O.click('.rel-card [data-ccf="off"]'); check('taken back', await until(async () => !(await war(EVEN)).co && /You can offer a ceasefire again/.test(await box()), 20000), await box());
const tc = Date.now(); await put('caWars/' + pair, { co: { u: EVEN, n: 1, at: tc, x: tc + 20 * h } }, true); check('the other side’s offer waits in the box, with what it brings', await until(async () => /Corvin offers you a ceasefire of one day[\s\S]*Marches against[\s\S]*Take the ceasefire[\s\S]*Refuse/.test(await box()), 20000), await box()); await shot('.rel-card', 'cease-offer');
await goTo(O, 'nation'); check('and on the first page', await until(async () => /Ceasefire\s*Corvin offers you a ceasefire of one day/.test(await text(O, '.ccf-n')), 20000), await text(O, 'main')); await O.click('.ccf-n'); await until(async () => (await view(O)) === 'visit', 10000);
const x0 = (await war(EVEN)).x; await O.click('.rel-card [data-ccf="take"]'); check('taken: it holds a day of the Reach, and the war’s end moves with it', await until(async () => { const w = await war(EVEN); return w.cf && w.cf.ok === me && w.cf.x - w.cf.at === 24 * h && w.x === x0 + 24 * h && !w.co; }, 25000), JSON.stringify(await war(EVEN)));
check('the box has the time left', await until(async () => /Ceasefire for another[\s\S]*Neither of you can attack the other[\s\S]*End it early…/.test(await box()), 20000), await box()); await shot('.rel-card', 'cease-on');
await O.setViewportSize({ width: 375, height: 812 }); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(600); wide = await over('.ccf'); check('at phone width nothing of it is wider than the screen', wide.n > 4 && !wide.over.length, JSON.stringify(wide)); await shot('.rel-card', 'cease-on-phone-dark'); await O.setViewportSize({ width: 1280, height: 900 }); await O.emulateMedia({ colorScheme: 'light' });
check('sealed in both armies’ ledgers', await until(async () => /"cease"/.test(JSON.stringify(await frGet(`caLedger/${me}/p/0`))) && /"cease"/.test(JSON.stringify(await frGet(`caLedger/${EVEN}/p/0`))), 10000));
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 10000); await O.evaluate(c => { G.S.mapTarget = c; G.updateMapPanel(); }, goal.cell); check('no attack from the page', !(await O.$('#map-panel [data-act="attack"]:not([disabled])')) && /A ceasefire holds between the two of you/.test(await text(O, '#map-panel')), await text(O, '#map-panel'));
const ref = await O.evaluate(([d, c]) => window.claude.use('referee').then(a => a.battle({ d, c, p: 0.5 })).then(r => r, e => ({ err: e.message })), [EVEN, goal.cell]); check('nor past it, by the referee', ref.ok === false && ref.why === 'cease', JSON.stringify(ref));
await visit(EVEN); await until(async () => !!(await O.$('.rel-card [data-ccf="ask-end"]')), 20000); await O.click('.rel-card [data-ccf="ask-end"]'); check('ended early after a warning', await until(async () => /End the ceasefire early\?[\s\S]*It then holds for another 3 h[\s\S]*You cannot take the notice back/.test(await dlg()), 10000), await dlg()); await shot('#cas-dlg .cas', 'cease-end');
await O.click('#ccf-go'); check('with notice: three hours of the clock, and the box says who', await until(async () => { const f = (await war(EVEN)).cf; return f.nb === me && f.x - f.nt === 12 * h && /You ended it early\. It would have held until/.test(await box()); }, 25000), JSON.stringify((await war(EVEN)).cf) + await box());
const cfd = (await war(EVEN)).cf; await put('caWars/' + pair, { cf: { ...cfd, x: Date.now() - 1000 } }, true); check('over: the war goes on', await until(async () => !/Ceasefire for another/.test(await box()) && /Win a battle within/.test(await box()), 20000), await box());

/* -- 4. won with the game's own attack -- */
await goTo(O, 'map'); await until(async () => (await view(O)) === 'map', 10000); let msg = '', n = 0;
while (n < 10 && !/^Victory/.test(msg)) { n++; await O.evaluate(c => { G.S.mapTarget = c; G.S.warMsg = ''; G.updateMapPanel(); }, goal.cell); if (!(await O.$('#map-panel [data-act="attack"]:not([disabled])'))) { msg = 'no button: ' + await text(O, '#map-panel'); break; }
  await clickPast(O, '#map-panel [data-act="attack"]'); msg = await until(() => O.evaluate(() => /Victory|held the line|not ready|could not be reached|referee/.test(G.S.warMsg || '') ? G.S.warMsg : ''), 20000) || await O.evaluate(() => G.S.warMsg); }
check('the demanded hex is won', /^Victory/.test(msg), n + ': ' + msg);
const won = await war(EVEN);
check('and the server has counted every battle, and the land, as it was fought', won.wa === 1 && won.wd === n - 1 && won.hn === 1 && won.xw === 'held' && won.x - won.hs === 24 * h && won.sc === Math.max(-100, Math.min(100, 60 + 10 - 10 * (n - 1))), JSON.stringify([n, won]));
await visit(EVEN);
check('the box says so, and how long the land must be held', await until(async () => /in your favour[\s\S]*You hold the hex you demand\.[\s\S]*You have won one battle[\s\S]*You hold all the land you demand\. Hold it for another[\s\S]*your demands met/.test(await box()), 20000), await box());
await shot('.rel-card', 'held');
await O.setViewportSize({ width: 375, height: 812 }); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(600);
wide = await over('.cwr'); check('at phone width nothing of it is wider than the screen', wide.n > 8 && !wide.over.length, JSON.stringify(wide)); await shot('.rel-card', 'held-phone-dark');
await O.setViewportSize({ width: 1280, height: 900 }); await O.emulateMedia({ colorScheme: 'light' });

/* -- 5. held for its hours: the peace -- */
const D = 24 * h - (Date.now() - won.hs) + 1000; /* six hours of the Reach are too long for a test: the land was won that much sooner */
const recBack = await O.evaluate(([id, D]) => { const n = G.clone(G.S.nation); n.wars[id] = { ...n.wars[id], t: n.wars[id].t - D }; n.founded -= D; G.commit(n); G.PG.saveSoon(); return n.wars[id].t; }, [EVEN, D]);
check('the war began that much earlier', await until(async () => (((await mineRec()) || {}).wars || {})[EVEN]?.t === recBack, 20000) && await put('caWars/' + pair, { at: won.at - D, lb: won.lb - D, hs: won.hs - D, x: won.x - D, hx: Object.fromEntries(Object.entries(won.hx).map(([k, v]) => [k, { ...v, t: v.t - D }])) }, true) && await put('caDue/' + won.due, { at: won.x - D }, true));
check('the page asks the server, which makes the peace', await until(async () => { const w = await war(EVEN); return w.st === 'peace' && w.pc.w === 'held' && w.pc.t === won.x - D && w.tu === w.pc.t + 30 * 24 * h; }, 45000), JSON.stringify(await war(EVEN)));
check('the card of the sealed peace comes up', await until(async () => /Sealed peace[\s\S]*Your demands are met[\s\S]*Ownerland[\s\S]*Corvin[\s\S]*Demands met[\s\S]*Battles won[\s\S]*1 of 1 hex[\s\S]*A truce holds until/i.test(await dlg()), 25000), await dlg());
await shot('#cas-dlg .cas', 'peace'); await O.setViewportSize({ width: 375, height: 812 }); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(500);
wide = await over('#cas-dlg .cas'); check('nor is any of the card', wide.n > 15 && !wide.over.length, JSON.stringify(wide)); await O.screenshot({ path: `${OUT}/ca-wars-peace-phone-dark.png` });
await O.setViewportSize({ width: 1280, height: 900 }); await O.emulateMedia({ colorScheme: 'light' }); await O.click('#cas-close');
check('the peace is in this nation’s record, saved', await until(async () => (((await mineRec()) || {}).peace || {})[EVEN] === won.x - D, 30000), JSON.stringify(((await mineRec()) || {}).peace));
check('and in its history', await O.evaluate(id => (G.S.nation.log || []).some(l => l.k === 'warend' && l.a === id && l.fx === 'held'), EVEN));
check('the hex stays its own', await O.evaluate(([c, id]) => { const T = G.territory(); return (T.list[T.owner[c]] || {}).id === id; }, [goal.cell, me]));
check('sealed in both armies’ ledgers', /"war"/.test(JSON.stringify(await frGet(`caLedger/${me}/p/0`))) && /"war"/.test(JSON.stringify(await frGet(`caLedger/${EVEN}/p/0`))));
check('its box has the end and the truce', await until(async () => /Demands met[\s\S]*You held all the land you demanded[\s\S]*A truce holds until/i.test(await box()) && !(await O.$('.rel-card [data-act="war-ask"]')) && !(await O.$('.rel-card [data-cas="open"]')), 20000), await box());
await shot('.rel-card', 'truce');
const again = await O.evaluate(id => window.claude.use('civic').then(a => a.request({ op: 'caCasus', id: 'cbE2eWars002', d: id, r: 'border', m: [{ k: 'sorry' }] })).then(r => r, e => ({ code: e.code || (e.details || {}).code, msg: e.message })), EVEN);
check('the server refuses the next casus belli while the truce holds', /ca_cas_truce/.test(JSON.stringify(again)) || /truce/.test(again.msg || ''), JSON.stringify(again));
await O.evaluate(id => { const n = G.clone(G.S.nation); n.wars = { ...(n.wars || {}), [id]: { t: Date.now(), g: 'c' } }; n.motto = 'Kept all the same'; G.commit(n); G.PG.saveSoon(); }, EVEN);
check('and the next war with its save, taken back out of the record', await until(async () => { const r = await mineRec(); return r.motto === 'Kept all the same' && !((r.wars || {})[EVEN]?.t > won.x - D); }, 30000), JSON.stringify([((await mineRec()) || {}).wars, await O.evaluate(() => G.S.nation.wars)]));
await visit(EVEN); check('the truce still shows', await until(async () => /A truce holds until/.test(await box()) && !(await O.$('.rel-card [data-cas="open"]')), 15000), await box());
await O.reload(); await ready(O); await until(() => O.evaluate(() => window.EDICTUM_PROBE.caWars.CWR.a.size === 1), 20000); await sleep(4000);
check('the card does not come back', !(await O.$('#cas-dlg')), await dlg());

/* -- 6. a computer nation's war on this one, its demands accepted -- */
const npcs = await O.evaluate(() => window.EDICTUM_PROBE.frScen().frsNpcs().map(x => x.id)), foe = npcs[4];
const gone = await O.evaluate(id => window.claude.use('civic').then(a => a.request({ op: 'frScenario', s: 'casuswar', npc: id })).then(r => r, e => ({ err: e.message })), foe);
check('a computer nation goes to war with it', gone.ok === true, JSON.stringify(gone));
check('its pop-up has the demands to accept', await until(async () => /is at war with you[\s\S]*What you can do now[\s\S]*Accept the demands[\s\S]*the war is over at once/i.test(await dlg()) && !!(await O.$('#cas-dlg [data-cas="give"]')), 45000), await dlg());
const cz = await until(async () => { const w = await war(foe); return w && w.st === 'war' ? await O.evaluate(d => window.claude.use('civic').then(a => a.request({ op: 'caCease', d, a: 'offer', n: 1 })).then(r => r, e => ({ err: e.message })), foe) : null; }, 30000); check('it takes a ceasefire at once, and its demands can be accepted in it', cz && cz.ok && cz.war.cf.ok === foe && cz.war.cf.by === me, JSON.stringify(cz).slice(0, 600));
await O.click('#cas-dlg [data-cas="give"]');
check('and says first what that means', await until(async () => /Accept the demands of[\s\S]*the war is over at once:[\s\S]*You pay [\s\S]*15% of your spare materials every day, for 14 days[\s\S]*A truce holds between you until/.test(await dlg()), 10000), await dlg());
await shot('#cas-dlg .cas', 'accept'); await O.click('#cas-give');
check('accepted: the war is over', await until(async () => { const w = await war(foe), c = await casus(gone.id); return w.st === 'peace' && w.pc.w === 'give' && c.st === 'gave' && c.g.war === true; }, 30000), JSON.stringify([await war(foe), await casus(gone.id)]) + await dlg());
check('in this nation’s record too', await until(async () => (((await mineRec()) || {}).peace || {})[foe] > 0, 30000), JSON.stringify(((await mineRec()) || {}).peace));
await visit(foe); check('and in its box', await until(async () => /Demands accepted[\s\S]*the war is over/i.test(await box()), 20000), await box()); await shot('.rel-card', 'accepted');

/* -- 7. the bell -- */
check('the bell has it', await until(async () => (await O.evaluate(() => window.EDICTUM_PROBE.caCasus.notes())).some(x => /The war with Corvin is over: your demands are met/.test(x.txt)), 10000));

await finish();
