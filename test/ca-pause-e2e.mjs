// A region's wars paused (#846; docs/ca-pause.md), in real game pages on the emulators, in the Forbidden Reach at 4×:
//   - an admin, in the real world, opens Admin portal › Forbidden Reach › Pause the wars: a row for the Reach alone, as no real region
//     has the new wars yet; hours that are none cannot be sent; the pause is made, listed and in the audit log;
//   - a player's test nation with a base and two divisions, one marching over its own land, hears it with no reload: on the first
//     page, the map, the War Room and the Armed Forces page, the march as much later as the pause lasts, and standing still;
//   - no war to declare and no casus belli to send to a computer nation, with the reason; the server refuses both and a march too;
//   - Order home is taken, and the division turns round once the pause is over;
//   - the admin ends the pause: with no reload its words are gone, the buttons are back and the march is as it was;
//   - dark, and at a phone's width; nothing of it in the admin's own real region.
// The division, its march and the base are written to the Reach's database, as in test/ca-war-room-e2e.mjs. Every rule is
// test/ca-pause*.test.mjs's; the go-live step is test/ca-pause-admin.test.mjs's.
//   npm run test:ca-pause
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, clearEmulators, settle, establish, sleep, fieldsText, OUT, FS_HOST, PROJECT, putSummary } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' }, FR = 'forbidden', MIN = 60000, HOUR = 60 * MIN;
await clearEmulators();
const base = db => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/`;
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));
const raw = (path, db = FR) => fetch(base(db) + path, { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = async (path, db) => { const d = await raw(path, db); return d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null; };
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: encAll(v) } };
const encAll = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
const put = (path, o, some = false) => fetch(base(FR) + path + (some ? '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&') : ''), { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: encAll(o) }) }).then(r => r.status === 200);
const view = p => p.evaluate(() => G.S.view), reg = p => p.evaluate(() => G.WAKE().REG.id), goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
const who = p => p.evaluate(() => ({ nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
const ask = (p, api, q) => p.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code, until: e && e.details && e.details.until })), [api, q]);
async function press(p, sel) { for (let i = 0; i < 2; i++) { const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false); await p.click(sel); if (await load) return true; } return false; }

/* ── 1. a player with the Reach's role, and an admin who stays in the real world ── */
const O = await player('owner'), uidO = await open(O); await found(O, 'Ownerland');
const A = await player('admin'), uidA = await open(A); await found(A, 'Adminland');
await setClaims(uidA, { admin: true, dc: 'e2e-admin', dcn: 'Admin' }); await A.reload(); await ready(A);
await until(async () => !(await ask(A, 'admin', { op: 'caCfg' })).err, 20000);
await setClaims(uidO, { dc: 'e2e-owner', dcn: 'Owner' });
const role = await ask(A, 'admin', { op: 'setFr', uid: uidO, on: true }); check('the player gets the Forbidden Reach role', role.fr === true, JSON.stringify(role));
await O.reload(); await ready(O); await until(async () => (await who(O)).role, 15000); await goTo(O, 'forbidden'); await until(async () => (await view(O)) === 'forbidden', 15000);
await O.click('.fbr-rules [data-act="fbr-ack"]'); await until(async () => !(await O.$eval('.fbr-enter [data-act="fbr-enter"]', b => b.disabled)), 15000);
check('the way in takes them in', await press(O, '.fbr-enter [data-act="fbr-enter"]')); await ready(O);
check('the tab is in the Reach, with a test nation of its own', await until(async () => (await reg(O)) === FR, 25000) && await until(async () => (await who(O)).nation === 'Ownerland', 40000), JSON.stringify(await who(O)));
const me = await O.evaluate(() => G.S.uid); await settle(O); await establish(O);
const mineRec = async () => { const d = await raw('nations/' + me); return d ? JSON.parse(fieldsText(d.fields) || '{}') : {}; };
await until(async () => !!(await mineRec()).loc, 20000);
/* big enough for a war. The rules let a save grow 1.35 times a day from the last saved figure, so that one is raised first (as ca-casus-e2e does) */
const grow = async pop => { for (let i = 0; i < 5; i++) { await put('nations/' + me, { pop }, true); await O.evaluate(p => { const n = G.clone(G.S.nation); n.pop = p; n.popAt = Date.now(); G.commit(n); G.PG.saveSoon(); }, pop);
  if (await until(async () => (await mineRec()).pop >= pop - 0.1, 8000)) return true; } return false; };
check('the test nation grows to 40 million people', await grow(40));

/* ── 2. a base and two divisions, one marching over the nation's own land ── */
const way = await O.evaluate(() => { const { MAP } = G, T = G.territory(), my = T.byId[G.S.uid], n = G.S.nation, cap = n.loc.r * MAP.COLS + n.loc.c, nb = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]).filter(x => x >= 0 && MAP.T[x] >= 2 && T.owner[x] === my), at = new Map([[cap, -1]]), q = [cap];
  let end = cap; while (q.length) { const c = q.shift(); end = c; for (const x of nb(c)) if (!at.has(x)) { at.set(x, c); q.push(x); } } const h = []; for (let c = end; c >= 0; c = at.get(c)) h.unshift(c); return { cap, h }; });
check('there is a way over the nation’s own land', way.h.length >= 2, JSON.stringify(way));
const t0 = Date.now(), h = way.h, leg = 20 * MIN, ats = h.map((_, i) => t0 - 10 * MIN + i * leg), END = ats.at(-1), div = (n, m, c, more = {}) => ({ b: 'b1', n, at: t0, rd: { gr: 1, p: 3, t: t0 }, s: [{ m, x: 0, pk: c, u: { 1: c }, wc: 0 }], ...more });
await put('caLedger/' + me, { ...ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'boltRifle', mk: 1, c: 30 }, { k: 'build', m: 'landship', mk: 1, c: 20 }], { now: t0, o: 'e2e' }).head, reg: FR });
await put('caForces/' + me, { v: 1, t: t0, reg: FR, rv: 1, rs: {}, div: { D1: div(1, 'boltRifle', 30), D2: div(2, 'landship', 20, { mr: 'M2' }) } });
await put(`caForces/${me}/mar/M2`, { v: 1, t: t0, reg: FR, div: 'D2', b: 'b1', st: 'go', k: 'mv', h, g: 'o'.repeat(h.length - 1), at: ats, dep: ats[0], end: END, sp: 1, m: 1, rp: false, rd: 1, rl: 1, sea: false, due: 'dueM2', to: h.at(-1), fo: '', pt: 0, cs: false, cv: 0, rt: 0 });
await put('caDue/dueM2', { reg: FR, k: 'arrive', at: END, dep: ats[0], t: t0, u: me, x: 'M2' });
await put(`caForces/${me}/bas/b1`, { v: 1, t: t0, reg: FR, c: way.cap, lv: 5, at: t0, k: 'camp', w: 'Vigil', nm: 'Camp Vigil' });
await putSummary(me, { v: 1, t: t0, reg: FR, title: 'militia', bases: [{ id: 'b1', hex: way.cap, lv: 5, nm: 'Camp Vigil' }] });
await O.reload(); await ready(O); const mar = () => O.evaluate(() => { const all = window.EDICTUM_PROBE.caMarches.CMR.all, m = all && all.get('M2'); return m ? { end: m.end, st: m.st, hm: m.hm || 0, pu: m.pu || null } : null; });
check('the page follows its march', await until(async () => { const m = await mar(); return m && m.end === END; }, 30000), JSON.stringify(await mar()));
const npc = await O.evaluate(() => window.EDICTUM_PROBE.frScen().frsNpcs()[0].id);
const visit = id => O.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'visit'; b.dataset.id = id; document.querySelector('.layout').appendChild(b); b.click(); b.remove(); }, id), box = () => txt(O, '.rel-card');
await visit(npc); check('before it, a war may begin with a computer nation', await until(async () => !!(await O.$('.rel-card [data-cas="open"]:not([disabled])')), 25000), await box());
check('and nothing speaks of a pause', !(await O.$('.cpz, .cpz-n, .cpz-w')));

/* ── 3. the portal ── */
const P = '#cpz', por = () => txt(A, P), row = () => txt(A, `${P} [data-cpz-r="forbidden"]`);
await goTo(A, 'admin-forbidden'); check('the portal has the section, with a row for the Reach alone', await until(async () => /Going on/.test(await row()), 30000) && (await A.$$(`${P} [data-cpz-r]`)).length === 1 && /regions have no new wars yet, so there is nothing to pause\./.test(await por()) && /No admin has paused a region’s wars yet\./.test(await por()), await por());
await A.click(`${P} [data-act="cpz-pick"][data-g="forbidden"]`); check('Pause asks first, and says what it does', await until(async () => /No march sets out, no war begins and no battle is fought in .+ until /.test(await txt(A, '#cpz-will')), 5000) && await A.evaluate(() => document.activeElement.id === 'cpz-hours'), await txt(A, '#cpz-ask'));
await A.fill('#cpz-hours', '999'); check('hours that are none cannot be sent', await A.$eval('#cpz-go', b => b.disabled) && /Type a whole number of hours, 720 at the most\./.test(await txt(A, '#cpz-will')), await txt(A, '#cpz-will'));
await A.fill('#cpz-hours', '6'); await A.fill('#cpz-note', 'A pause for the e2e suite'); await A.locator(P).screenshot({ path: `${OUT}/ca-pause-portal.png` }); await A.click('#cpz-go');
check('paused: the row says by whom and until when, and the log has it with its note', await until(async () => /Paused by an admin until .+ left/.test(await row()), 20000) && /Paused until .+A pause for the e2e suite/.test(await txt(A, `${P} .cpz-log`)) && !/older one|could not be read/.test(await por()), await por());
const Z = ((await doc('regionStatus/_ca', '(default)')) || {}).pz || {}, pz = Z.forbidden || {}, shift = pz.x - pz.a;
check('it is for the Reach alone, for six real hours', Object.keys(Z).join() === 'forbidden' && shift === 6 * HOUR, JSON.stringify(Z));
const aud = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/adminAudit?pageSize=100`, { headers: OWNER }).then(r => r.json()); check('and it is in the audit log', (aud.documents || []).some(d => d.fields.action && d.fields.action.stringValue === 'ca_pause' && d.fields.actor.stringValue === uidA));

