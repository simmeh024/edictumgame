// Certamen in the browser, against the emulators: a whole season of seven editions. Each week one nation enters its
// design from the page (an office for Sedes Potestatis, a chosen note for Moneta), a second enters too, and a third
// votes in the anonymous gallery; then the podium, the goods, the winner's Club weeks and laurel, the achievements,
// the Hall of Champions, the calendar and the staff's page. Certamen's clock is moved by ctTest/clock (emulators only).
//   npm run test:certamen-e2e        CT_SHOTS=<folder> keeps a picture of every category's entry and gallery
import { player, open, ready, ownSave, found, register, until, check, finish, text, helpAt, nav, chatTab, clearEmulators, sleep, restListAdmin, setClaims, nationDoc, FS_HOST, PROJECT } from './lib.mjs';
import { CT, ctTimes } from '../functions/certamen-core.js';
await clearEmulators();
const doc = path => `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
const clockTo = t => fetch(doc('ctTest/clock'), { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { skew: { integerValue: String(t - Date.now()) }, ann: { integerValue: '1' } } }) });   // ann: the region chats are told
const admin = async path => { const r = await fetch(doc(path), { headers: { authorization: 'Bearer owner' } }); return r.status === 200 ? (await r.json()).fields || {} : null; };
const H = 3600000, LABEL = { sedes: 'Sedes Potestatis', scutum: 'Scutum', vexillum: 'Vexillum', scriptura: 'Scriptura', moneta: 'Moneta', persona: 'Persona', diploma: 'Diploma' };
const ct = p => p.evaluate(() => { const X = window.EDICTUM_PROBE.ct(); return { st: X.CT.st, ballot: X.CT.ballot, saved: X.CT.saved, saving: X.CT.saving }; });
const page = async p => { await nav(p, 'certamen'); await p.waitForSelector('.ct-tabs', { timeout: 15000 }); await until(async () => !!(await ct(p)).st, 15000); };
const fresh = async (p, go = true) => { await p.reload(); await ready(p); await p.waitForSelector('.layout'); await ownSave(p); if (go) await page(p); };
const drawn = (p, sel) => until(async () => p.evaluate(s => { const l = [...document.querySelectorAll(s)]; return l.length > 0 && l.every(el => !el.hasAttribute('data-ct-k') && !!el.querySelector('svg,img')); }, sel), 15000);
const shot = async (p, name) => { if (process.env.CT_SHOTS) { await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.hidden = true; }); await p.screenshot({ path: `${process.env.CT_SHOTS}/${name}.png`, fullPage: true }).catch(() => {}); } };
const openChat = async p => { if (!(await p.$('#rgc-dock:not([hidden])'))) await p.click('.rgc-btn'); await p.waitForSelector('#rgc-dock:not([hidden])'); };
const closeChat = async p => { if (await p.$('#rgc-dock:not([hidden])')) { await p.click('#rgc-dock [data-rgc="close"]'); await p.waitForSelector('#rgc-dock', { state: 'hidden' }); } };
const icons = new Set();
/* the Shop pieces a player holds, as the shop's server writes them (finery/{uid} c), past the rules */
const finery = (uid, c) => fetch(doc('finery/' + uid), { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { c: { arrayValue: { values: c.map(x => ({ stringValue: x })) } }, reg: { stringValue: '' } } }) });
const DRAGONS = { s: 'heater', d: 'plain', t: ['azure', 'or'], c: 'c-dragon', ct: 'or', su: 'dragon', sut: 'or', m: 0, on: 1 };
/* documents of the server's own, past the rules: n of them in a collection */
const seed = (col, n, fields) => Promise.all(Array.from({ length: n }, (_, i) => fetch(doc(`${col}/${('seed' + i).padEnd(20, 'x')}`), { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: fields(i) }) })));
const civic = (p, data) => p.evaluate(async d => { try { return await (await window.claude.use('civic')).request(d); } catch (e) { return { err: e.code || e.message }; } }, data);

await clockTo(ctTimes(1).open + 2 * H);
const A = await player('a'), B = await player('b'), C = await player('c'), Gp = await player('guest');
const uids = [];
for (const [p, nm] of [[A, 'Aland'], [B, 'Bland'], [C, 'Cland']]) { uids.push(await open(p)); await found(p, nm); }
await open(Gp); await found(Gp, 'Guestland');
for (const p of [A, B, C]) await register(p, { old: true });
check('Certamen sits under Abroad', /Certamen/.test(await text(A, '.side .nav-grp[data-g="abroad"]')), await text(A, '.side .nav-grp[data-g="abroad"]'));
/* the monthly flag competition has left the menu, and anyone still finding its page lands on Certamen */
check('the Flag Competition has left the menu', !/Flag Competition/.test(await text(A, '.side .nav')), await text(A, '.side .nav-grp[data-g="abroad"]'));
await A.evaluate(() => { location.hash = '#flagcomp'; });
check('an old #flagcomp address opens Certamen', await until(async () => await A.evaluate(() => G.S.view === 'certamen' && location.hash === '#certamen') && !!(await A.$('.ct-tabs')), 15000), await A.evaluate(() => location.hash));
await nav(A, 'nation');
/* a button such as an old notice draws (data-act go, data-v flagcomp) */
await A.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'go'; b.dataset.v = 'flagcomp'; document.body.append(b); b.click(); b.remove(); });
check('and so does a link to the old page', await until(async () => await A.evaluate(() => G.S.view === 'certamen' && location.hash === '#certamen') && !!(await A.$('.ct-tabs')), 15000), await A.evaluate(() => location.hash));
/* Aland has its office (the crimson edict gives it after ten decisions) */
await A.evaluate(() => { const X = window.EDICTUM_PROBE.ct(), n = X.clone(G.S.nation); n.ofc = { r: 'throne', t: Date.now(), c: 0 }; X.commit(n); X.render(); });
await page(Gp);
check('a guest is not asked for a sign-in to enter or vote', !/Registered Nations|link a sign-in/i.test(await text(Gp, '.ct-box')), await text(Gp, '.ct-box'));
check('and the server takes a guest\'s entry like any other (Guestland has no room yet)', (await civic(Gp, { op: 'ctEnter' })).err === 'ct_empty');

const plan = [...CT.CATS];
for (let e = 1; e <= 7; e++) {
  const cat = plan[e - 1], t = ctTimes(e);
  /* entries */
  await clockTo(t.open + 2 * H);
  await fresh(A);
  check(`Edition ${e}: the page opens on ${LABEL[cat]}, accepting entries`, await until(async () => (await text(A, '.ct-h')).startsWith(LABEL[cat]) && /Entries/.test(await text(A, '.ct-steps li.on')), 15000), await text(A, '.ct-title') + ' | ' + await text(A, '.ct-steps'));
  /* every region's chat is told: the category in a short line, its own icon, and a link to the page */
  if (e === 1) await nav(A, 'nation');
  await openChat(A); await chatTab(A, 'region');
  const ann = `#rgc-dock .rgc-l.ct-ann-${cat}`;
  check(`Edition ${e}: the region chat announces ${LABEL[cat]}`, await until(async () => !!(await A.$(ann)), 20000)
    && new RegExp(`^${LABEL[cat]} is open: .+[.] Entries close .+[.] Open Certamen$`).test(await text(A, ann + ' .rgc-sx')) && (await text(A, ann + ' .rgc-sh span')) === `Certamen · Edition ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][e - 1]}`,
    (await text(A, '#rgc-dock .rgc-cast:last-of-type')).slice(0, 300));
  const icon = await A.evaluate(s => document.querySelector(s + ' .ct-ann-ic svg')?.innerHTML || '', ann);
  check(`Edition ${e}: with an icon of its own`, !!icon && !icons.has(icon)); icons.add(icon);
  check(`Edition ${e}: told once`, await A.locator('#rgc-dock .rgc-l.ct-ann').count() === e);
  if (e === 1) {
    await shot(A, 'ct-0-chat');
    await A.click(ann + ' a[data-v="certamen"]');
    check('the line opens Certamen', await until(async () => !!(await A.$('#main .ct-tabs')), 15000));
  }
  if (e === 7) await shot(A, 'ct-7-chat');
  await closeChat(A);
  if (e === 1) await page(A);
  if (e === 1) check('as Season I, Week I, Edition I', /Season I · Week I · Edition I\b/.test(await text(A, '.ct-title .eyebrow')), await text(A, '.ct-title'));
  if (cat === 'moneta') { await A.selectOption('#ct-opt-moneta', '6'); await sleep(300); }
  check(`Edition ${e}: the preview draws the design as voters will see it`, await drawn(A, '.ct-prev .ct-art'), await A.evaluate(() => document.querySelector('.ct-prev')?.innerHTML.slice(0, 300)));
  if (['moneta', 'diploma', 'persona'].includes(cat)) check(`Edition ${e}: and under neutral names`, !/Aland/.test(await A.evaluate(() => document.querySelector('.ct-prev .ct-art').innerHTML)));
  await shot(A, `ct-${e}-${cat}-enter`);
  /* (once, with a reload of the state in flight: the click is never swallowed by it) */
  if (e === 3) await A.evaluate(() => { window.EDICTUM_PROBE.ct().ctLoad(true); });
  await A.click('#ct-enter');
  check(`Edition ${e}: Aland’s entry is in${e === 3 ? ', though the page was reloading its state' : ''}`, await until(async () => !!(await ct(A)).st.mine, 15000) && /Your entry is in/.test(await text(A, '.ct-in')));
  if (cat === 'moneta') check('with the note chosen', JSON.parse((await ct(A)).st.mine.d)._o === 6);
  if (cat === 'sedes') {
    await page(B);
    check('a nation with no office is asked to choose a room', /Choose a room/.test(await text(B, '.ct-box')) && await B.locator('#ct-enter').isDisabled() && await B.locator('#ct-room option').count() === 13);
    /* any office: the Boardroom, decorated for Certamen alone */
    await B.selectOption('#ct-room', 'board'); await B.click('#ct-room-deco');
    check('any of the thirteen rooms opens in Redecorate, for Certamen', await until(async () => /Redecorate for Certamen/.test(await text(B, '#ofc-st .cst-h')) && /Boardroom/.test(await text(B, '#ofc-st .ofc-of')), 20000), await text(B, '#ofc-st .cst-bar'));
    await B.click('#ofc-st [data-ofe="shuffle"]'); await B.click('#ofe-save');
    check('saved as the room for Certamen, never as an office', await until(async () => await B.evaluate(() => { const n = G.S.nation; return !!(n.cto && n.cto.r === 'board' && n.cto.d && n.cto.d.r === 'board') && !n.ofc; }), 10000), JSON.stringify(await B.evaluate(() => [G.S.nation.cto, G.S.nation.ofc])));
    await shot(B, 'ct-1-sedes-room');
    await B.click('#ofc-st [data-ofe="exit"]');
    check('back on the page, the preview is the room', await until(async () => !(await B.$('#ofc-st:not([hidden])')), 10000) && await drawn(B, '.ct-prev .ct-art') && !(await B.locator('#ct-enter').isDisabled()));
    await B.click('#ct-enter');
    check('Bland enters its Boardroom', await until(async () => { const m = (await ct(B)).st.mine; return !!m && m.o === 'ct' && JSON.parse(m.d).ofc.r === 'board'; }, 15000));
    await fresh(B);
    check('the room for Certamen is kept in the save', await B.evaluate(() => !!(G.S.nation.cto && G.S.nation.cto.r === 'board' && G.S.nation.cto.d)) && /your room for Certamen/.test(await text(B, '#ct-room')));
    check('Aland’s own office is the one it entered', JSON.parse((await ct(A)).st.mine.d).ofc.r === 'throne' && (await ct(A)).st.mine.o === 'own');
  } else {
    if (cat === 'scutum') {
      /* 20 Dec 2026: Bland's arms carry the Bestiary Pack's dragon (charge and supporters). Its save lists the pack (cz.u),
         the shop's list vouches for two pieces of it and one it does not hold, and the copy carries the two */
      await B.evaluate(a => { G.SHOP.SHOP.doc = Object.assign({}, G.SHOP.SHOP.doc || {}, { owns: { beastpack: true } }); const n = G.clone(G.S.nation); n.cz = Object.assign({}, n.cz || {}, { a }); G.commit(n); G.PG.saveSoon(); }, DRAGONS);
      check('Bland’s save lists the dragons it holds', await until(async () => (((await nationDoc(uids[1])) || {}).rec?.cz?.u || []).includes('c-dragon'), 15000));
      await finery(uids[1], ['c-dragon', 'e-griffin', 'c-nowhere']);
    }
    const r = await civic(B, { op: 'ctEnter' });
    check(`Edition ${e}: Bland enters too`, r && r.ok && r.first === false, JSON.stringify(r));
    if (cat === 'scutum') {
      const d = JSON.parse(r.d || '{}');
      check('the copy carries the Shop pieces the shop vouches for, and only those', JSON.stringify(d._sh) === JSON.stringify(['c-dragon', 'e-griffin']), JSON.stringify(d._sh));
      const a = JSON.parse((await ct(A)).st.mine.d);
      check('and Aland’s copy vouches for none (no Shop pieces held)', !a.cz || (Array.isArray(a._sh) && a._sh.length === 0), JSON.stringify(a).slice(0, 200));
    }
  }
  const entries = await restListAdmin(`certamen/${e}/entries`), mine = new Map(entries.map(x => [x.fields.u.stringValue, x.id]));
  check(`Edition ${e}: the server keeps a copy of each design`, entries.length === 2 && Object.keys(JSON.parse(entries.find(x => x.fields.u.stringValue === uids[0]).fields.d.stringValue)).length > 0);
  /* voting */
  await clockTo(t.close + 2 * H);
  await nav(C, 'nation');   /* off the page, so the reload does not open it (and see the mark) at once */
  await fresh(C, false);
  /* (the page learns the server's clock, which this test moves weeks ahead, from its first request) */
  if (e === 2) await C.evaluate(async () => { const X = window.EDICTUM_PROBE.ct(); await X.ctLoad(true); X.render(); });
  if (e === 2) check('voting marks the menu', await until(async () => /\S/.test(await text(C, '.nav [data-v="certamen"] .badge')), 15000), await text(C, '.nav [data-v="certamen"]'));
  await page(C);
  const want = 2;
  check(`Edition ${e}: the gallery opens with every entry`, await until(async () => await C.locator('.ct-gal .ct-card').count() === want, 20000) && await drawn(C, '.ct-gal .ct-art'), await text(C, '.ct-box'));
  check(`Edition ${e}: without a name`, !/Aland|Bland/.test(await text(C, '.ct-gal')) && !/Aland|Bland/.test(await C.evaluate(() => document.querySelector('.ct-gal').innerHTML)));
  if (cat === 'scutum') {
    /* Cland, in another nation's game, draws Bland's dragons from the gallery's copy */
    const gal = (await restListAdmin(`certamen/${e}/gallery`)).find(x => x.id === mine.get(uids[1]));
    const arms = gal && await C.evaluate(d => { const X = window.EDICTUM_PROBE.ct(), a = X.cz(X.ctStub(d)).a; return { c: a.c, su: a.su || '' }; }, gal.fields.d.stringValue);
    check('the gallery draws Bland’s dragons for another player', !!arms && arms.c === 'c-dragon' && arms.su === 'dragon', JSON.stringify(arms));
    const card = await C.evaluate(id => document.querySelector(`.ct-card[data-e="${id}"] .ct-art`)?.innerHTML.length || 0, mine.get(uids[1]));
    check('and its card is drawn', card > 200, String(card));
  }
  await shot(C, `ct-${e}-${cat}-vote`);
  await C.click(`.ct-card[data-e="${mine.get(uids[0])}"] [data-act="ct-vote"]`);
  check(`Edition ${e}: Cland votes for Aland’s entry`, await until(async () => { const s = await ct(C); return !s.saving && JSON.stringify(s.saved) === JSON.stringify([mine.get(uids[0])]); }, 15000));
  if (e === 2) {
    await C.click(`[data-act="ct-big"][data-e="${mine.get(uids[1])}"]`);
    check('an entry opens larger, with a report form', await drawn(C, '.ct-bigview .ct-art') && await C.locator('.ct-bigview [data-act="ct-rep-open"]').count() === 1);
    const own = await civic(A, { op: 'ctVote', v: [mine.get(uids[0])] });
    check('the server refuses a vote for one’s own entry', own.err === 'invalid-argument' || /invalid/i.test(own.err), JSON.stringify(own));
    /* 23 Dec 2026: with more than a page of entries (24) the gallery said they could not be fetched, and stopped there */
    const more = (await restListAdmin(`certamen/${e}/gallery`)).find(x => x.id === mine.get(uids[1])).fields;
    await seed(`certamen/${e}/gallery`, 60, i => ({ ...more, k: { doubleValue: (i + 0.5) / 60 } }));
    await fresh(C);
    const seen = [], order = () => C.evaluate(() => [...document.querySelectorAll('.ct-gal .ct-card')].map(x => x.dataset.e));
    for (let i = 0; i < 6; i++) {
      await until(async () => await C.evaluate(() => { const G = window.EDICTUM_PROBE.ct().CT.gal; return !!G && !G.busy && (G.rows.length > 0 || !!G.err); }), 15000);
      seen.push(await C.locator('.ct-gal .ct-card').count());
      if (!(await C.$('[data-act="ct-more"]'))) break;
      await C.click('[data-act="ct-more"]');
    }
    check('“Show more entries” brings every entry, a page at a time', JSON.stringify(seen) === '[24,48,62]' && !/could not be fetched/.test(await text(C, '.ct-box')), JSON.stringify(seen) + ' ' + (await text(C, '.ct-box')).slice(0, 400));
    const all = await order();
    check('each of them once', new Set(all).size === 62);
    const ks = new Map((await restListAdmin(`certamen/${e}/gallery`)).map(x => [x.id, x.fields.k.doubleValue])), ups = all.filter((x, i) => i && ks.get(x) > ks.get(all[i - 1])).length;
    check('in a random order, not the one they are kept in', ups > 15 && ups < 46, ups + ' of 61 go up');
    await fresh(C); await until(async () => await C.locator('.ct-gal .ct-card').count() === 24, 15000);
    check('which is the same at the next visit', JSON.stringify(await order()) === JSON.stringify(all.slice(0, 24)));
  }
}

