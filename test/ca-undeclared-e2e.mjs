// A war begun without a casus belli (#843; docs/ca-undeclared.md), in a real game page on the emulators, in the Forbidden
// Reach at 4x:
//   - the war box of a player's nation has a second button. It warns first: this declares war without a cause, and what that
//     costs. Cancelled, nothing is declared; the casus belli is one press away;
//   - going on declares the war by itself: saved with its mark, as a public document, sealed, and noted for its marches; the
//     box, the War Room and the map count down to the first attack, and the weariness card and the reputation say so;
//   - today's attacks wait: said in words before they are tried, and held by the referee. Its time passed, they do not;
//   - the server refuses one on a protected nation, and the page takes that war back out of its record;
//   - the scenario "Declare war on me without a cause": the pop-up of the nation attacked, once, with what it can do now;
//   - in a real region while ca1 is off: no button, no warning;
//   - the warning in the dark, and at a phone's width, with nothing wider than the screen.
// Every rule and limit is test/ca-undeclared.test.mjs's; on the emulators alone, test/ca-undeclared-store.test.mjs.
//   npm run test:ca-undeclared
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { STAND_IN } from '../tools/ca-balance.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden', WEAK = 'e2e-weak', EVEN = 'e2e-even';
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
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN, 'undecl.blame': 20 }, note: 'Strength and the reputation for the e2e suite' });
check('the portal takes the numbers of strength, and what such a war costs in reputation', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 400));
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

/* -- 2. the test nation, big enough for war, and two others -- */
check('the test nation grows to 40 million people', await grow(40));
const t0 = Date.now(), slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 });
const army = async (uid, c, hex) => { await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c }], { now: t0, o: 'e2e' }).head, reg: FR });
  await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(c)] } } });
  await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: hex, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Secret' }); };
/* the two other nations, each at least six hexes from every other capital; one alike in people, one too small to be attacked */
const place = await O.evaluate(() => { const { MAP, territory } = G, l = G.S.nation.loc, cap = l.r * MAP.COLS + l.c, T = territory(), out = [];
  let ring = new Set([cap]); const seen = new Set(ring);
  for (let k = 0; k < 14 && out.length < 2; k++) { const next = new Set(); for (const c of ring) for (let d = 0; d < 6; d++) { const x = MAP.nbr[c * 6 + d]; if (x >= 0 && !seen.has(x)) { seen.add(x); next.add(x); } } ring = next;
    if (k >= 5 && (out.length === 0 || k >= 12)) for (const c of ring) if (MAP.T[c] >= 2 && T.owner[c] < 0 && [0, 1, 2, 3, 4, 5].every(d => MAP.T[MAP.nbr[c * 6 + d]] >= 2)) { out.push(c); break; } }
  return { cap, out, cols: MAP.COLS }; });
check('there is room for two other nations', place.out.length === 2, JSON.stringify(place));
const src = await frGet('nations/' + me), rec = JSON.parse(fieldsText(src.fields)), at = c => ({ ...rec.loc, r: Math.floor(c / place.cols), c: c % place.cols });
const other = async (uid, name, c, pop) => { const n = { ...rec, name, capital: name + 'holm', founded: t0 - 5 * 86400000, loc: at(c), claims: [], conq: [], log: [], wars: {}, pop, pk: pop, popAt: Date.now(), cities: (rec.cities || []).slice(0, 1).map(x => ({ ...x, c, nm: name + 'holm' })) };
  for (const k of ['grc', 'shd', 'capAt', 'bx', 'frgd', 'frrs']) delete n[k];
  const { z: _z, ...fields } = src.fields;
  return (await fetch(root + 'nations/' + uid, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { ...fields, name: { stringValue: name }, pop: { doubleValue: pop }, j: { stringValue: JSON.stringify(n) }, army: { doubleValue: 0.1 } } }) })).status === 200; };
