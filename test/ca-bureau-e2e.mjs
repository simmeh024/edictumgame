// The Design Bureau (#812; docs/ca-bureau.md), in a real game page on the emulators:
//   - an admin's own test nation in the Forbidden Reach finds the Design Bureau in its menu, after the Research Lab's
//     place, and opens it: the page and its catalogue arrive as two lazy pages, and the nation's design records are
//     and its builds of new models followed (ca.designs, ca.design-builds) while it is open;
//   - the Tank Design Office first, laid out like the Research Lab: the Landship's drawing, its blueprint at Mk 1, its
//     five phases drawn and the Rollout, and six sections as drawn; then the Small Arms Design Office (the Bolt-action
//     rifle) from its tab and by keyboard, each with its address (#designbureau, #designbureau/arms), which also opens
//     it from the start;
//   - a model not designed yet (the Submachine gun), its phases still to come;
//   - a design record the server writes (here the test, in the Reach's own database) shows at once: Landship Mk 4, its
//     levels in the pips;
//   - leaving the page stops following the records; in the dark theme, and at phone width with nothing wider than the
//     screen.
// That nothing of it shows in a real region while ca1 is off is the suite ca-dark's; the page's drawing in every case is
// test/ca-bureau.test.mjs's.
//   npm run test:ca-bureau
import { readFileSync } from 'node:fs';
import { player, open, ready, found, until, check, finish, setClaims, text, clearEmulators, sleep, OUT, FS_HOST, PROJECT } from './lib.mjs';
import { OUT as WALL } from '../tools/forbidden-rules.mjs';

const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const FR = 'forbidden';
await clearEmulators();
await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden/documents`, { method: 'DELETE' });
const wall = await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/forbidden:securityRules`, {
  method: 'PUT', headers: OWNER, body: JSON.stringify({ rules: { files: [{ name: WALL, content: readFileSync(new URL('../' + WALL, import.meta.url), 'utf8') }] } }),
});
check('the Reach’s wall is on the emulator’s database forbidden', wall.status === 200, String(wall.status));

const view = p => p.evaluate(() => G.S.view);
const reg = p => p.evaluate(() => G.WAKE().REG.id);
const who = p => p.evaluate(() => ({ uid: G.S.uid, nation: G.S.nation && G.S.nation.name, role: G.S.frRole === true }));
const goTo = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v);
const bureau = p => p.evaluate(() => { const B = window.EDICTUM_PROBE.caBureau, el = document.getElementById('cdb'), pane = el && el.querySelector('.cdb-pane');
  return { on: B.cdbOn(), tab: B.CDB.tab, reads: B.CDB.reads, off: B.CDB.off.length, des: B.CDB.des && Object.keys(B.CDB.des), err: B.CDB.err, drawn: !!el,
    office: pane && pane.dataset.office, model: pane && pane.dataset.model, hash: location.hash }; });
const lazyFiles = p => p.evaluate(() => [...document.scripts].map(s => (/\/assets\/lazy-(cabureau|cabureaucore|cakit)\.[0-9a-f]{10}\.js$/.exec(s.src) || [])[1]).filter(Boolean).sort());
async function press(p, sel) {
  for (let i = 0; i < 2; i++) {
    const load = p.waitForEvent('load', { timeout: 25000 }).then(() => true, () => false);
    await p.click(sel);
    if (await load) return true;
  }
  return false;
}

/* ── 1. an admin's own test nation in the Reach ── */
const O = await player('owner');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true, dc: 'e2e-owner', dcn: 'Owner' }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => G.S.isOwner === true), 15000);
check('in a real region, no Design Bureau in the menu', !(await O.$('.nav [data-act="go"][data-v="designbureau"]')) && !(await O.evaluate(() => window.EDICTUM_PROBE.caBureau.cdbOn())));
const role = await O.evaluate(uid => window.claude.use('admin').then(a => a.request({ op: 'setFr', uid, on: true })), uidO);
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

/* ── 2. the menu entry, and the page from it ── */
check('the menu has the Design Bureau, in Your nation', await until(async () => !!(await O.$('.nav [data-act="go"][data-v="designbureau"]')), 15000)
  && await O.evaluate(() => { const b = document.querySelector('.nav [data-act="go"][data-v="designbureau"]'); return /Design Bureau/.test(b.textContent) && !!b.querySelector('svg'); }));
