// The five design phases of a new model (#814; docs/ca-phases.md), in a real game page on the emulators, in the
// Forbidden Reach at 4×:
//   - an admin sets the phases' numbers in the portal (op caCfgSet; they have no defaults): a tier II build of
//     15 s + 0 + 0 + 0 + 15 s of real time (a minute each of the Reach's own clock, the middle three at once), one unit's
//     worth a build;
//   - their own test nation in the Reach, with materials from the tester tools, opens the Design Bureau: the Cavalry
//     tank's phase 1, its price and its time, and a Start button;
//   - two models side by side: the Cavalry tank and the Infantry tank both start phase 1, each paid with its own payment
//     set aside in the saved record first and let go once started; both under way at once, each with a due event;
//   - the resolver seals both with the server's time (the page asks it once the time is up), and the page shows them
//     done; phases 2 to 4 are sealed at once, phase 5 by the resolver again;
//   - the Rollout: a rude name is refused by the chat filter, a name of the catalogue's other models too; then the
//     nation names it, the design record is written (Mk 1, with its name), and the page shows the model held under it;
//   - the phone's width, with nothing wider than the screen.
// That none of it shows in a real region while ca1 is off is the suite ca-dark's; every rule is test/ca-phases.test.mjs's.
//   npm run test:ca-phases
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, settle, establish, sleep, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden';
await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const frGet = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/${path}`, { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null));
const frList = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/${path}?pageSize=300`, { headers: OWNER }).then(r => (r.status === 200 ? r.json() : null)).then(j => (j && j.documents) || []);
const plain = v => { if (!v) return v; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue; if ('stringValue' in v) return v.stringValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain); if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])); return null; };
const doc = d => (d ? Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, plain(v)])) : null);
const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true, adm: G.S.frAdmin === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
const bureau = p => p.evaluate(() => { const B = window.EDICTUM_PROBE.caBureau, el = document.getElementById('cdb'), pane = el && el.querySelector('.cdb-pane');
  return { tab: B.CDB.tab, off: B.CDB.off.length, bld: B.CDB.bld && Object.keys(B.CDB.bld).sort(), des: B.CDB.des && Object.keys(B.CDB.des).sort(), err: B.CDB.err, msg: B.CDB.msg,
    model: pane && pane.dataset.model, cde: G.S.nation.cde || null }; });
async function press(p, sel) {
  for (let i = 0; i < 2; i++) {
    const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false);
    await p.click(sel);
    if (await load) return true;
  }
  return false;
}