/* ── 4. the player's page, with no reload ── */
check('the march is six hours later, and stands still', await until(async () => { const m = await mar(); return m && m.end === END + shift && m.pu && m.pu.i === pz.i; }, 20000), JSON.stringify(await mar()));
check('no war and no casus belli to press, with the reason', await until(async () => !!(await O.$('.rel-card .cpz-w')) && (await O.$$('.rel-card [data-cas="open"]:not([disabled]), .rel-card [data-act="war-ask"]:not([disabled])')).length === 0, 20000) && /The wars of this region are paused until .+ No march sets out, no war begins and no battle is fought before that is over\./.test(await box()), await box());
await O.screenshot({ path: `${OUT}/ca-pause-nation.png` });
const SAYS = /The wars of this region are paused until .+ left\. Divisions on the march stay where they are/;
await goTo(O, 'nation'); check('the first page says so', await until(async () => /The wars of this region are paused until .+ Your divisions stay where they are\./.test(await txt(O, '.cpz-n')), 15000), await txt(O, 'main').then(t => t.slice(0, 600)));
for (const v of ['war', 'army', 'map']) { await goTo(O, v); check(`and the page ${v}`, await until(async () => SAYS.test(await txt(O, '.cpz')), 20000), (await txt(O, '.cpz')) || (await txt(O, 'main')).slice(0, 300)); await O.screenshot({ path: `${OUT}/ca-pause-${v}.png` }); }
/* a server that read the region's state just before the pause goes by that for 30 seconds (TTL in functions/ca-gate.js), and would
   take both: ask once that is over (on a quick CI machine only six seconds had passed, 1 Jan 2027) */
