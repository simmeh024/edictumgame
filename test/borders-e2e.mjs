// Border agreements (emulators): two Registered Nations of one region. One draws a border on the map (the Treaties tab's
// "Draw the border on the map", the painter, a fair split, a buffer, a sea hex) and sends it; the other draws it again
// and sends it back (a counter-proposal); the first accepts, so it is in force: on both Treaties tabs, the map's key, the
// Assembly's register and as a card in the region chat. A hex swap is offered and accepted, and each side cedes its own
// hex. Then a claim on the other's side asks first and, claimed anyway, breaks the agreement, costing goodwill. Last, a
// second proposal is found from the Diplomacy page's waiting list and declined, and its sender is told.
import { OUT, PROJECT, check, finish, until, player, open, found, nav, text, register, establish, clearEmulators, restListAdmin, errors, dpTab } from './lib.mjs';
await clearEmulators();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = await player('bd-a', { vp: { width: 1280, height: 900 } }), B = await player('bd-b', { vp: { width: 1280, height: 900 } });
const ua = await open(A); await found(A, 'Westerlund'); await establish(A);
const ub = await open(B); await found(B, 'Easterlund'); await establish(B);
await register(A, { old: true }); await register(B, { old: true });
check('both nations are in one region', await until(async () => await A.evaluate(ub => !!G.S.world[ub], ub) && await B.evaluate(ua => !!G.S.world[ua], ua), 20000));
const field = (doc, k) => doc?.fields?.[k];
const borders = async () => {
  const r = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${PROJECT}/databases/(default)/documents/borders`, { headers: { authorization: 'Bearer owner' } });
  return ((await r.json()).documents || []);
};
const one = async () => (await borders())[0] || null;
const stOf = async () => field(await one(), 'st')?.stringValue || '';

// drawing: the Treaties tab opens the painter on the map
const openTreaties = async p => { await nav(p, 'diplomacy'); await dpTab(p, 'treaties'); await sleep(200); };
await openTreaties(A);
check('the Treaties tab has a Border agreements section', await until(async () => /Border agreements/.test(await text(A, '.bd-sec')), 10000));
await A.click(`input[name="bd-pick"][value="${ub}"]`);
await until(async () => !!await A.$('[data-act="bd-draw"]:not([disabled])'), 5000);
await A.click('[data-act="bd-draw"]');
check('the map opens with the painter', await until(async () => /Draw the border with Easterlund/.test(await text(A, '.bd-ed')), 10000));
/* whether there is free land both can reach depends on where the two were placed: the button gives what the split finds.
   The split can also find land on one side only, each free hex going to the nation nearer it (on CI, 21 Nov 2026, it did
   and the test, expecting "no free land", failed): that land is shared out to that side, with no message. */
const canShare = await until(async () => await A.evaluate(ub => { const F = G.BDX().bdFair([G.S.uid, ub]); return !!F && Object.values(F.s).every(x => x.length > 0); }, ub), 15000);
const split = await A.evaluate(() => { const D = G.BDX().draft(), F = G.BDX().bdFair(D.p); return F ? D.p.map(id => F.s[id].length).concat(F.buf.length) : null; });
await A.evaluate(() => document.querySelector('[data-act="bd-fair"]').click()); await sleep(300);
const fair = await A.evaluate(() => { const D = G.BDX().draft(); return D.p.map(id => D.s[id].size).concat(D.buf.size); });
const said = await text(A, '.bd-ed');
if (canShare) check('a fair split shares out the land between the two', fair[0] > 0 && fair[1] > 0, JSON.stringify(fair));
else if (split && split.some(x => x > 0)) check('with free land near one of them only, the fair split shares out what it finds', fair.some(x => x > 0) && split.every((x, k) => x > 0 || fair[k] === 0), JSON.stringify({ split, fair }));
else check('with no free land between them, the fair split says so', /No free land lies between you/.test(said), JSON.stringify({ split, fair, said: said.slice(0, 200) }));
await A.screenshot({ path: OUT + '/borders-fair.png' });
await A.evaluate(() => document.querySelector('[data-act="bd-clear"]').click());
const frontA = await A.evaluate(() => G.BDX().frontier().slice(0, 1));
const mine = await A.evaluate(ua => G.BDX().free(ua, 6), ua), theirs = await A.evaluate(ub => G.BDX().free(ub, 6), ub), sea = await A.evaluate(ua => G.BDX().water(ua), ua);
const theirsAll = [...new Set([...theirs, ...frontA])].filter(c => !mine.includes(c) || frontA.includes(c));
const mineOnly = mine.filter(c => !theirsAll.includes(c));
await A.evaluate(({ mineOnly, theirsAll, sea, ua, ub }) => {
  const X = G.BDX(); for (const c of mineOnly) X.paint(c, ua); for (const c of theirsAll) X.paint(c, ub); if (sea >= 0) X.paint(sea, ua);
  X.paint(mineOnly[mineOnly.length - 1], 'buf');
}, { mineOnly, theirsAll, sea, ua, ub });
check('the painter counts each side and the buffer', await until(async () => /hexes painted/.test(await text(A, '.bd-ed')), 4000) && await A.evaluate(() => { const D = G.BDX().draft(); return D.buf.size === 1 && D.p.every(id => D.s[id].size > 0); }));
await A.screenshot({ path: OUT + '/borders-painter.png' });
await A.click('[data-act="bd-send"]');
check('sent: the proposal is on the server, accepted by its sender only', await until(async () => await stOf() === 'offered', 10000)
  && (field(await one(), 'acc')?.arrayValue?.values || []).length === 1);

// a counter-proposal
await openTreaties(B);
check('the other side sees it waiting, with a drawing', await until(async () => /With Westerlund/.test(await text(B, '.bd-sec')) && !!await B.$('.bd-sec .bd-mini svg'), 10000));
await B.click('.bd-sec [data-act="bd-redraw"]');
check('drawing it again opens the painter on its version', await until(async () => /counter-proposal/.test(await text(B, '.bd-ed')), 10000));
const extra = await B.evaluate(ub => G.BDX().free(ub, 12).filter(c => { const D = G.BDX().draft(); return !D.p.some(id => D.s[id].has(c)) && !D.buf.has(c); })[0], ub);
await B.evaluate(({ extra, ub }) => G.BDX().paint(extra, ub), { extra, ub });
await B.click('[data-act="bd-send"]');
check('sent back: version 2, accepted by its sender only', await until(async () => field(await one(), 'v')?.integerValue === '2' && (field(await one(), 'acc')?.arrayValue?.values || []).map(x => x.stringValue).join() === ub, 10000));
await openTreaties(A);
check('the first side sees the new version', await until(async () => /Version 2, drawn by Easterlund/.test(await text(A, '.bd-sec')), 10000));
await A.click('.bd-sec [data-act="bd-yes"]');
check('accepted by all: in force', await until(async () => await stOf() === 'active', 10000));
await openTreaties(B);
check('both Treaties tabs say so', await until(async () => /In force since/.test(await text(A, '.bd-sec')), 10000) && await until(async () => /In force since/.test(await text(B, '.bd-sec')), 10000));

// on the map, in the register, in the chat
await nav(A, 'map');
check('the map key can show agreed borders', await until(async () => !!await A.$('input[data-mp-opt="borders"]'), 8000));
check('its hexes are indexed for the map and the claim check', await A.evaluate(({ ub, c }) => G.BDX().bdBars(c, G.S.uid).some(x => x.side === ub), { ub, c: theirsAll[0] }));
await A.screenshot({ path: OUT + '/borders-map.png' });
await nav(A, 'assembly');
check('the Assembly keeps a register of borders', await until(async () => /Register of borders/.test(await text(A, '.bd-reg')), 15000));
await openTreaties(A);
await A.click('.bd-sec [data-act="bd-chat"]');
const reg = await A.evaluate(() => G.S.nation.reg);
const cards = async () => (await restListAdmin('rchat/' + reg + '/chat')).filter(d => d.fields?.cd?.mapValue?.fields?.k?.stringValue === 'border').length;
check('posted in the region chat as a card', await until(async () => await cards() > 0, 15000));

// a swap: a hex of each. A gives one that does not border the hex it claims across the line below (frontA[0]): the
// lowest of its hexes often does, and given away it could take that hex out of A's reach, so the claim was refused and
// never broke the agreement (CI, 21 Nov 2026, when no other hex of A's bordered it)
const giveA = await A.evaluate(([ua, c]) => { const M = G.MAP, h = G.BDX().held(ua), nb = x => { const o = []; for (let d = 0; d < 6; d++) { const j = M.nbr[x * 6 + d]; if (j >= 0) o.push(j); } return o; }; return h.find(x => !nb(x).includes(c)) ?? h[0]; }, [ua, frontA[0]]);
const takeB = (await A.evaluate(ub => G.BDX().held(ub), ub))[0];
if (giveA != null && takeB != null) {
  await nav(A, 'map');
  await A.evaluate(({ giveA, takeB, ub }) => { const X = G.BDX(); X.BD.sw = { give: giveA, take: takeB, to: ub }; X.ui(); }, { giveA, takeB, ub });
  check('the swap waits to be offered', await until(async () => /Swap hexes/.test(await text(A, '.bd-ed')), 8000));
  await A.click('[data-act="bd-sw-send"]');
  check('offered: on the agreement', await until(async () => (field(await one(), 'sw')?.arrayValue?.values || []).length === 1, 10000));
  await openTreaties(B);
  await until(async () => !!await B.$('[data-act="bd-sw-yes"]'), 10000);
  await B.click('[data-act="bd-sw-yes"]');
  check('accepted: each side cedes its own hex', await until(async () => await A.evaluate(({ giveA, ub }) => (G.S.nation.bx || []).some(e => e.c === giveA && e.to === ub), { giveA, ub })
    && await B.evaluate(({ takeB, ua }) => (G.S.nation.bx || []).some(e => e.c === takeB && e.to === ua), { takeB, ua }), 20000));
} else check('both nations hold a hex to swap', false, JSON.stringify({ giveA, takeB }));

// a claim past the line: asked first, then breaking it
const cross = theirsAll.find(c => frontA.includes(c)), onFront = cross != null && (await A.evaluate(() => G.BDX().frontier())).includes(cross);
if (cross != null && onFront && await A.evaluate(() => G.BDX().credits()) > 0) {
  await nav(A, 'map');
  const did = await A.evaluate(c => G.BDX().claim([c]), cross);
  const asked = await until(async () => /crosses an agreed border/.test(await text(A, '.bd-ask')), 8000) === true;
  /* it failed once on CI (24 December 2026) and said nothing of why, so it now says what the page knew of the agreement */
  check('a claim on their side asks first', asked, asked ? '' : JSON.stringify(await A.evaluate(([c, did]) => { const X = G.BDX(), me = G.S.uid; return { did, view: G.S.view, panel: !!document.getElementById('map-panel'), asks: X.BD.ask ? X.BD.ask.cells : null, bars: X.bdBars(c, me).map(x => x.side), list: X.bdList(me).map(B => [B.st, B.v, B.exp, B.f, B.p.map(id => [id, B.s[id].includes(c)])]), docs: X.BD.docs.size, founded: G.S.nation.founded, claimed: (G.S.nation.claims || []).some(x => x.c === c), msg: G.S.mapMsg || '' }; }, [cross, did])));
  await A.screenshot({ path: OUT + '/borders-ask.png' });
  const gw0 = await A.evaluate(ub => (G.S.nation.gw || {})[ub] || 0, ub);
  /* by the element: the panel can lay itself out again under the pointer, onto the button beside it */
  await A.evaluate(() => document.querySelector('[data-act="bd-claim-anyway"]')?.click());
  check('claimed anyway, the agreement is broken by it', await until(async () => await stOf() === 'broken' && field(await one(), 'by')?.stringValue === ua, 15000), await A.evaluate(() => G.S.mapMsg || ''));
  check('and goodwill with the other side is lost', await until(async () => await A.evaluate(ub => (G.S.nation.gw || {})[ub] || 0, ub) <= gw0 - 10, 8000));
} else check('a frontier hex on their side, and a credit to claim it', false, JSON.stringify({ cross, onFront, credits: await A.evaluate(() => G.BDX().credits()) }));
// a second proposal (23 Nov 2026: a player asked whether border proposals had been removed, as neither side could find
// one still waiting). The server keeps the map it was drawn on and refuses a page on an older one; the other side finds
// it in the Diplomacy page's waiting list, counted on the Treaties tab, and "See it" lands on its card; declined, it is
// kept as void and its sender is told.
await openTreaties(A);
await A.click(`input[name="bd-pick"][value="${ub}"]`);
await until(async () => !!await A.$('[data-act="bd-draw"]:not([disabled])'), 5000);
await A.click('[data-act="bd-draw"]');
await until(async () => /Draw the border with Easterlund/.test(await text(A, '.bd-ed')), 10000);
const two = await A.evaluate(([ua, ub]) => { const X = G.BDX(), a = X.free(ua, 3), b = X.free(ub, 8).filter(c => !a.includes(c)); return { a: a.slice(0, 2), b: b.slice(0, 2) }; }, [ua, ub]);
const shape = { p: [ua, ub], s: { [ua]: two.a.slice(0, 1), [ub]: two.b.slice(0, 1) }, buf: [], dur: 30 };
const errOf = d => A.evaluate(async d => { try { await G.BDX().ask('bdOffer', d); return 'accepted'; } catch (e) { return String((e && e.message) || e); } }, d);
check('a page on an older map than the nations is refused', /older map/.test(await errOf({ ...shape, mv: 1 })));
check('a page that sends no map is told to reload', /Reload the page/.test(await errOf(shape)));
await A.evaluate(({ two, ua, ub }) => { const X = G.BDX(); for (const c of two.a) X.paint(c, ua); for (const c of two.b) X.paint(c, ub); }, { two, ua, ub });
await A.click('[data-act="bd-send"]');
const offered = async () => (await borders()).find(d => field(d, 'st')?.stringValue === 'offered');
check('sent, with the map it was drawn on', await until(async () => !!await offered(), 10000) && Number(field(await offered(), 'cv')?.integerValue) === await A.evaluate(() => G.S.nation.loc.m));
const bid = ((await offered())?.name || '').split('/').pop();
/* the bell's notices about it, as the page shows them */
const bellNotes = async (p, id) => {
  if (!await p.$('.notif-pop')) await p.click('.bell');
  await until(async () => !!await p.$('.notif-pop'), 5000);
  const out = await p.evaluate(id => [...document.querySelectorAll('.notif-pop .nt')].filter(b => b.dataset.dl === 'bd:' + id).map(b => b.textContent.replace(/\s+/g, ' ').trim()), id);
  await p.click('.bell'); await until(async () => !await p.$('.notif-pop'), 5000);
  return out;
};
await nav(B, 'diplomacy');
check('the other side finds it in what waits on the Diplomacy page', await until(async () => /Westerlund proposes a border agreement/.test(await text(B, '.dp-wait')), 10000), await text(B, '.dp-wait'));
check('and counted on the Treaties tab', await until(async () => await text(B, '#dp-tab-treaties .gv-tab-n') === '1', 5000), await text(B, '#dp-tab-treaties'));
check('the bell links to it', await until(async () => (await bellNotes(B, bid)).some(x => /Westerlund proposes a border agreement/.test(x)), 8000));
await B.click(`.dp-wait [data-dl="bd:${bid}"]`);
check('"See it" opens the Treaties tab on its card', await until(async () => await B.evaluate(id => {
  const el = document.getElementById('bd-c-' + id), tab = document.getElementById('dp-tab-treaties');
  if (!el || !tab || tab.getAttribute('aria-selected') !== 'true') return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight;
}, bid), 10000));
await B.screenshot({ path: OUT + '/borders-waiting.png' });
await B.evaluate(id => document.querySelector(`#bd-c-${id} [data-act="bd-no"]`).click(), bid);
const doc2 = async () => (await borders()).find(d => d.name.endsWith('/' + bid));
check('declined: kept, as void, saying who declined it', await until(async () => { const d = await doc2(); return field(d, 'st')?.stringValue === 'void' && field(d, 'why')?.stringValue === 'declined' && field(d, 'by')?.stringValue === ub; }, 10000));
check('and no longer waiting for an answer', await until(async () => !/proposes a border agreement/.test(await text(B, '.dp-wait')) && !await text(B, '#dp-tab-treaties .gv-tab-n'), 8000));
check('its sender hears of it in the bell', await until(async () => (await bellNotes(A, bid)).some(x => /Easterlund declined your border proposal/.test(x)), 10000));
await openTreaties(A);
check('and on the Treaties tab', await until(async () => /Easterlund declined your border proposal/.test(await text(A, '.bd-told')), 8000), await text(A, '.bd-sec'));
check('no page errors', !errors.length, errors.slice(0, 5).join(' | '));
await finish();