/* the results of Edition VII: Aland first */
await clockTo(ctTimes(7).end + 2 * H);
const goods0 = await A.evaluate(() => window.EDICTUM_PROBE.ct().stockNow(G.S.nation).goods);
await fresh(A);
check('the results arrive sealed', await until(async () => /The results of Season I, Edition VII: Diploma are in/.test(await text(A, '.ct-box')), 20000), (await text(A, '.ct-box')).slice(0, 200));
await A.click('#ct-reveal');
await A.waitForSelector('.ct-podium');
check('the podium: Aland first, with its passport', await drawn(A, '.ct-podium .ct-art') && /Aland/.test(await text(A, '.ct-podium .flc-pod1')) && /1 vote/.test(await text(A, '.ct-podium .flc-pod1')), await text(A, '.ct-podium'));
check('Bland, without a vote, has no place', !/Bland/.test(await text(A, '.ct-podium')));
await shot(A, 'ct-8-podium');
/* the hall behind the podium: 48 at a time, though most entries share the same number of votes (none) */
const last = (await restListAdmin('certamen/7/hall')).find(x => x.fields.u.stringValue === uids[1]).fields;
await seed('certamen/7/hall', 60, i => ({ ...last, u: { stringValue: 'seed' + i }, nm: { stringValue: 'Seedland ' + i } }));
await nav(A, 'nation'); await page(A);
await until(async () => await A.locator('.ct-hall .ct-card').count() >= 48, 15000);
await A.evaluate(() => { document.querySelector('.flc-all').open = true; });
const hall1 = await A.locator('.ct-hall .ct-card').count();
await A.evaluate(() => document.querySelector('[data-act="ct-hall-more"]')?.click());
check('“Every entry” goes on past its first 48', hall1 === 48 && await until(async () => await A.locator('.ct-hall .ct-card').count() === 62, 15000), hall1 + ' then ' + await A.locator('.ct-hall .ct-card').count());
check('each first place is added to the nation’s record once, with its goods', await until(async () => await A.evaluate(() => [1, 2, 3, 4, 5, 6, 7].every(e => (G.S.nation.ctp || []).includes(e + '/1'))), 15000) && (await A.evaluate(() => window.EDICTUM_PROBE.ct().stockNow(G.S.nation).goods)) >= Math.min(399.5, goods0 + 290)
  && await A.evaluate(() => (G.S.nation.log || []).some(l => l.k === 'ctwin')), JSON.stringify(await A.evaluate(() => [G.S.nation.ctp, window.EDICTUM_PROBE.ct().stockNow(G.S.nation).goods])) + ' from ' + goods0);
