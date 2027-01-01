// The military buildings move to the first base (#808; docs/ca-bld-move.md), in a real game page on the emulators:
//   - a real region: while Citadel Ares 1 is off nothing changes, even with the mark there; turned on, the capital's Barracks,
//     Arsenal, General Staff and Military Hospital leave its blocks, which are kept free for 48 hours, and its upkeep, and the
//     army keeps their strength; turned back, the city is exactly as it was, upgrades and all (#778);
//   - the Forbidden Reach: a full capital, where nothing more can be built; the admin portal's dry run says what would move, and
//     its muster moves it: the base's card shows each building at its level, taking no slot, the base raised to what they
//     need; the city says where they went, and another building goes up on a block they left; the five cannot be built in a
//     city any more; the nation in the saved record is as it was;
//   - at the phone's width, with nothing wider than the screen; in the dark;
//   - the army stood down after it (#809): the base keeps the buildings, and the mark stays.
// Every rule is test/ca-bld-move.test.mjs's, the server's transaction test/ca-bld-move-store.test.mjs's.
//   npm run test:ca-bld-move
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, fieldsText, putSummary, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, FR = 'forbidden';
await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));
const at = (db, path) => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`;
const getDoc = (path, db = FR) => fetch(at(db, path), { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const enc = v => typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'string' ? { stringValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encAll(v) } };
const encAll = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const put = (path, o, db = '(default)') => fetch(at(db, path), { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
const drop = (path, db = '(default)') => fetch(at(db, path), { method: 'DELETE', headers: OWNER });
const view = p => p.evaluate(() => G.S.view), reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, owner: G.S.isOwner === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
async function press(p, sel) {
  for (let i = 0; i < 2; i++) { const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false); await p.click(sel); if (await load) return true; }
  return false;
}
const said = sel => text(O, sel).then(t => t.replace(/\s+/g, ' '));
/* the capital and its nation as the page reckons them */
const city = () => O.evaluate(() => {
  const P = window.EDICTUM_PROBE.caMove, CS = P.state(), ct = CS.all.find(c => c.cap && c.fid === G.S.uid), a = CS.agg[ct.fi], b = P.blkOf(ct);
  return { done: ct.done, moved: (ct.mv || []).map(x => x.k), ug: ct.ug, n: b.n, held: b.held || 0, mood: ct.mood, army: +a.army.toFixed(6), dev: a.dev, up: Object.fromEntries(Object.entries(a.up).map(([k, v]) => [k, +v.toFixed(4)])) };
});
/* the four military buildings, two with upgrades, and others until every block is in use (a title comes with a full city, and
   brings a block of its own). The Market Hall and the Housing Estates come last: a nation this young may build them itself */
const MIL = { barracks: 3, armoury: 1, staffhq: 0, milhosp: 0 }, MORE = ['farm', 'sawmill', 'mine', 'factory', 'hospital', 'theatre', 'university', 'market', 'housing'];
/* the page's nation is saved and nothing of it is on its way: a change made before that would be measured against an older save */
const blds = l => JSON.stringify((l || []).map(c => [c.id, (c.b || []).map(b => [b.k, b.d, b.ug || 0])]));
const settled = async (uid, db) => until(async () => { const a = await O.evaluate(() => ({ r: G.S.nation._rev, d: G.S.nation._dirty, c: JSON.stringify(G.S.nation.cities) })), d = await getDoc('nations/' + uid, db), r = d && JSON.parse(fieldsText(d.fields) || '{}'); return a.r > 0 && !a.d && !!r && blds(r.cities) === blds(JSON.parse(a.c)); }, 45000, 400);
async function fill() {
  await O.evaluate(({ MIL, t }) => { const n = G.clone(G.S.nation); n.cities[0].b = Object.entries(MIL).map(([k, ug]) => ({ k, s: t - 3 * 864e5, d: t - 2 * 864e5, a: 1, ...(ug ? { ug } : {}) })); n.stock = { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 }; n.stockAt = t; n._stockSet = true; G.commit(n); G.render(); }, { MIL, t: Date.now() });
  for (const k of MORE) {
    await sleep(400); const c = await city(); if (c.done.length >= c.n) { await sleep(900); const d = await city(); if (d.done.length >= d.n) return d; }
    await O.evaluate(({ k, t }) => { const n = G.clone(G.S.nation); n.cities[0].b.push({ k, s: t - 3 * 864e5, d: t - 2 * 864e5, a: 1 }); G.commit(n); G.render(); }, { k, t: Date.now() });
  }
  return city();
}
/* the buildings of the nation's capital as the server has them saved */
const savedB = async (uid, db) => { const d = await getDoc('nations/' + uid, db), r = d && JSON.parse(fieldsText(d.fields) || '{}'); return r && r.cities && r.cities[0] ? r.cities[0].b : null; };
const why = k => O.evaluate(k => window.EDICTUM_PROBE.caMove.mvWhy(G.S.nation, k), k);
const capId = () => O.evaluate(() => G.S.nation.cities[0].id);
async function cities() { await goTo(O, 'cities'); await until(async () => (await view(O)) === 'cities' && !!(await O.$('.cx-detail')), 15000); const id = await capId(); if (!(await O.$('#city-' + id))) await O.click(`[data-act="cx-sel"][data-id="${id}"]`).catch(() => {}); await until(() => O.$('#city-' + id), 8000); return '#city-' + id; }
const wide = sel => O.evaluate(sel => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className || e.tagName).slice(0, 5); }, sel);
const shot = async (name, sel) => { const l = O.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await sleep(400); await l.screenshot({ path: `${OUT}/ca-bld-move-${name}.png` }); };

/* ── 1. a real region: off, on and turned back ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(async () => (await who(O)).owner, 15000);
check('the new nation is saved', await settled(uidO, '(default)'));
const c0 = await fill(), here = await reg(O);
check('the capital is full: four military buildings among the others', c0.done.length === c0.n && Object.keys(MIL).every(k => c0.done.includes(k)) && !c0.moved.length, JSON.stringify(c0));
check('and saved so', await settled(uidO, '(default)') && ((await savedB(uidO, '(default)')) || []).length === c0.done.length, JSON.stringify(await savedB(uidO, '(default)')));
const t0 = Date.now() - 36e5, bb = { barracks: { lv: 4, mu: true, done: t0 }, depot: { lv: 2, mu: true, done: t0 }, staff: { lv: 1, mu: true, done: t0 }, hospital: { lv: 1, mu: true, done: t0 } };
await putSummary(uidO, { v: 1, t: t0, reg: here, mb: t0, bases: [{ id: 'b1', hex: 5, lv: 4, nm: 'Fort Ardent' }] }, '(default)');
await put(`caForces/${uidO}/bas/b1`, { v: 1, t: t0, reg: here, c: 5, lv: 4, at: t0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', bb });
await sleep(1500); const c1 = await city();
check('while the update is off nothing has moved, mark or no mark', JSON.stringify(c1) === JSON.stringify(c0) && (await why('barracks')) === '', JSON.stringify(c1));
const rec0 = await O.evaluate(() => JSON.stringify(G.S.nation.cities));
await put('regionStatus/_ca', { parts: { ca1: true }, since: { ca1: t0 }, t: Date.now() });
check('Citadel Ares 1 is turned on, and the open page hears it', await until(async () => (await city()).moved.length === 4, 25000), JSON.stringify(await city()));
const c2 = await city();
check('the four have left the capital; the others stand', c2.done.length === c0.done.length - 4 && !c2.done.some(k => k in MIL), JSON.stringify(c2));
check('their blocks are kept free for the turn-back’s 48 hours', c2.held === 4 && c2.n === c0.n - 4, JSON.stringify(c2));
check('the army keeps their strength, and the nation stops paying their upkeep', c2.army === c0.army && c0.army > 0 && c2.dev === c0.dev && Object.values(c2.up).reduce((a, b) => a + b, 0) < Object.values(c0.up).reduce((a, b) => a + b, 0), JSON.stringify([c0, c2]));
let sel = await cities();
check('the city says where they went, and when the blocks are free', await until(async () => /The Barracks, Arsenal, General Staff,? and Military Hospital have moved to Fort Ardent\. The 4 blocks are free from [^.]+\./.test(await said(sel + ' .mv-note[data-ca="ca1"]')), 10000), await said(sel));
check('a Barracks is built at the base from now on', /^It stands at Fort Ardent now\. Upgrade it there\.$/.test(await why('barracks')) && (await why('drillyard')) === 'Built at your military base now.' && (await why('fortress')) === '' && (await why('dockyard')) === '', await why('barracks'));
await shot('real', sel);
await drop('regionStatus/_ca');
check('turned back, the city is exactly as it was, upgrades and all', await until(async () => JSON.stringify(await city()) === JSON.stringify(c0), 25000), JSON.stringify([c0, await city()]));
check('the saved nation never changed for it', await O.evaluate(() => JSON.stringify(G.S.nation.cities)) === rec0);
check('and the page says nothing of it', await until(async () => !(await O.$('.mv-note')), 5000) && (await why('barracks')) === '');
await drop('caPublic/' + uidO); await drop('caBaseMap/' + here); await drop(`caForces/${uidO}/bas/b1`);

/* ── 2. their own test nation in the Reach: a full capital ── */
const role = await O.evaluate(uid => window.claude.use('admin').then(a => a.request({ op: 'setFr', uid, on: true })).catch(e => ({ err: String(e && e.message || e) })), uidO);
check('the admin gives themself the Forbidden Reach role', role.fr === true, JSON.stringify(role));
await O.reload(); await ready(O); await until(async () => (await who(O)).role, 15000);
const enter = async () => {
  await goTo(O, 'forbidden'); await until(async () => (await view(O)) === 'forbidden', 15000);
  /* the first time the rules ask for “I understand” first; they come with the Ministry's letter */
  await until(async () => { if (!(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled).catch(() => true))) return true; if (await O.$('.fbr-rules [data-act="fbr-ack"]')) await O.click('.fbr-rules [data-act="fbr-ack"]', { timeout: 2000 }).catch(() => {}); return false; }, 25000, 500);
  const ok = await press(O, '.fbr-enter [data-act="fbr-enter"]'); await ready(O); return ok && await until(async () => (await reg(O)) === FR && (await who(O)).nation === 'Ownerland', 40000);
};
check('the way in takes them to a test nation of their own', await enter(), JSON.stringify(await who(O)));
const uid = await O.evaluate(() => G.S.uid);
await settle(O); await establish(O); check('the test nation is settled and saved', await settled(uid));
const r0 = await fill();
check('its capital is full, in the Reach too', r0.done.length === r0.n && r0.moved.length === 0, JSON.stringify(r0));
const problem = k => O.evaluate(k => { const P = window.EDICTUM_PROBE.caMove, ct = P.state().all.find(c => c.cap && c.fid === G.S.uid); return P.build(G.S.nation, ct, k, G.S.nation.stock); }, k);
const NEXT = MORE.find(k => !r0.done.includes(k));
check('so nothing more can be built there', /blocks?/.test((await problem(NEXT) || {}).t || ''), JSON.stringify([NEXT, await problem(NEXT)]));
check('and a nation not mustered yet may still have a Barracks in a city', (await why('barracks')) === '');
check('the nation is saved with them', await settled(uid) && ((await savedB(uid)) || []).length === r0.done.length, JSON.stringify(await savedB(uid)));
const b0 = JSON.stringify(await savedB(uid));

/* ── 3. the portal: the dry run, then the muster ── */
await goTo(O, 'forbidden'); await until(async () => !!(await O.$('[data-act="fbr-leave"]')), 15000);
check('the admin goes home', await press(O, '[data-act="fbr-leave"]')); await ready(O); await until(async () => { const w = await who(O); return w.uid === uidO && w.owner; }, 25000);
await goTo(O, 'admin-forbidden'); await until(() => O.$('[data-act="cam-dry"][data-where="reach"]'), 20000);
await O.click('[data-act="cam-dry"][data-where="reach"]');
check('the dry run says what would move', await until(async () => /1 nation moves its military buildings to a base: 1 Barracks blocks, 1 Depot, 1 Field Hospital,? and 1 Staff HQ\./.test(await said('.cam-dry')), 40000), (await said('.cam')).slice(0, 900));
check('and the nation’s row at which levels', /Barracks blocks IV, Depot II, Field Hospital I, Staff HQ I/.test(await said(`.cam-t tr[data-uid="${uid}"]`)), await said('.cam-t'));
check('nothing is written by it', !(await getDoc('caForces/' + uid)));
await shot('portal', '.cam');
await O.click('[data-act="cam-ask"]'); await O.click('#cam-go');
check('the muster moves them', await until(async () => { const d = await getDoc('caForces/' + uid); return !!d && !!d.fields.mb; }, 60000) && await until(async () => /buildings moved for 1/.test(await said('#toast')), 15000), await said('#toast'));
const onMap = async () => { const d = await getDoc('caBaseMap/' + FR), f = d && d.fields.n.mapValue.fields[uid]; return f ? f.mapValue.fields : {}; };
check('the region’s one document has the base at its new level, and the mark its pages read (#1200)', await until(async () => { const f = await onMap(), b = f.bases && f.bases.arrayValue.values || []; return !!f.mb && b.length === 1 && b[0].mapValue.fields.lv.integerValue === '4'; }, 15000), JSON.stringify(await onMap()));
check('and the saved nation has them still, as they were', JSON.stringify(await savedB(uid)) === b0, JSON.stringify(await savedB(uid)));

/* ── 4. the base and the city ── */
check('back in the Reach', await enter(), JSON.stringify(await who(O)));
check('Muster Day’s question is asked (#809), and put off', await until(() => O.$('#csd-dlg [data-csd="later"]'), 40000) && await O.click('#csd-dlg [data-csd="later"]').then(() => true) && !(await O.$('#csd-dlg')));
check('the page knows they have moved', await until(async () => (await city()).moved.length === 4, 30000), JSON.stringify(await city()));
const r1 = await city();
check('their blocks are free at once', r1.held === 0 && r1.n === r0.n && r1.done.length === r0.n - 4, JSON.stringify(r1));
check('and the army keeps their strength', r1.army === r0.army && r1.army > 0, JSON.stringify([r0.army, r1.army]));
sel = await cities();
const card = '#cab-sec .cab-card', rows = '.cbb-list';
check('the base is a Fort of level IV now: what its Barracks blocks need', await until(async () => (await O.evaluate(() => window.EDICTUM_PROBE.caBases.cabMine()[0].lv)) === 4, 15000) && !!(await O.$(card)), await said(card));
check('its buildings: each at its level, and no slot taken', await until(async () => /Barracks blocks IV From your cities: takes no slot/.test(await said(rows)) && /Depot II From your cities/.test(await said(rows)) && /Field Hospital I From your cities/.test(await said(rows)) && /Staff HQ I From your cities/.test(await said(rows)), 20000), await said(rows));
check('the Staff HQ says it counts as the General Staff', /counts as your General Staff, and from level IV as High Command/.test(await said(rows)), await said(rows));
const note = await until(async () => { const t = await said(sel + ' .mv-note'); return /^The Barracks, Arsenal, General Staff,? and Military Hospital have moved to (Fort|Camp) \w+\. Their 4 blocks are free\.$/.test(t) ? t : null; }, 10000);
check('the city says where they went', !!note, await said(sel + ' .mv-note'));
await shot('city', sel); await shot('base', rows);
/* the plans: a Barracks is no longer for a city, and another building goes up on a block they left */
await O.click(`[data-act="cx-pick"][data-id="${await capId()}"]`);
check('the plans say a Barracks stands at the base', await until(async () => /now\. Upgrade it there\./.test(JSON.stringify(await problem('barracks'))), 8000) && !(await O.$('[data-act="ct-build"][data-k="barracks"]:not([disabled])')), JSON.stringify(await problem('barracks')));
const free = await until(async () => { for (const k of ['market', 'housing']) if (!r1.done.includes(k) && !(await problem(k))) return k; return null; }, 15000);
check('another building can be built on a block they left', !!free, JSON.stringify([r1, await problem('market')]));
const btn = `[data-act="ct-build"][data-k="${free}"]:not([disabled])`; if (!(await O.$(btn))) { const all = await O.$('[data-act="cx-cat"][data-k="all"]'); if (all) await all.click(); }
await O.click(btn);
check('and it goes up', await until(() => O.evaluate(k => (G.S.nation.cities[0].b.find(b => b.k === k) || {}).d > Date.now(), free), 10000), String(free));
check('the server takes the save, with the moved buildings in it', await until(async () => { const b = await savedB(uid); return !!b && b.some(x => x.k === free) && ['barracks', 'armoury', 'staffhq', 'milhosp'].every(k => b.some(x => x.k === k)); }, 40000), JSON.stringify(await savedB(uid)));

/* ── 5. the phone, and the dark ── */
await O.keyboard.press('Escape'); await O.setViewportSize({ width: 375, height: 812 }); await sleep(600); sel = await cities();
check('at phone width nothing of it is wider than the screen', (await wide('.mv-note, .cbb-list, .cbb-list *')).length === 0, JSON.stringify(await wide('.mv-note, .cbb-list, .cbb-list *')));
await shot('phone', rows); await O.emulateMedia({ colorScheme: 'dark' }); await sleep(400); await shot('phone-dark', rows); await shot('note-dark', sel + ' .mv-note');

/* ── 6. the army stood down (#809): the buildings stay at the base ── */
const marks = async () => { const a = await getDoc('caForces/' + uid), p = await getDoc('caPublic/' + uid), id = a.fields.mb.mapValue.fields.b.stringValue, b = await getDoc(`caForces/${uid}/bas/${id}`); return JSON.stringify([a.fields.mb, p.fields.mb, p.fields.bases, b.fields.lv, b.fields.bb]); };
const m0 = await marks(), a0 = (await city()).army;
await O.click('#csd-ask'); await until(() => O.$('#csd-dlg [data-csd="sure"]:not([disabled])'), 15000); await O.click('#csd-dlg [data-csd="sure"]'); await O.click('#csd-dlg [data-csd="down"]');
check('the army is stood down', await until(async () => { const d = (await getDoc('caForces/' + uid)).fields; return !!d.mu.mapValue.fields.a && !Object.keys(d.div.mapValue.fields || {}).length; }, 20000) && await until(async () => !(await O.$('#csd-dlg')), 10000), await said('#csd-dlg'));
check('the base keeps its buildings, and both marks stay', await marks() === m0, JSON.stringify([m0, await marks()]).slice(0, 900));
await O.reload(); await ready(O); sel = await cities();
check('after a reload they stand at the base still, and not in the city', await until(async () => (await city()).moved.length === 4 && /Barracks blocks IV From your cities/.test(await said(rows)), 30000) && (await city()).army === a0, JSON.stringify([a0, await city(), (await said(rows)).slice(0, 300)]));
await finish();