/* ── 1. an admin, who sets the phases' numbers in the portal ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
const admin = q => O.evaluate(q => window.claude.use('admin').then(a => a.request(q)).then(r => r, e => ({ err: String((e && e.message) || e) })), q);
const page0 = await admin({ op: 'caCfg' });
check('the phases’ numbers have no default: unset until the portal sets them', page0 && page0.vals && page0.vals['phase.units'] === undefined && page0.vals['phase.minutes.t2'] === undefined, JSON.stringify(page0 && page0.vals && page0.vals['phase.units']));
const tooLong = await admin({ op: 'caCfgSet', base: page0.v, set: { 'phase.minutes.t3': [300, 300, 300, 300, 300] }, note: 'too long' });
check('the portal refuses a whole build of more than 24 hours', /at most 24 hours/.test(tooLong.err || ''), JSON.stringify(tooLong).slice(0, 200));
const set = await admin({ op: 'caCfgSet', base: page0.v, set: { 'phase.minutes.t2': [1, 0, 0, 0, 1], 'phase.units': [1, 1, 1] }, note: 'Phases for the e2e suite' });
check('and sets them: a minute of the Reach’s clock for phases 1 and 5, the others at once; one unit’s worth', set && set.v === page0.v + 1, JSON.stringify(set).slice(0, 200));

/* ── 2. their own test nation in the Reach, settled, with materials ── */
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
const frUid = await O.evaluate(() => G.S.uid);
await settle(O); await establish(O);
check('with the Reach’s tools, as an admin’s own test account', await until(async () => (await who(O)).adm, 30000), JSON.stringify(await who(O)));
await goTo(O, 'nation');
await until(async () => (await view(O)) === 'nation' && !!(await O.$('.fr-bar [data-act="frt-go"]')), 15000);
await O.click('.fr-bar [data-act="frt-go"]');
await until(async () => (await view(O)) === 'frtools' && !!(await O.$('#frt-iron')), 15000);
for (const r of ['iron', 'oil', 'goods']) await O.fill('#frt-' + r, '500');
await O.click('[data-act="frt-mat"]');
const stock = () => O.evaluate(() => { const s = window.EDICTUM_PROBE.caBases.stock(); return { iron: s.iron, oil: s.oil, goods: s.goods }; });
check('the tester tools grant the materials', await until(async () => { const s = await stock(); return s.iron >= 100 && s.oil >= 50 && s.goods >= 50; }, 25000), JSON.stringify(await stock()));
const cfgOn = () => O.evaluate(() => { const C = window.EDICTUM_PROBE.caCfg; return { t2: C.caCfg('phase.minutes.t2'), u: C.caCfg('phase.units') }; });
check('the page has the phases’ numbers from the Reach’s copy', await until(async () => JSON.stringify(await cfgOn()) === JSON.stringify({ t2: [1, 0, 0, 0, 1], u: [1, 1, 1] }), 20000), JSON.stringify(await cfgOn()));

/* ── 3. the Design Bureau: the Cavalry tank's first phase ── */
await goTo(O, 'designbureau');
check('the Design Bureau opens, and follows the builds beside the records', await until(async () => { const b = await bureau(O); return b.off === 2 && Array.isArray(b.bld) && b.bld.length === 0 && Array.isArray(b.des) && !b.err; }, 25000)
  && await O.evaluate(() => window.__edictum.listeners().list.some(l => l.name === 'ca.design-builds')), JSON.stringify(await bureau(O)));
await O.click('[data-cdb="model"][data-m="cavalryTank"]');
const head = () => text(O, '.cdb-head'), page = () => text(O, '#cdb');
check('the Cavalry tank: not designed yet, built in five phases, side by side', await until(async () => (await bureau(O)).model === 'cavalryTank', 8000)
  && /Not designed yet/.test(await head()) && /It is built in 5 design phases, each paid in materials, and the rollout names it\. Every model can be built side by side\./.test(await head()), await head());
/* tier II at one unit: 45 iron, 15 oil, 12 goods a tank, a fifth each phase, rounded up */
check('phase 1, Chassis: its price, its time on the Reach’s clock (15 s), and its button',
  await until(async () => /Phase 1, Chassis: 9 iron, 3 oil, 3 goods; 15 s\./.test(await page()), 10000)
  && !!(await O.$('[data-cdb="phase"][data-m="cavalryTank"]:not([disabled])')), (await page()).slice(0, 900));
await O.screenshot({ path: OUT + '/ca-phases-next.png', fullPage: true });

/* ── 4. two models side by side ── */
const before = await stock();
await O.click('[data-cdb="phase"][data-m="cavalryTank"]');
check('the Cavalry tank’s Chassis is under way', await until(async () => /Chassis is under way: ready in \d+ s/.test(await page()), 15000), (await page()).slice(0, 600) + ' ' + JSON.stringify(await bureau(O)));
await O.click('[data-cdb="model"][data-m="infantryTank"]');
await until(async () => (await bureau(O)).model === 'infantryTank', 8000);
check('the Infantry tank can start at the same time', await until(async () => !!(await O.$('[data-cdb="phase"][data-m="infantryTank"]:not([disabled])')), 8000), (await page()).slice(0, 600));
await O.click('[data-cdb="phase"][data-m="infantryTank"]');
check('its Chassis is under way too', await until(async () => /Chassis is under way/.test(await page()), 15000), (await page()).slice(0, 600));
const builds = async () => Object.fromEntries((await frList(`caForces/${frUid}/dph`)).map(d => [d.name.split('/').pop(), doc(d)]));
const B1 = await builds();
const [c1, i1] = [B1.cavalryTank && B1.cavalryTank.ph[0], B1.infantryTank && B1.infantryTank.ph[0]];
check('both builds are under way at once, each paid with a payment of its own', !!c1 && !!i1 && c1.end > i1.at && i1.end > c1.at && !c1.done && !i1.done
  && /^cd[A-Za-z0-9]{10}$/.test(c1.pay) && /^cd[A-Za-z0-9]{10}$/.test(i1.pay) && c1.pay !== i1.pay, JSON.stringify(B1).slice(0, 500));