check('nothing of the page is fetched before it is opened', (await lazyFiles(O)).length === 0 && (await bureau(O)).reads === 0, JSON.stringify(await lazyFiles(O)));
await O.evaluate(() => document.querySelector('.nav [data-act="go"][data-v="designbureau"]').click());
check('it opens the page: its lazy pages arrive and the Tank Design Office is drawn', await until(async () => { const b = await bureau(O); return b.drawn && b.office === 'tanks'; }, 20000)
  && await until(async () => (await lazyFiles(O)).join() === 'cabureau,cabureaucore,cakit', 15000), JSON.stringify([await bureau(O), await lazyFiles(O)]));
check('at its address, #designbureau', (await bureau(O)).hash === '#designbureau', (await bureau(O)).hash);
check('the nation’s design records are followed while it is open, by name', await until(async () => { const b = await bureau(O); return b.reads >= 2 && b.off === 2 && Array.isArray(b.des) && b.des.length === 0 && !b.err; }, 15000)
  && await O.evaluate(() => ['ca.designs', 'ca.design-builds'].every(n => window.__edictum.listeners().list.some(l => l.name === n))), JSON.stringify(await bureau(O)));
const head = () => text(O, '.cdb-head'), page = () => text(O, '#cdb');
check('the Landship: its drawing, its blueprint at Mk 1, the progress under it',
  /Tank Design Office · Tier I · Balanced/.test(await head()) && /Landship Mk 1/.test(await head()) && /Blueprint/.test(await head()) && /0 of 30 levels · Mk 1 of 31/.test(await head())
  && await O.$eval('.cdb-fig svg', s => s.getAttribute('aria-label')) === 'Landship, Mk 1: 5 of 5 phases drawn', await head());
check('the progress bars are drawn, under the drawing and under the phases', await O.evaluate(() => [...document.querySelectorAll('#cdb .bar')].map(b => b.getBoundingClientRect().height).join()) === '10,10',
  await O.evaluate(() => [...document.querySelectorAll('#cdb .bar')].map(b => b.getBoundingClientRect().height).join()));
check('its five phases drawn and the Rollout, as the Research Lab’s stages', (await O.$$('.rs-steps li.done')).length === 6 && /Turret, cannon and crew[\s\S]*Rollout/.test(await text(O, '.rs-steps')) && /All 5 phases drawn/.test(await page()));
check('the Landship painted, from its kit of parts, and a small drawing on every model’s card', await until(() => O.evaluate(() => document.querySelectorAll('.cdb-fig .cak-pt .cak-p.done').length > 8 && document.querySelectorAll('.cdb-model .cdb-th').length === 6 && document.querySelectorAll('.cdb-model .cdb-th.cak-pt').length === 1), 15000));
/* a card's picture is kept once, beside the shades, and pointed at: it must really be there */
const small = await O.evaluate(() => [...document.querySelectorAll('.cdb-model .cdb-th use')].map(u => { const g = document.querySelector('#cak-defs ' + u.getAttribute('href')), b = u.getBBox(); return [g ? g.getAttribute('class') : '', g ? g.querySelectorAll('path').length > 50 : false, b.width > 100 && b.height > 60].join(); }));
check('the six small drawings: one painted, five blueprints, each really drawn', small.length === 6 && small[0] === 'cak cak-pt,true,true' && small.slice(1).every(x => x === 'cak cak-bp,true,true'), JSON.stringify(small));
/* every model of both kits as the browser draws it, as drawn and at gold: inside the sheet, no part empty */
const drawn = await O.evaluate(() => { const K = window.EdictumLazy.cakit({}), bad = [], box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;width:320px'; document.body.append(box); let n = 0;
  for (const id of [...Object.keys(K.TANKS), ...Object.keys(K.ARMS)]) for (const lv of [0, 1, 2, 3, 4, 5]) { box.innerHTML = `<svg class="cak cak-pt" viewBox="0 0 320 200" width="320" height="200">${K.model(id, { sec: Array(6).fill(lv) })}</svg>`; n++;
    for (const g of box.querySelectorAll('.cak-p')) { const b = g.getBBox(); if (!(b.width > 1 && b.height > 1) || b.x < 6 || b.y < 26 || b.x + b.width > 314 || b.y + b.height > 178) bad.push([id, lv, g.dataset.k, Math.round(b.x), Math.round(b.y), Math.round(b.x + b.width), Math.round(b.y + b.height)].join(' ')); } }
  box.remove(); return { n, bad }; });