await sleep(Math.max(0, pz.a + 31000 - Date.now()));
const no = [await ask(O, 'civic', { op: 'caMarch', rv: 1, d: 'D1', h: h.slice(0, 2), g: 'oo' }), await ask(O, 'civic', { op: 'caCasus', id: 'cbE2Epause01', d: npc, r: 'land', m: [{ k: 'sorry' }] })];
check('the server refuses a march and a casus belli, and says until when', no.map(x => x.code).join() === 'ca_mar_pause,ca_cas_pause' && no.every(x => x.until === pz.x), JSON.stringify(no));

/* ── 5. called home in it ── */
await goTo(O, 'war'); await until(() => O.$('#cwm-marches [data-cdv="home"][data-id="D2"]'), 20000); await O.click('#cwm-marches [data-cdv="home"][data-id="D2"]'); await until(() => O.$('#cwm-marches [data-cdv="home-go"][data-id="D2"]'), 8000); await O.click('#cwm-marches [data-cdv="home-go"][data-id="D2"]');
check('called home: it turns round once the pause is over', await until(async () => { const m = await mar(); return m && m.st === 'back' && m.hm > pz.x && m.hm < pz.x + 15 * MIN; }, 25000), JSON.stringify([await mar(), pz.x]));
check('and the War Room says both', await until(async () => /On its way home: there in .+ The pause of the wars holds it where it is\./.test(await txt(O, '#cwm-marches')), 15000), await txt(O, '#cwm-marches'));
const HM = (await mar()).hm;