check('each phase a minute of the Reach’s clock: 15 s of real time', Math.abs(c1.end - c1.at - 15000) < 50 && Math.abs(i1.end - i1.at - 15000) < 50, JSON.stringify([c1, i1]));
check('set aside and let go once started', await until(async () => (await bureau(O)).cde === null, 10000), JSON.stringify((await bureau(O)).cde));
const after = await stock();
check('the page paid both prices', before.iron - after.iron >= 17.5 && before.oil - after.oil >= 5.5 && before.goods - after.goods >= 5.5, JSON.stringify({ before, after }));
const dues = (await frList('caDue')).map(doc).filter(e => e.k === 'phaseUp');
check('each with a due event of its own, at its end', dues.length === 2 && dues.some(e => e.x === 'cavalryTank' && e.at === c1.end) && dues.some(e => e.x === 'infantryTank' && e.at === i1.end), JSON.stringify(dues));
await O.screenshot({ path: OUT + '/ca-phases-side-by-side.png', fullPage: true });

/* ── 5. sealed by the resolver with the server's time; the page asks it once the time is up ── */
check('both phases are sealed once their time is up', await until(async () => { const B = await builds(); return !!(B.cavalryTank.ph[0].done && B.infantryTank.ph[0].done); }, 75000), JSON.stringify(await builds()).slice(0, 500));
const B2 = await builds();
check('with the server’s time, at or after their end', B2.cavalryTank.ph[0].done >= c1.end && B2.infantryTank.ph[0].done >= i1.end && B2.cavalryTank.ph[0].done - c1.end < 60000, JSON.stringify([B2.cavalryTank.ph[0], B2.infantryTank.ph[0]]));
const ledger = doc(await frGet('caLedger/' + frUid));
check('and in the army ledger', !!ledger && ledger.n >= 2 && ledger.t >= Math.min(B2.cavalryTank.ph[0].done, B2.infantryTank.ph[0].done), JSON.stringify(ledger).slice(0, 200));
check('the page shows the Chassis done, and phase 2 next', await until(async () => /1 of 5 phases drawn/.test(await page()) && /Phase 2, Tracks and wheels: 9 iron, 3 oil, 3 goods; done at once\./.test(await page()), 20000), (await page()).slice(0, 700));

/* ── 6. the Cavalry tank's other phases: 2 to 4 at once, 5 by the resolver ── */
await O.click('[data-cdb="model"][data-m="cavalryTank"]');
await until(async () => (await bureau(O)).model === 'cavalryTank', 8000);
for (const [n, nm] of [[2, 'Tracks and wheels'], [3, 'Engine'], [4, 'Armoured hull']]) {
  check(`phase ${n}, ${nm}, offered`, await until(async () => !!(await O.$(`[data-cdb="phase"][data-m="cavalryTank"]:not([disabled])`)) && new RegExp(`Start phase ${n}: ${nm}`).test(await page()), 15000), (await page()).slice(0, 600));
  await O.click('[data-cdb="phase"][data-m="cavalryTank"]');
  check(`and done at once`, await until(async () => new RegExp(`${n} of 5 phases drawn`).test(await page()), 15000), (await page()).slice(0, 600));
}
await until(async () => !!(await O.$('[data-cdb="phase"][data-m="cavalryTank"]:not([disabled])')), 15000);
await O.click('[data-cdb="phase"][data-m="cavalryTank"]');
check('phase 5, Turret, cannon and crew, under way', await until(async () => /Turret, cannon and crew is under way/.test(await page()), 15000), (await page()).slice(0, 600));
check('and sealed by the resolver', await until(async () => { const B = await builds(); return B.cavalryTank.ph.length === 5 && !!B.cavalryTank.ph[4].done; }, 75000), JSON.stringify((await builds()).cavalryTank).slice(0, 400));
check('the build kept every phase’s price, payment and seal', (await builds()).cavalryTank.ph.every((x, i) => x.done >= x.at && (i === 0 || i === 4 ? /^cd/.test(x.pay) : true)));