check('all twelve models at all six levels stay inside their sheet, and no part is empty', drawn.n === 72 && drawn.bad.length === 0, JSON.stringify(drawn));
/* the movement, and none of it for a player who asked for less */
const anim = () => O.evaluate(() => { const K = window.EdictumLazy.cakit({}), box = document.createElement('div'); document.body.append(box);
  const z = [0, 0, 0, 0, 0, 0], run = o => { box.innerHTML = `<svg class="cak cak-${o.held ? 'pt' : 'bp'}">${K.model('mediumTank', o)}</svg>`; return [...box.querySelectorAll('.in, .in *, .out')].filter(e => getComputedStyle(e).animationName !== 'none').length; };
  const r = [run({ sec: [0, 1, 0, 0, 0, 0], held: true, was: { sec: z, done: 5, held: true } }), run({ sec: z, done: 2, held: false, was: { sec: z, done: 1, held: false } })]; box.remove(); return r; });
const mv = await anim();
await O.evaluate(() => document.documentElement.setAttribute('data-motion', 'reduce')); const calm = await anim(); await O.evaluate(() => document.documentElement.removeAttribute('data-motion'));
await O.emulateMedia({ reducedMotion: 'reduce' }); const calm2 = await anim(); await O.emulateMedia({ reducedMotion: 'no-preference' });
check('an upgrade and a phase move, and neither with reduced motion', mv.every(x => x > 0) && calm.join() === '0,0' && calm2.join() === '0,0', JSON.stringify([mv, calm, calm2]));
check('its six sections, as drawn', (await O.$$('.cdb-sec')).length === 6 && (await O.$$('.cdb-pip.l1')).length === 0 && /Cockpit[\s\S]*Self-defence/.test(await text(O, '.cdb-secs')));
check('the models by tier: the Landship held, the tiers II and III not designed yet', (await O.$$('.cdb-model')).length === 6 && (await O.$$('.cdb-model.later')).length === 5);
check('no element of the page outside ca1 (the gate’s marker)', await O.evaluate(() => { const el = document.getElementById('cdb'); return el.getAttribute('data-ca') === 'ca1'; }));
await O.locator('#cdb').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/ca-bureau-tanks.png', fullPage: true });

/* ── 3. the Small Arms Design Office: its tab, its address, by keyboard ── */
await O.click('[data-cdb="tab"][data-v="arms"]');
check('its tab opens the Small Arms Design Office: the Bolt-action rifle, Mk 1', await until(async () => (await bureau(O)).office === 'arms', 8000)
  && /Bolt-action rifle Mk 1/.test(await head()) && /Barrel[\s\S]*Magazine[\s\S]*Test firing/.test(await text(O, '.rs-steps')), await head());
check('at #designbureau/arms', (await bureau(O)).hash === '#designbureau/arms', (await bureau(O)).hash);
check('the tab is selected', await O.$eval('#cdb-tab-arms', b => b.getAttribute('aria-selected')) === 'true' && await O.$eval('#cdb-tab-tanks', b => b.getAttribute('aria-selected')) === 'false');
await O.screenshot({ path: OUT + '/ca-bureau-arms.png', fullPage: true });
await O.focus('#cdb-tab-arms'); await O.keyboard.press('ArrowLeft');
check('the arrow keys move between the offices, and the focus with them', await until(async () => (await bureau(O)).office === 'tanks', 5000)
  && await O.evaluate(() => document.activeElement && document.activeElement.id) === 'cdb-tab-tanks');
await O.keyboard.press('End');
check('End goes to the last office', await until(async () => (await bureau(O)).office === 'arms', 5000));

/* ── 4. a model not designed yet ── */
await O.click('[data-cdb="model"][data-m="subMachineGun"]');
check('the Submachine gun: not designed yet, its phases still to come', await until(async () => (await bureau(O)).model === 'subMachineGun', 5000)
  && /Not designed yet/.test(await head()) && /It is built in 5 design phases, each paid in materials, and the test firing names it/.test(await head())
  && (await O.$$('.rs-steps li.done')).length === 0 && (await O.$$('.cdb-fig .cak-bp .cak-p.done')).length === 0
  && await O.evaluate(() => [...new Set([...document.querySelectorAll('.cdb-fig .cak-p.todo')].map(g => g.dataset.p))].sort().join('')) === '01234', await head());