const won = await admin('shopPrize/' + uids[0]);
check('and seven weeks of the Chancery Club, by the server', won && Object.keys(won.d7.mapValue.fields).length === 7, JSON.stringify(won));
check('nobody else is given any', (await admin('shopPrize/' + uids[1])) === null);
const ach = await A.evaluate(() => Object.keys(G.S.nation.ach || {}).filter(k => k.startsWith('ct-')).sort());
check('Aland’s achievements: entered, first in, all seven arts, laurels', ['ct-arts', 'ct-enter', 'ct-first', 'ct-podium', 'ct-podium5', 'ct-win', 'ct-win3'].every(k => ach.includes(k)), JSON.stringify(ach));
await fresh(C);
check('Cland’s achievement for voting', await until(async () => await C.evaluate(() => !!(G.S.nation.ach || {})['ct-vote'] && (G.S.nation.ctv || []).length === 7)), JSON.stringify(await C.evaluate(() => [G.S.nation.ctv, G.S.nation.tly && G.S.nation.tly.ctvote])));
await nav(A, 'nation');
check('the winner wears the laurel on its nation page', await until(async () => await A.locator('.hero .ct-lau').count() === 1), (await text(A, '.hero')).slice(0, 200));
await nav(B, 'nation');
check('the others do not', await B.locator('.hero .ct-lau').count() === 0);
await page(A); await A.click('#ct-tab-hall');
check('the Hall of Champions hangs every podium', await until(async () => await A.locator('.flc-month').count() === 7, 20000), await text(A, '.ct-box'));
await shot(A, 'ct-9-hall');
await A.click('#ct-tab-cal');
check('the calendar shows this season and the next', await A.locator('.ct-cal').count() === 2 && /Season II/.test(await text(A, '.ct-box')) && await A.locator('.ct-cal tbody tr').count() === 14, await text(A, '.ct-box'));

/* the next edition opens at noon */
await clockTo(ctTimes(8).open + 2 * H);
await fresh(B);
check('Season II opens on its own', await until(async () => /Season II · Week I · Edition VIII/.test(await text(B, '.ct-title .eyebrow')), 15000), await text(B, '.ct-title'));

/* the staff's page */
await setClaims(uids[2], { admin: true }); await C.reload(); await ready(C); await C.waitForSelector('.layout');
await C.click('.side-who .adm-pill'); await C.click('.adm-nav [data-v="admin-certamen"]');
await C.selectOption('#cta-ed', '7');
check('the staff see an edition’s entries with their nations and votes', await until(async () => await C.locator('.cta-tbl tbody tr').count() === 2 && /Aland/.test(await text(C, '.adm-main')), 20000), (await text(C, '.adm-main')).slice(0, 300));
check('and the plan of the seasons', /The plan of the seasons/.test(await text(C, '.adm-main')));
await shot(C, 'ct-10-staff');
await setClaims(uids[2], {});

await helpAt(A, 'certamen');
check('How to play explains Certamen', /Certamen/.test(await text(A, '#help-certamen')) && /300 goods/.test(await text(A, '#help-certamen')));
await finish();