/* ── 7. the Rollout names it ── */
check('every phase done: the Rollout, with its name prefilled', await until(async () => /Ready for the rollout/.test(await head()) && !!(await O.$('#cdb-nm')), 20000)
  && await O.$eval('#cdb-nm', i => i.value) === 'Cavalry tank' && /Rollout/.test(await text(O, '[data-cdb="fin"]')), await head());
await O.screenshot({ path: OUT + '/ca-phases-rollout.png', fullPage: true });
const rude = ['Gvg Znegre', 'Fuvg Gnax'].map(s => s.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); }));
await O.fill('#cdb-nm', rude[0]);
await O.click('[data-cdb="fin"]');
check('a rude name is refused by the chat filter', await until(async () => /does not pass the chat filter/.test(await page()), 15000), (await page()).slice(0, 600));
await O.fill('#cdb-nm', 'Medium tank');
await O.focus('#cdb-nm'); await O.keyboard.press('Enter');
check('so is a name of another model of the catalogue (sent with Enter)', await until(async () => /Another of your models, or a model of the catalogue, has that name/.test(await page()), 15000), (await page()).slice(0, 600));
check('and nothing is written for them', !(await frGet(`caForces/${frUid}/des/cavalryTank`)));
await O.fill('#cdb-nm', '  Badger  ');
await O.click('[data-cdb="fin"]');
check('the nation names it: the Badger, Mk 1, held', await until(async () => /Badger Mk 1/.test(await head()) && /Your design/.test(await head()), 20000), await head());
const D = doc(await frGet(`caForces/${frUid}/des/cavalryTank`));
check('its design record: Mk 1 as drawn, with its name', !!D && D.nm === 'Badger' && D.mark === 1 && D.tier === 2 && JSON.stringify(D.sec) === '[0,0,0,0,0,0]', JSON.stringify(D));
check('the build keeps the Rollout', (await builds()).cavalryTank.fin && (await builds()).cavalryTank.fin.nm === 'Badger');
check('the page: its name, the catalogue’s beneath it, every phase and the Rollout done', /Cavalry tank · Tier II/.test(await head()) && (await O.$$('.rs-steps li.done')).length === 6
  && /Badger\s*Cavalry tank\s*Offensive · Mk 1/.test(await text(O, '[data-cdb="model"][data-m="cavalryTank"]')), await head());
await O.screenshot({ path: OUT + '/ca-phases-named.png', fullPage: true });

/* ── 8. a phone's width ── */
await O.click('[data-cdb="model"][data-m="infantryTank"]');
await until(async () => (await bureau(O)).model === 'infantryTank', 8000);
await O.setViewportSize({ width: 375, height: 812 });
await sleep(500);
const wide = () => O.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cdb, #cdb *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className && e.className.baseVal === undefined ? e.className : e.tagName).slice(0, 5); });
check('at phone width nothing of the page is wider than the screen', (await wide()).length === 0 && await O.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), JSON.stringify(await wide()));
await O.screenshot({ path: OUT + '/ca-phases-phone.png', fullPage: true });

await finish();