/* ── 5. a design record arrives (the server writes them; here the test, in the Reach's own database) ── */
const ints = a => ({ arrayValue: { values: a.map(x => ({ integerValue: String(x) })) } });
const mk = (sb, sec) => ({ mapValue: { fields: { sb: { doubleValue: sb }, sec: ints(sec) } } });
const rec = { ws: { stringValue: 'tanks' }, br: { stringValue: 'tanks' }, tier: { integerValue: '1' }, m: { stringValue: 'landship' }, sec: ints([2, 0, 0, 0, 0, 1]), mark: { integerValue: '4' },
  mk: { mapValue: { fields: { 1: mk(0, [0, 0, 0, 0, 0, 0]), 2: mk(0.01, [1, 0, 0, 0, 0, 0]), 3: mk(0.02, [2, 0, 0, 0, 0, 0]), 4: mk(0.02, [2, 0, 0, 0, 0, 1]) } } },
  v: { integerValue: '1' }, t: { integerValue: String(Date.now()) }, reg: { stringValue: FR } };
await O.click('[data-cdb="tab"][data-v="tanks"]');
const put = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${FR}/documents/caForces/${frUid}/des/landship`, { method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: rec }) });
check('a design record of the Landship, Mk 4, in the Reach’s database', put.status === 200, String(put.status));
check('the open page shows it at once: Landship Mk 4, its design, 3 of 30 levels', await until(async () => /Landship Mk 4/.test(await head()), 15000)
  && /Your design/.test(await head()) && /3 of 30 levels · Mk 4 of 31/.test(await head()), await head());
/* the drawing shows it too (#817): the tracks and the smoke launchers came with the record, and nothing else moved */
check('the drawing changes with it: the tracks and the self-defence move, and only those', await O.evaluate(() => [...document.querySelectorAll('.cdb-fig .cak-pt .cak-p.in')].map(g => g.dataset.k).join()) === 'far,track,wheels,shield',
  await O.evaluate(() => [...document.querySelectorAll('.cdb-fig .cak-p.in')].map(g => g.dataset.k).join()));
check('its levels in the pips: Tracks and wheels at II, green; self-defence at I, grey', await O.$eval('.cdb-sec[data-sec="0"] .cdb-pips', e => e.getAttribute('aria-label')) === 'Tracks and wheels: level 2 of 5, green'
  && (await O.$$('.cdb-sec[data-sec="0"] .cdb-pip.l1, .cdb-sec[data-sec="0"] .cdb-pip.l2')).length === 2 && /Level I · Grey/.test(await text(O, '.cdb-sec[data-sec="5"]')));
await O.screenshot({ path: OUT + '/ca-bureau-record.png', fullPage: true });

/* ── 6. leaving stops the records; the address opens the office from the start ── */
await O.evaluate(() => document.querySelector('.nav [data-act="go"][data-v="nation"]').click());
check('leaving the page stops following the records', await until(async () => { const b = await bureau(O); return b.off === 0 && b.des === null; }, 8000), JSON.stringify(await bureau(O)));
await goTo(O, 'designbureau/arms');
check('#designbureau/arms opens the Small Arms Design Office', await until(async () => (await view(O)) === 'designbureau' && (await bureau(O)).office === 'arms', 10000), JSON.stringify(await bureau(O)));
await O.reload(); await ready(O);
check('and so it does from the start of a page', await until(async () => (await view(O)) === 'designbureau' && (await bureau(O)).office === 'arms' && /Bolt-action rifle/.test(await head()), 30000), JSON.stringify(await bureau(O)));

/* ── 7. the dark theme, and a phone's width ── */
await O.click('[data-cdb="tab"][data-v="tanks"]');
await until(async () => /Landship Mk 4/.test(await head()), 15000);
await O.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
await sleep(300);
await O.screenshot({ path: OUT + '/ca-bureau-dark.png', fullPage: true });
await O.evaluate(() => document.documentElement.removeAttribute('data-theme'));
await O.setViewportSize({ width: 375, height: 812 });
await sleep(500);
const wide = () => O.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#cdb, #cdb *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; }).map(e => e.className && e.className.baseVal === undefined ? e.className : e.tagName).slice(0, 5); });
check('at phone width nothing of the page is wider than the screen', (await wide()).length === 0 && await O.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), JSON.stringify(await wide()));
check('the drawing above its words, one column', await O.evaluate(() => { const f = document.querySelector('.cdb-fig').getBoundingClientRect(), t = document.querySelector('.cdb-head > div:last-child').getBoundingClientRect(); return t.top >= f.bottom - 1; }));
await O.screenshot({ path: OUT + '/ca-bureau-phone.png', fullPage: true });

await finish();
