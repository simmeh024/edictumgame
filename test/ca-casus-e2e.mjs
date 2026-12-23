// A casus belli with demands (#840; docs/ca-casus.md), in a real game page on the emulators, in the Forbidden Reach at 4x:
//   - a computer nation is sent one from its page: the form asks for a reason and demands, its hexes picked on the map of
//     the border; the server keeps it, the box counts down, both capitals carry the countdown on the map, the region's
//     newspaper has the headline;
//   - the scenario "Send me a casus belli": the pop-up with the demands, once, the notice and the war office;
//   - a player's nation: no war without one. The declaration opens the form, and a war put in the record all the same is
//     refused by the server and taken back out; once the time to answer has passed the war begins from its box, is saved,
//     and the casus belli is spent; a nation too small to attack is sent none;
//   - in a real region while ca1 is off: refused;
//   - the form at a phone's width, with nothing wider than the screen.
// Every rule and limit is test/ca-casus.test.mjs's; on the emulators alone, test/ca-casus-store.test.mjs.
//   npm run test:ca-casus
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
const page0 = await admin({ op: 'caCfg' }), set = await admin({ op: 'caCfgSet', base: page0.v, set: { ...STAND_IN }, note: 'Strength for the e2e suite' });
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
const box = () => text(O, '.rel-card'), dlg = () => text(O, '#cas-dlg'), shot = async (sel, name) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-casus-${name}.png` }); };
const casus = async id => doc(await frGet('caCasus/' + id)), mine = () => O.evaluate(() => { const C = window.EDICTUM_PROBE.caCasus.CCB; return { out: [...C.out.values()], in: [...C.in.values()], live: C.live.size }; });

/* -- 3. a computer nation is sent one -- */
const npcs = await O.evaluate(() => window.EDICTUM_PROBE.frScen().frsNpcs().map(x => x.id));
await visit(npcs[0]);
check('a computer nation may be declared on as before, or sent a casus belli', await until(async () => !!(await O.$('.rel-card [data-act="war-ask"]')) && !!(await O.$('.rel-card [data-cas="open"]')), 25000), await box());
await O.click('.rel-card [data-cas="open"]');
check('the form asks for a reason and demands', await until(async () => /A casus belli for/.test(await dlg()) && /Choose your reason\./.test(await dlg()), 15000), await dlg());
check('and it cannot be sent yet', await O.$eval('#cas-send', b => b.disabled));
await O.check('#cas-r-insult'); await O.check('#cas-d-tribute'); await O.selectOption('#cas-tribute', '30');
const canHex = await O.$eval('#cas-d-hex', b => !b.disabled);
if (canHex) { await O.check('#cas-d-hex'); const L = O.locator('#cas-dlg [data-cas="hex"]'); await L.nth(0).click(); await L.nth(1).click(); }
check('hexes are picked on the map of the border', canHex && /2 of 10 chosen\./.test(await dlg()) && /hand over 2 hexes and pay tribute for 30 days\./.test(await dlg()), await dlg());
await shot('#cas-dlg .cas', 'form');
await O.click('#cas-send');
check('it is sent, and its box counts down', await until(async () => /Casus belli: 3\d min to answer/i.test(await box()) && !(await O.$('#cas-dlg')), 20000), await box() + await dlg());
const sent = (await mine()).out[0], kept = sent && await casus(sent.id);
check('the server keeps it, public, with the event that ends it', !!kept && kept.u === me && kept.d === npcs[0] && kept.st === 'on' && kept.r === 'insult' && kept.m.length === 2 && kept.npc === true && !!(await frGet('caDue/' + kept.due)), JSON.stringify(kept));
check('sealed in the sender’s ledger', /casus/.test(JSON.stringify(await frGet(`caLedger/${me}/p/0`))));
await shot('.rel-card', 'box');
await goTo(O, 'map');
check('a countdown stands at a capital on the map', await until(() => O.evaluate(() => window.EDICTUM_PROBE.caCasus.drawn() > 0), 20000));
await sleep(800); await O.screenshot({ path: `${OUT}/ca-casus-map.png` });

/* -- 4. one from a computer nation: the scenario, the pop-up, once -- */
const from = npcs[npcs.length - 1], scen = await O.evaluate(id => window.claude.use('civic').then(a => a.request({ op: 'frScenario', s: 'casus', npc: id })).then(r => r, e => ({ err: e.message })), from);
check('the scenario sends one', scen.ok === true, JSON.stringify(scen));
check('the pop-up shows who, why and what, and until when', await until(async () => /has sent you a casus belli[\s\S]*Pay tribute for 14 days[\s\S]*Pay 10% of your stockpile in reparations[\s\S]*Apologise in public[\s\S]*You have 3\d min/.test(await dlg()), 20000), await dlg());
await shot('#cas-dlg .cas', 'popup');
await O.click('#cas-dlg [data-cas="war"]');
check('it leads to the war office, which has both', await until(async () => (await view(O)) === 'war' && (await O.$$('.cas-office .cas-box')).length === 2, 15000), await text(O, 'main'));
await O.reload(); await ready(O); await until(async () => (await mine()).in.length === 1, 20000); await sleep(4000);
check('and it does not come back', !(await O.$('#cas-dlg')));
check('the bell has it', (await O.evaluate(() => window.EDICTUM_PROBE.caCasus.notes())).some(x => /has sent you a casus belli/.test(x.txt)));

/* -- 5. a player's nation -- */
await visit(WEAK);
check('a nation too small to attack is sent none, in the server’s words', await until(async () => /Brask is too small to attack/.test(await box()), 25000) && !(await O.$('.rel-card [data-cas="open"]')), await box());
const refusedSend = await O.evaluate(id => window.claude.use('civic').then(a => a.request({ op: 'caCasus', id: 'cbE2eWeak001', d: id, r: 'border', m: [{ k: 'sorry' }] })).then(r => r, e => ({ code: e.code || (e.details || {}).code, msg: e.message })), WEAK);
check('and the server refuses one all the same', /ca_war_small/.test(JSON.stringify(refusedSend)) || /too small to attack/.test(refusedSend.msg || ''), JSON.stringify(refusedSend));
await visit(EVEN);
check('a war with a nation of its own size begins with a casus belli', await until(async () => /A war with Corvin begins with a casus belli/.test(await box()) && !(await O.$('.rel-card [data-act="war-ask"]')), 25000), await box());
await O.evaluate(id => { const n = G.clone(G.S.nation); n.wars = { ...(n.wars || {}), [id]: { t: Date.now(), g: 'c' } }; n.motto = 'Kept all the same'; G.commit(n); G.PG.saveSoon(); }, EVEN);
check('a war without one is refused with its save, and taken back out of the record', await until(() => O.evaluate(id => !(G.S.nation.wars || {})[id], EVEN), 20000) && await until(async () => { const r = await mineRec(); return r.motto === 'Kept all the same' && !(r.wars || {})[EVEN]; }, 25000), JSON.stringify(((await mineRec()) || {}).wars));
await O.evaluate(id => window.EDICTUM_PROBE.caCasus.declareWar(id), EVEN);
check('declaring opens the form', await until(async () => /A casus belli for Corvin/.test(await dlg()), 15000), await dlg());
await O.check('#cas-r-land'); await O.check('#cas-d-sorry'); await O.click('#cas-send');
check('sent: Corvin has its time to answer', await until(async () => /You gave Corvin until/.test(await box()), 20000), await box() + await dlg());
const c2 = (await mine()).out.find(c => c.d === EVEN);
/* its time to answer passes at once: 38 minutes in the Reach are too long for a test */
check('its time passes', await put('caCasus/' + c2.id, { w: Date.now() - 1000 }, true));
check('then the war may begin, from the same box', await until(async () => /the war may begin/i.test(await box()) && /Begin the war/.test(await text(O, '.rel-card [data-act="war-ask"]')), 20000), await box());
await shot('.rel-card', 'ready');
await O.click('.rel-card [data-act="war-ask"]'); await O.waitForSelector('.rel-card [data-act="war-declare"]', { timeout: 10000 }); await O.click('.rel-card [data-act="war-declare"]');
check('and does: saved, noted, and the casus belli spent', await until(async () => { const r = await mineRec(), c = await casus(c2.id), d = doc(await frGet(`caForces/${me}/dec/${EVEN}`)); return !!(r.wars || {})[EVEN] && c.st === 'war' && c.live === false && c.wb === me && !!d; }, 30000), JSON.stringify([((await mineRec()) || {}).wars, await casus(c2.id)]));

/* -- 6. a real region while ca1 is off -- */
const real = await A.evaluate(() => window.claude.use('civic').then(a => a.request({ op: 'caCasus', id: 'cbRealRegio1', d: 'someone', r: 'border', m: [{ k: 'sorry' }] })).then(r => r, e => ({ msg: e.message })));
check('in a real region it is refused', /not open yet|not available|Found your nation/i.test(real.msg || ''), JSON.stringify(real));

/* -- 7. a phone's width -- */
await O.setViewportSize({ width: 375, height: 812 }); await visit(npcs[1]);
await until(async () => !!(await O.$('.rel-card [data-cas="open"]')), 20000); await O.click('.rel-card [data-cas="open"]'); await until(async () => /A casus belli for/.test(await dlg()), 10000);
if (await O.$eval('#cas-d-hex', b => !b.disabled)) await O.check('#cas-d-hex'); await O.check('#cas-r-border'); await O.check('#cas-d-pay'); await sleep(400);
const wide = await O.evaluate(() => { const W = document.documentElement.clientWidth, seen = [...document.querySelectorAll('#cas-dlg .cas, #cas-dlg .cas *:not(polygon)')].filter(e => e.getBoundingClientRect().width > 0); return { n: seen.length, over: seen.filter(e => e.getBoundingClientRect().right > W + 1).map(e => String(e.className || e.tagName)).slice(0, 5) }; });
check('at phone width nothing of the form is wider than the screen', wide.n > 30 && wide.over.length === 0, JSON.stringify(wide));
await O.screenshot({ path: `${OUT}/ca-casus-phone.png` });
await O.keyboard.press('Escape');
check('Escape closes it', await until(async () => !(await O.$('#cas-dlg')), 5000));

await finish();