/* ── 6. dark, and on a phone ── */
await O.setViewportSize({ width: 375, height: 812 }); await O.emulateMedia({ colorScheme: 'dark' }); await goTo(O, 'army'); await until(async () => SAYS.test(await txt(O, '.cpz')), 15000); await sleep(500);
const wide = await O.evaluate(() => { const w = document.documentElement.clientWidth, l = [...document.querySelectorAll('.cpz, .cpz *')]; return { n: l.length, over: l.filter(e => e.getBoundingClientRect().right > w + 1).length, page: document.documentElement.scrollWidth - w }; });
check('at a phone’s width nothing is wider than the screen', wide.n > 2 && !wide.over && wide.page <= 0, JSON.stringify(wide)); await O.screenshot({ path: `${OUT}/ca-pause-phone-dark.png` });
await A.setViewportSize({ width: 375, height: 812 }); await A.emulateMedia({ colorScheme: 'dark' }); await sleep(500); await A.locator(P).screenshot({ path: `${OUT}/ca-pause-portal-phone.png` });
check('nor the portal’s section', await A.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth <= 0)); await A.setViewportSize({ width: 1280, height: 900 }); await O.setViewportSize({ width: 1280, height: 900 }); await O.emulateMedia({ colorScheme: 'light' });

/* ── 7. ended early ── */
await A.click(`${P} [data-act="cpz-pick"][data-k="end"]`); check('End it now asks first', await until(async () => /The pause ends now, and not .+ Marches go on at once/.test(await txt(A, '#cpz-will')), 5000), await txt(A, '#cpz-ask')); await A.click('#cpz-go');
check('ended: the wars go on, and the log has both', await until(async () => /Going on last paused until/.test(await row()), 20000) && /Ended the pause[\s\S]+Paused until/.test(await txt(A, `${P} .cpz-log`)), await por());
const over = (((await doc('regionStatus/_ca', '(default)')) || {}).pz || {}).forbidden || {};
check('the player’s page drops it with no reload', await until(async () => !(await O.$('.cpz, .cpz-n')), 20000), await txt(O, '.cpz'));
check('and the march home comes as much sooner', await until(async () => { const m = await mar(); return m && Math.abs(m.hm - (HM - (pz.x - over.x))) < 1000; }, 20000), JSON.stringify([await mar(), HM, pz, over]));
await visit(npc); check('a war may begin again', await until(async () => !!(await O.$('.rel-card [data-cas="open"]:not([disabled])')) && !(await O.$('.cpz-w')), 20000), await box());
check('nothing of it was in the admin’s own region', await A.evaluate(() => window.EDICTUM_PROBE.caPause.caPzOn() === null) && !(await A.$('.cpz, .cpz-n')));
await finish();
