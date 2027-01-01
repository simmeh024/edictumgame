// Military Power, protection and new nations (#839; docs/ca-power.md), in a real game page on the emulators, in the
// Forbidden Reach at 4×:
//   - an admin sets the numbers of strength in the portal (CI's stand-in set, tools/ca-balance.mjs: they have no defaults);
//   - their own test nation in the Reach, below 10 million people: the Military power card is locked ("Opens at 10M");
//   - past 10 million: its title, and its index, which the public summary does not hold; with an army, the next title,
//     on the card and in the factbook, and in the public summary;
//   - another nation's page shows its title, and nothing of an index; one with a third of its strength is "too small to
//     attack", with no button to declare war, and a war put in the record all the same is refused by the server and
//     taken back out, the rest of the save landing;
//   - a nation of its own size may be declared on, and the server notes that the war started legally;
//   - a nation with three times its people cannot attack it, and its page says so;
//   - the phone's width, with nothing wider than the screen.
// That none of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-power.test.mjs's.
//   npm run test:ca-power
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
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
const card = () => text(O, '.cpw'), shot = async (sel, name) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(500); await l.screenshot({ path: `${OUT}/ca-power-${name}.png` }); };

/* ── 2. below 10 million people: the card is locked ── */
await goTo(O, 'nation');
check('below 10 million people the military card is locked: it opens at 10M', await until(async () => /Military power[\s\S]*Opens at 10M[\s\S]*begin at 10 million people[\s\S]*of 10 million people/i.test(await card()), 25000), await card());
check('with no title and no index on it', !/Militia|Military Power Index/.test(await card()));
await shot('.cpw', 'locked');

/* ── 3. past 10 million: the title, and the index only its player is told ── */
/* the rules let a save grow 1.35 times a day from the last saved figure, so that figure is raised first (as ca-base-e2e does) */
const grow = async pop => { for (let i = 0; i < 5; i++) { await put('nations/' + me, { pop }, true); await O.evaluate(p => { const n = G.clone(G.S.nation); n.pop = p; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop);
  if (await until(async () => ((await mineRec()) || {}).pop >= pop - 0.1, 8000)) return true; } return false; };
check('the test nation grows to 20 million people', await grow(20));
/* the page may ask for the index while the save that grew the nation is still under way, and be refused: it asks again half a
   minute later (CPW_AGAIN), so this waits longer than that (30 s failed at random, 22 Dec 2026) */
check('the card opens: a Militia, with its index, for its own player', await until(async () => /Militia\s*[\d,]+ Military Power Index Only you see this number\.[\s\S]*Standing Army from 100\./.test(await card()), 90000), await card());
const t0 = Date.now(), slot = c => ({ m: 'landship', x: 0, pk: c, u: { 1: c }, wc: 0 });
const army = async (uid, c, hex) => { await put('caLedger/' + uid, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 1, c }], { now: t0, o: 'e2e' }).head, reg: FR });
  await put('caForces/' + uid, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: { b: 'b1', n: 1, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [slot(c)] } } });
  await put(`caForces/${uid}/bas/b1`, { v: 1, t: t0, reg: FR, c: hex, lv: 1, at: t0, k: 'fort', w: 'Secret', nm: 'Fort Secret' }); };
/* the two other nations, each at least six hexes from every other capital; one alike in people, one weak in arms */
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
check('two other nations stand in the Reach', await other(WEAK, 'Brask', place.out[0], 20) && await other(EVEN, 'Corvin', place.out[1], 20));
await army(me, 260, place.cap); await army(EVEN, 260, place.out[1]);
await putSummary(EVEN, { v: 1, t: t0, reg: FR, bases: [], title: 'regional' });
await O.reload(); await ready(O); await goTo(O, 'nation');
check('with 260 landships it is a Regional Power, and its card says how far the next title is', await until(async () => /Regional Power\s*2\d\d Military Power Index[\s\S]*Great Power from 1,000\./.test(await card()), 30000), await card());
const pub = async uid => doc(await frGet('caPublic/' + uid));
check('the public summary has the title, and nothing of the index', (await pub(me)).title === 'regional' && !Object.keys(await pub(me)).some(k => /power|index/i.test(k)), JSON.stringify(await pub(me)));
check('its own factbook says it too', await until(async () => /Military power\s*Regional Power/.test(await text(O, '.factbook')), 15000), (await text(O, '.factbook')).slice(0, 400));
await shot('.cpw', 'title');