check('two other nations stand in the Reach', await other(WEAK, 'Brask', place.out[0], 13) && await other(EVEN, 'Corvin', place.out[1], 41));
/* as strong as the test nation's Home Guard, or it would be too weak to attack */
await army(EVEN, 20, place.out[1]);
await O.reload(); await ready(O);
await until(() => O.evaluate(ids => ids.every(id => !!G.S.world[id]), [WEAK, EVEN]), 20000);
const visit = id => O.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = id; document.querySelector('.layout').appendChild(b); b.click(); b.remove(); }, id);
const box = () => text(O, '.rel-card'), dlg = () => text(O, '#cas-dlg'), shot = async (sel, name) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-undeclared-${name}.png` }); };
const casus = async id => doc(await frGet('caCasus/' + id)), mine = () => O.evaluate(() => { const C = window.EDICTUM_PROBE.caCasus.CCB; return { out: [...C.out.values()], in: [...C.in.values()], live: C.live.size }; });

const npcs = await O.evaluate(() => window.EDICTUM_PROBE.frScen().frsNpcs().map(x => x.id));
const U = (f, x) => O.evaluate(f, x), undecl = () => O.evaluate(() => { const C = window.EDICTUM_PROBE.caCasus.CCB; return [...C.out.values()].filter(c => c.nd); });

/* -- 3. the button, and the warning -- */
await visit(EVEN);
check('a player’s nation: a casus belli, or an attack without one', await until(async () => !!(await O.$('.rel-card [data-cas="open"]')) && /Attack without one/.test(await text(O, '.rel-card [data-cund="ask"]')), 25000), await box());
await shot('.rel-card', 'choice');
await O.click('.rel-card [data-cund="ask"]');
check('it warns first: this declares war without a cause', await until(async () => /This declares war without a cause/.test(await dlg()) && !!(await O.$('#cund-go')), 20000), await dlg());
check('and says what that costs, line by line', /The war begins at once, and Corvin is told\. Your first attack can set out only in 3 h/.test(await dlg()) && /Corvin may attack you before then/.test(await dlg()) && /wears your people down 1\.5 times as fast/.test(await dlg()) && /an Aggressor until/.test(await dlg()) && /You can send Corvin no casus belli before/.test(await dlg()), await dlg());
check('it asks what the war is for, as any declaration does', (await O.$$('#cas-dlg [name="wr-goal"]')).length > 1);
await shot('#cas-dlg .cas', 'warning');
await U(() => document.documentElement.setAttribute('data-theme', 'dark')); await sleep(300); await shot('#cas-dlg .cas', 'warning-dark'); await U(() => document.documentElement.removeAttribute('data-theme'));
await O.setViewportSize({ width: 375, height: 812 }); await sleep(400);
const wide = await U(() => { const W = document.documentElement.clientWidth, seen = [...document.querySelectorAll('#cas-dlg .cas, #cas-dlg .cas *')].filter(e => e.getBoundingClientRect().width > 0); return { n: seen.length, over: seen.filter(e => e.getBoundingClientRect().right > W + 1).map(e => String(e.className || e.tagName)).slice(0, 5) }; });
check('at phone width nothing of it is wider than the screen', wide.n > 15 && wide.over.length === 0, JSON.stringify(wide));
await O.screenshot({ path: `${OUT}/ca-undeclared-phone.png` }); await O.setViewportSize({ width: 1280, height: 900 });
await O.click('#cas-close'); await sleep(500);
check('cancelled: nothing is declared', !(await O.$('#cas-dlg')) && !(await U(id => (G.S.nation.wars || {})[id], EVEN)) && (await undecl()).length === 0);
await O.click('.rel-card [data-cund="ask"]'); await until(async () => !!(await O.$('#cund-cas')), 15000); await O.click('#cund-cas');
check('the casus belli is one press away', await until(async () => /A casus belli for Corvin/.test(await dlg()), 15000), await dlg());
await O.keyboard.press('Escape'); await until(async () => !(await O.$('#cas-dlg')), 5000);

/* -- 4. going on: the automatic declaration -- */
await O.click('.rel-card [data-cund="ask"]'); await until(async () => !!(await O.$('#cund-go')), 15000);
const before = Date.now(); await O.click('#cund-go');
check('going on declares the war by itself', await until(async () => { const w = ((await mineRec()).wars || {})[EVEN]; return !!w && w.nd === 1 && !(await O.$('#cas-dlg')); }, 30000), JSON.stringify((await mineRec()).wars) + await dlg());
await until(async () => (await undecl()).length === 1, 20000);
const [seen] = await undecl(), C = seen && await casus(seen.id), T0 = C && C.at;
check('a public document, for everyone in the region: who, on whom, and when the first attack may set out', !!C && C.nd === true && C.u === me && C.d === EVEN && C.st === 'war' && C.wb === me && C.live === true && C.w - T0 === 3 * 3600000 && Math.abs(T0 - before) < 60000, JSON.stringify(C));
check('sealed in its ledger, noted for its marches, and against its reputation', /casus/.test(JSON.stringify(await frGet(`caLedger/${me}/p/0`))) && doc(await frGet(`caForces/${me}/dec/${EVEN}`)).ho === C.w && (doc(await frGet('caPublic/' + me)) || {}).ag > Date.now(), JSON.stringify([doc(await frGet(`caForces/${me}/dec/${EVEN}`)), doc(await frGet('caPublic/' + me))]));
check('its box counts down to the first attack', await until(async () => /Your first attack in (2 h|3 h)/i.test(await box()) && /Corvin may attack you before then/.test(await box()), 20000), await box());
check('and has the score of a war with nothing demanded, and when it ends (#844)', await until(async () => /Even[\s\S]*You began this war without a casus belli, so you demand nothing\.[\s\S]*No battle has been decided yet\.[\s\S]*or the war ends with nothing gained\./.test(await box()), 15000), await box());
await shot('.rel-card', 'box');
const why = await U(id => window.EDICTUM_PROBE.caUndecl.wrAttackWhy({ id }), EVEN);
check('no attack may be tried until then, and it says why', /You began this war without a casus belli, so your first attack has to wait\. It can set out /.test(why), why);
const strike = () => O.evaluate(id => window.claude.use('referee').then(a => a.battle({ c: 5, d: id, p: 0.5, h: [] })).then(r => r, e => ({ err: String((e && e.message) || e) })), EVEN), held = await strike();
check('and the referee holds one all the same', held && held.ok === false && held.why === 'wait' && held.next > 2.9 * 3600000, JSON.stringify(held));
const ww = await U(id => { const P = window.EDICTUM_PROBE.caUndecl; return { t: P.cundTimes(id), w: P.weary && P.weary() }; }, EVEN); check('it wears its people down 1.5 times as fast', ww.t === 1.5, JSON.stringify(ww));
await goTo(O, 'war');
check('the War Room has it, with the weariness it brings', await until(async () => (await view(O)) === 'war' && /Wars and demands[\s\S]*Your first attack in 3 h/.test(await text(O, 'main')) && /Begun without a casus belli/.test(await text(O, 'main')), 20000), await text(O, 'main'));
await sleep(600); await O.screenshot({ path: `${OUT}/ca-undeclared-office.png`, fullPage: true });
await goTo(O, 'map');
check('both capitals carry the countdown on the map', await until(() => U(() => window.EDICTUM_PROBE.caCasus.drawn() > 0), 20000));
await sleep(800); await O.screenshot({ path: `${OUT}/ca-undeclared-map.png` });
check('the region’s news and the bell have it', (await U(() => window.EDICTUM_PROBE.caCasus.notes())).some(x => /You have declared war on Corvin without a casus belli/.test(x.txt)));
/* its time passes at once: three hours in the Reach are too long for a test */
await put(`caForces/${me}/dec/${EVEN}`, { ho: Date.now() - 1000 }, true); await put('caCasus/' + seen.id, { w: Date.now() - 1000 }, true); await visit(EVEN);
check('its time passed: the countdown is gone, and it may attack', await until(async () => !/first attack in/i.test(await box()) && !(await U(id => window.EDICTUM_PROBE.caUndecl.wrAttackWhy({ id }), EVEN)), 25000), await box());
const free = await strike(); check('nor does the referee hold it', !!free && free.why !== 'wait', JSON.stringify(free));
/* and a week without a victory passes at once: the server ends it as any war (#844), and a truce holds */
const pair = 'caWars/' + [me, EVEN].sort().join('~'), w0 = doc(await frGet(pair)), over = Date.now() - 1000;
await put(pair, { lb: over - w0.T.i, x: over, xw: 'idle' }, true); await put('caDue/' + w0.due, { at: over }, true);
check('a week without a victory: the server makes the peace', w0.nd === true && w0.c === seen.id && await until(async () => { const w = doc(await frGet(pair)); return w.st === 'peace' && w.pc.w === 'idle' && w.pc.t === over; }, 60000), JSON.stringify(doc(await frGet(pair))));
check('its card says so, with no word of demands', await until(async () => /Sealed peace[\s\S]*The war with Corvin is over[\s\S]*Peace with no gains[\s\S]*Each side keeps the land it holds\.[\s\S]*A truce holds until/i.test(await dlg()), 25000) && !/demand/i.test(await dlg()), await dlg());
await shot('#cas-dlg .cas', 'peace'); await O.click('#cas-close'); await visit(EVEN);
check('and under the truce there is no attack without one either', await until(async () => /A truce holds until/.test(await box()), 20000) && !(await O.$('.rel-card [data-cund="ask"]')), await box());

/* -- 5. a protected nation -- */
await visit(WEAK);
check('a nation too small to attack has no such button', await until(async () => /Brask is too small to attack/.test(await box()), 25000) && !(await O.$('.rel-card [data-cund]')), await box());
await U(id => { const n = G.clone(G.S.nation); n.wars = { ...(n.wars || {}), [id]: { t: Date.now(), g: 'c', nd: 1 } }; n.motto = 'Kept all the same'; G.commit(n); G.PG.saveSoon(); }, WEAK);
check('one put in the record all the same is refused, and taken back out; the rest is saved', await until(() => U(id => !(G.S.nation.wars || {})[id], WEAK), 20000) && await until(async () => { const r = await mineRec(); return r.motto === 'Kept all the same' && !(r.wars || {})[WEAK] && !!(r.wars || {})[EVEN]; }, 25000), JSON.stringify((await mineRec()).wars));

/* -- 6. the nation attacked: the scenario -- */
const from = npcs[npcs.length - 1], scen = await U(id => window.claude.use('civic').then(a => a.request({ op: 'frScenario', s: 'undecl', npc: id })).then(r => r, e => ({ err: e.message })), from);
check('the scenario declares war without a cause', scen.ok === true, JSON.stringify(scen));
check('the pop-up says who, that it gave no reason, and when its first attack can come', await until(async () => /is at war with you[\s\S]*without a casus belli: it gave no reason, and no time to answer[\s\S]*Its first attack can set out in (2 h|3 h)[\s\S]*You can attack it now/.test(await dlg()), 45000), await dlg());
check('and what can be done at once', await until(async () => /What you can do now[\s\S]*Offer peace/i.test(await dlg()), 15000) && !/demanded/.test(await dlg()), await dlg());
await shot('#cas-dlg .cas', 'popup');
await U(() => document.documentElement.setAttribute('data-theme', 'dark')); await sleep(300); await shot('#cas-dlg .cas', 'popup-dark'); await U(() => document.documentElement.removeAttribute('data-theme'));
await O.setViewportSize({ width: 375, height: 812 }); await sleep(400); await O.screenshot({ path: `${OUT}/ca-undeclared-phone-popup.png` });
const wide2 = await U(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cas-dlg .cas, #cas-dlg .cas *')].filter(e => e.getBoundingClientRect().right > W + 1).map(e => String(e.className || e.tagName)).slice(0, 5); });
check('it fits a phone too', wide2.length === 0, JSON.stringify(wide2)); await O.setViewportSize({ width: 1280, height: 900 });
await O.click('#cas-close'); await O.reload(); await ready(O); await until(() => U(() => window.EDICTUM_PROBE.caCasus.CCB.in.size > 0), 20000); await sleep(4000);
check('it comes once', !(await O.$('#cas-dlg')), await dlg());
await visit(from);
check('its page counts down to its first attack', await until(async () => /Their first attack in/i.test(await box()), 20000), await box());

/* -- 7. a real region while ca1 is off -- */
const dark = await A.evaluate(() => { const P = window.EDICTUM_PROBE.caUndecl; P.cundAsk('someone'); return { dlg: !!document.querySelector('#cas-dlg'), hold: P.cundHold('someone', Date.now()), map: P.cundMap(Date.now()).length, btn: document.querySelectorAll('[data-cund]').length }; });
check('in a real region there is no warning, no wait and no button', dark.dlg === false && dark.hold === 0 && dark.map === 0 && dark.btn === 0, JSON.stringify(dark));

await finish();
