// The section upgrades of a design (#815; docs/ca-sections.md), in a real game page on the emulators:
//   - an admin sets the upgrades' numbers in the portal (op caCfgSet; the price's size and the cap have no defaults);
//   - in their own real region the op is refused (ca_off) while ca1 is off, and nothing is written there;
//   - their test nation in the Reach, with materials and ten Landships from the tester tools, opens the Design Bureau:
//     the next level's price, a button for each section;
//   - the cannon upgraded at once: paid, Mk 2, the record written, the ledger sealed, nothing left for the resolver;
//   - five more Landships from the tester tools are Mk 2, and the ten built before the upgrade stay Mk 1;
//   - self-defence next: Mk 3, dearer; the page keeps it all through a reload;
//   - the phone's width, with nothing wider than the screen.
// Every rule is test/ca-sections.test.mjs's; that nothing shows in a real region is the suite ca-dark's.
//   npm run test:ca-sections
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';
import { secPrice, SEC_CFG } from '../functions/ca-section-core.js';
import { ENTRIES } from '../functions/ca-config-core.js';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden';
await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const at = (db, path) => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`;
const getDoc = (path, db = FR) => fetch(at(db, path), { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const list = (path, db = FR) => fetch(at(db, path) + '?pageSize=300', { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null)).then(j => (j && j.documents) || []);
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = d => (d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null);
const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
const bureau = p => p.evaluate(() => { const B = window.EDICTUM_PROBE.caBureau, pane = document.querySelector('#cdb .cdb-pane');
  return { off: B.CDB.off.length, des: B.CDB.des && Object.keys(B.CDB.des).sort(), err: B.CDB.err, msg: B.CDB.msg, busy: B.CDB.busy, model: pane && pane.dataset.model, cde: G.S.nation.cde || null }; });
async function press(p, sel) {
  for (let i = 0; i < 2; i++) {
    const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false);
    await p.click(sel);
    if (await load) return true;
  }
  return false;
}

/* ── 1. an admin, who sets the upgrades' numbers in the portal ── */
/* the price's size is one whose first levels differ in whole materials (a small one rounds them up to the same) */
const SET = { [SEC_CFG.units]: [400, 40, 20], [SEC_CFG.cap]: 0.3, [SEC_CFG.weak]: [0.1, 0.2, 0.3, 0.4, 0.5] };
const VALS = { ...Object.fromEntries(Object.entries(ENTRIES).filter(([, e]) => e.def !== undefined).map(([k, e]) => [k, e.def])), ...SET };
const price = mark => secPrice(VALS, 'tanks', 1, mark);
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const ask = (api, q) => O.evaluate(([api, q]) => window.claude.use(api).then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e), code: e && e.details && e.details.code })), [api, q]);
const page0 = await ask('admin', { op: 'caCfg' });
check('the price’s size and the weaknesses have no default; the 12% step has', page0 && page0.vals && page0.vals[SEC_CFG.units] === null && page0.vals[SEC_CFG.weak] === null && page0.vals[SEC_CFG.step] === 0.12, JSON.stringify(page0 && page0.err));
const set = await ask('admin', { op: 'caCfgSet', base: page0.v, set: SET, note: 'Section upgrades for the e2e suite' });
check('and the portal sets them', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 200));

/* ── 2. in the real region: refused, nothing written ── */
const home = await reg(O);
const real = await ask('civic', { op: 'caSection', m: 'landship', i: 0, mk: 2, pay: 'cuRealRegio1' });
check('in a real region the op is refused while Citadel Ares 1 is off', home !== FR && real.code === 'ca_off', JSON.stringify([home, real]));
check('and nothing is written there', (await list(`caForces/${uidO}/des`, '(default)')).length === 0 && !(await getDoc('caLedger/' + uidO, '(default)')));

/* ── 3. their own test nation in the Reach, with materials and ten Landships ── */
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
async function tools() {
  await goTo(O, 'nation');
  await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
  await O.click('.fr-bar [data-act="frt-go"]');
  await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-iron')), 15000);
}
const ledger = async () => doc(await getDoc('caLedger/' + uid));
const marks = async () => { const L = await ledger(); return (L && L.u && L.u.landship) || {}; };
/* the units built at a mark: the ledger's roster keeps them per mark as {b: built, …} (functions/ca-ledger.js) */
const built = (m, mk) => (m[mk] && m[mk].b) || 0;
async function units(n) { await tools(); await O.fill('#frt-u-landship', String(n)); await O.click('[data-act="frt-units"]'); }
await tools();
for (const r of ['iron', 'oil', 'goods']) await O.fill('#frt-' + r, '500');
await O.click('[data-act="frt-mat"]');
const stock = () => O.evaluate(() => { const s = window.EDICTUM_PROBE.caBases.stock(); return { iron: s.iron, oil: s.oil, goods: s.goods }; });
check('the tester tools grant the materials', await until(async () => { const s = await stock(); return s.iron >= 100 && s.oil >= 50 && s.goods >= 50; }, 25000), JSON.stringify(await stock()));
await units(10);
check('ten Landships built as drawn, Mk 1', await until(async () => built(await marks(), 1) === 10, 20000), JSON.stringify(await marks()));
const cfgOn = () => O.evaluate(k => window.EDICTUM_PROBE.caCfg.caCfg(k), SEC_CFG.units);
check('the page has the upgrades’ numbers from the Reach’s copy', await until(async () => JSON.stringify(await cfgOn()) === JSON.stringify(SET[SEC_CFG.units]), 20000), JSON.stringify(await cfgOn()));

/* ── 4. the cannon, upgraded at once ── */
await goTo(O, 'designbureau');
const page = () => text(O, '#cdb'), head = () => text(O, '.cdb-head');
check('the Design Bureau opens on the Landship, a blueprint at Mk 1', await until(async () => { const b = await bureau(O); return b.off === 2 && b.model === 'landship' && Array.isArray(b.des) && !b.err; }, 25000) && /Landship Mk 1/.test(await head()), JSON.stringify(await bureau(O)));
check('the next level’s mark, and a button for each of the six sections', await until(async () => /The next level, in whichever section, makes it Mk 2 at once: /.test(await page()) && (await O.$$('[data-cdb="sec"]:not([disabled])')).length === 6, 15000), (await page()).slice(0, 1500));
await O.screenshot({ path: OUT + '/ca-sections-blueprint.png', fullPage: true });
const before = await stock(), n0 = (await ledger()).n;
await O.click('[data-cdb="sec"][data-i="1"]');
check('the cannon is upgraded at once: Mk 2, level I', await until(async () => /Landship Mk 2/.test(await head()) && /makes it Mk 3 at once/.test(await page()), 20000) && /Cannon\s*Firepower\s*Level I · Grey/.test(await page()), (await page()).slice(0, 1500) + JSON.stringify(await bureau(O)));
const D = doc(await getDoc(`caForces/${uid}/des/landship`));
check('its record: Mk 2, the cannon at level 1, a 25th of the cap, with its price and payment', !!D && D.mark === 2 && JSON.stringify(D.sec) === '[0,1,0,0,0,0]' && D.mk['2'].sb === 0.012 && /^cu[A-Za-z0-9]{10}$/.test(D.mk['2'].pay)
  && JSON.stringify(Object.entries(D.mk['2'].p).sort()) === JSON.stringify(Object.entries(price(2)).sort()), JSON.stringify(D));
const after = await stock(), p2 = price(2);
check('the page paid that price', ['iron', 'oil', 'goods'].every(r => before[r] - after[r] >= (p2[r] || 0) - 1.5), JSON.stringify({ before, after, p2 }));
check('set aside and let go', await until(async () => (await bureau(O)).cde === null, 10000), JSON.stringify((await bureau(O)).cde));
check('sealed in the army ledger, and nothing left for the resolver', (await ledger()).n === n0 + 1 && (await list('caDue')).map(doc).every(e => e.u !== uid || !/sec|upgrade/i.test(e.k)), JSON.stringify(await ledger()).slice(0, 200));

/* ── 5. only units built after it carry the new mark ── */
await units(5);
check('five more Landships are Mk 2, and the ten built before stay Mk 1', await until(async () => { const m = await marks(); return built(m, 1) === 10 && built(m, 2) === 5; }, 20000), JSON.stringify(await marks()));

/* ── 6. self-defence next; kept through a reload ── */
await goTo(O, 'designbureau');
await until(async () => !!(await O.$('[data-cdb="sec"][data-i="5"]:not([disabled])')), 20000);
await O.click('[data-cdb="sec"][data-i="5"]');
check('self-defence: Mk 3, its first level named, and what it spares', await until(async () => /Landship Mk 3/.test(await head()), 20000)
  && /smoke launchers\s*Level I · Grey/.test(await page()) && /Self-defence: 5% fewer losses, its weaknesses 10% smaller\./.test(await page()), (await page()).slice(0, 1500));
const D3 = doc(await getDoc(`caForces/${uid}/des/landship`));
check('dearer than the one before, and the rating as it was', D3.mark === 3 && D3.mk['3'].sb === 0.012 && Object.keys(price(3)).some(r => D3.mk['3'].p[r] > (D3.mk['2'].p[r] || 0)), JSON.stringify(D3));
/* the same request again, and one for a mark it has already: refused, nothing bought */
const again = await ask('civic', { op: 'caSection', m: 'landship', i: 5, mk: 3, pay: D3.mk['3'].pay });
check('a request sent again buys nothing', again.code === 'ca_sec_spent' && doc(await getDoc(`caForces/${uid}/des/landship`)).mark === 3, JSON.stringify(again));
await O.reload(); await ready(O); await goTo(O, 'designbureau');
check('kept through a reload', await until(async () => /Landship Mk 3/.test(await head().catch(() => '')), 25000));
await O.screenshot({ path: OUT + '/ca-sections-mk3.png', fullPage: true });

/* ── 7. a phone's width ── */
await O.setViewportSize({ width: 375, height: 812 });
await sleep(500);
const wide = () => O.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cdb, #cdb *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className && e.className.baseVal === undefined ? e.className : e.tagName).slice(0, 5); });
check('at phone width nothing of the page is wider than the screen', (await wide()).length === 0 && await O.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), JSON.stringify(await wide()));
await O.screenshot({ path: OUT + '/ca-sections-phone.png', fullPage: true });

await finish();