/* ── 4. another nation's page: its title, and "too small to attack" ── */
const visit = id => O.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = id; document.querySelector('.layout').appendChild(b); b.click(); b.remove(); }, id);
const box = () => text(O, '.rel-card');
await until(() => O.evaluate(ids => ids.every(id => !!G.S.world[id]), [WEAK, EVEN]), 20000);
await visit(WEAK);
check('another nation’s factbook shows its title: a Militia', await until(async () => (await view(O)) === 'visit' && /Military power\s*Militia/.test(await text(O, '.factbook')), 15000), (await text(O, '.factbook')).slice(0, 400));
check('it is too small to attack, in the server’s words, and there is no button to declare war', await until(async () => /Brask is too small to attack: your armed forces are 3 times as strong as its own, or more\./.test(await box()), 20000) && !(await O.$('.rel-card [data-act="war-ask"]')), await box());
check('nothing on the page tells its index', !/Index/.test(await text(O, 'main')));
await shot('.rel-card', 'too-small');
/* a war put in the record all the same (another tab, an old page): the server refuses the save, the game takes it out */
await O.evaluate(id => { const n = G.clone(G.S.nation); n.wars = { ...(n.wars || {}), [id]: { t: Date.now(), g: 'c' } }; n.motto = 'Kept all the same'; G.commit(n); G.PG.saveSoon(); }, WEAK);
check('a declaration the server refuses is taken back out of the record', await until(() => O.evaluate(id => !(G.S.nation.wars || {})[id], WEAK), 20000));
check('and the rest of that save lands', await until(async () => { const r = await mineRec(); return r.motto === 'Kept all the same' && !(r.wars || {})[WEAK]; }, 25000), JSON.stringify(((await mineRec()) || {}).wars));
check('nothing was noted of it', (await frGet(`caForces/${me}/dec/${WEAK}`)) === null);

/* ── 5. a nation of its own size may be declared on ── */
await visit(EVEN);
check('a nation as strong shows its title too', await until(async () => /Military power\s*Regional Power/.test(await text(O, '.factbook')), 15000));
check('war with it begins with a casus belli (#840)', await until(async () => !!(await O.$('.rel-card [data-cas="open"]')), 15000) && !(await O.$('.rel-card [data-act="war-ask"]')) && await until(() => O.evaluate(id => { const v = window.EDICTUM_PROBE.caPower.CPW.vs.get(id); return !!(v && v.vs && v.vs.out.why === ''); }, EVEN), 20000), await box());
{ const t = Date.now(); await put('caCasus/cbE2ePower01', { v: 1, t, reg: FR, p: [me, EVEN].sort().join('~'), u: me, un: 'Ownerland', d: EVEN, dn: 'Corvin', r: 'border', m: [{ k: 'sorry' }], at: t - 3600000, w: t - 1000, x: t + 86400000, a: t + 2 * 86400000, st: 'on', live: true, open: true, cv: 1, due: '' }); }
check('one whose time to answer has passed: war can be declared on it', await until(async () => !!(await O.$('.rel-card [data-act="war-ask"]')), 20000), await box());
await O.click('.rel-card [data-act="war-ask"]');
await O.waitForSelector('.rel-card [data-act="war-declare"]', { timeout: 10000 });
await O.click('.rel-card [data-act="war-declare"]');
check('and is', await until(() => O.evaluate(id => !!(G.S.nation.wars || {})[id], EVEN), 15000), await box());
check('saved, and noted by the server as a war that started legally', await until(async () => { const r = await mineRec(), n = doc(await frGet(`caForces/${me}/dec/${EVEN}`)); return !!(r.wars || {})[EVEN] && !!n && n.w === r.wars[EVEN].t; }, 25000), JSON.stringify([((await mineRec()) || {}).wars, doc(await frGet(`caForces/${me}/dec/${EVEN}`))]));

/* ── 6. a nation three times its size cannot attack it ── */
check('the weak one now has 90 million people', await other(WEAK, 'Brask', place.out[0], 90));
await O.reload(); await ready(O);
await until(() => O.evaluate(id => (G.S.world[id] || {}).pop > 80, WEAK), 20000);
await visit(WEAK);
check('its page says it cannot attack', await until(async () => /Brask cannot attack you: it has 3 times your people, or more\./.test(await box()), 20000), await box());

/* ── 7. a phone's width ── */
await goTo(O, 'nation');
await O.setViewportSize({ width: 375, height: 812 }); await sleep(600);
await until(async () => /Regional Power/.test(await card()), 15000);
await O.locator('.cpw').scrollIntoViewIfNeeded(); await sleep(500);
const wide = await O.evaluate(() => { const W = document.documentElement.clientWidth, seen = [...document.querySelectorAll('.cpw, .cpw *')].filter(e => e.getBoundingClientRect().width > 0); return { n: seen.length, over: seen.filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName).slice(0, 5) }; });
check('at phone width nothing of the card is wider than the screen', wide.n > 15 && wide.over.length === 0, JSON.stringify(wide));
await shot('.cpw', 'phone');

await finish();
