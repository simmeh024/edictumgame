// The ship-dark gate in the browser (docs/forbidden-reach.md › The ship-dark gate; part 0, PR 2), on the emulators: a
// nation of a real region, with no switch document, walks every page of its menu, and nothing of Operation Citadel Ares,
// Pax Aeterna or Doctrina Imperii shows or happens: no element marked data-ca, no field of CA_FIELDS in its record (in
// this browser or on the server), no op of CA_OPS sent. Every part is dark in all 45 real regions and on in the Forbidden
// Reach. One switch turned on in regionStatus/_ca reaches the open page at once, with the regions' status, and turns on
// that part only; turned off, it is dark again. The admin portal lists the switches. Then the Pax switches (#931): with
// Pax's four parts on and every Pax switch off, the nation walks every page again and nothing of Pax shows, is offered or
// is sent (no marker, map hook, edict, honour, field, op or document; computer nations never take a Pax edict); one Pax
// switch turns its own feature on. A self-test adds a deliberately ungated marker, field, op, Pax marker and Pax map layer
// and hook, and each check must catch its own.
// Doctrina Imperii (#960; game/parts/js/2026-12-18-doctrina-gate.js): the Government page and every hall of the Museum
// show no line of it and no page names its institutions; none of its edicts may come up, and Settings counts none; its
// fields are never saved here (the server holds one the page writes). Its self-test adds a Doctrina line, name, edict and
// field on purpose; turning di1 on brings the edict to the real regions, and its lever (gov) takes it away again.
//   npm run test:ca-dark
import { player, open, ready, found, until, check, finish, text, clearEmulators, sleep, setClaims, localNation, fieldsText, OUT, FS_HOST, FN_HOST, PROJECT } from './lib.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const REAL = DATA.regions.map(R => R.id);
await clearEmulators();
const P = await player('dark'), O = await player('owner');
/* every op the page sends to a callable, read from the requests themselves */
const sent = [];
for (const p of [P, O]) p.on('request', r => {
  if (r.method() !== 'POST' || !/\/europe-west1\/(civic|accounts|adminConsole|referee)$/.test(r.url())) return;
  try { const b = JSON.parse(r.postData() || '{}'); sent.push(String(b && b.data && b.data.op || '')); } catch (e) { sent.push('?'); }
});
const uid = await open(P); await found(P, 'Darkland');
const uidO = await open(O); await found(O, 'Ownerland');
await setClaims(uidO, { admin: true }); await O.reload(); await ready(O);
await until(() => O.evaluate(() => !!(G.S && G.S.isOwner && G.S.nation)), 15000);

/* the three checks, each against a registry (the page's own, or a wider one for the self-test) */
const reg = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.ca; return { ops: Object.values(C.CA_OPS).flat(), fields: Object.values(C.CA_FIELDS).flat(), parts: Object.keys(C.CA_PARTS) }; });
const markLeaks = p => p.evaluate(() => [...document.querySelectorAll('[data-ca]')].filter(el => !window.EDICTUM_PROBE.ca.caHere(el.getAttribute('data-ca'))).map(el => el.getAttribute('data-ca') + ':' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')));
const fieldLeaks = (rec, fields) => rec ? Object.keys(rec).filter(k => fields.includes(k)) : [];
/* from: where the page last went dark. While part 4 has Citadel Ares 1 on, the page may ask (caPower, #839) */
let from = 0;
const opLeaks = ops => sent.slice(from).filter(op => ops.includes(op));
/* the nation's record as the server keeps it: the shared half (nations/) and the private half (nationx/), read past the rules */
const admGet = path => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { headers: { authorization: 'Bearer owner' } }).then(r => r.status === 200 ? r.json() : null);
async function savedRec(id) {
  const [a, b] = await Promise.all([admGet('nations/' + id), admGet('nationx/' + id)]);
  const sh = a && a.fields ? JSON.parse(fieldsText(a.fields) || 'null') : null, ex = b && b.fields && b.fields.j ? JSON.parse(b.fields.j.stringValue) : null;
  return sh ? Object.assign({}, ex || {}, sh) : null;
}
const R = await reg(P);
/* registered so far: ca1's resolver op (functions/ca-resolver.js, #792), its ops that found a military base
   (functions/ca-bases.js, #797) and raise it a level (#798), and its three for divisions (functions/ca-divisions.js,
   #800), which this page never sends in a real region; the bases' one field (the price set aside) and Doctrina's five
   fields (#960), which its record never gains here */
check('the page has the registry: 14 parts, the resolver’s, the bases’, their buildings’, the divisions’, readiness’s, Muster Day’s, commanders’, marches’, the odds’, the spies’, design phases’, section upgrades’, Military Power’s, unit orders’, refits’, the drill’s, the casus belli’s, the sieges’, the ceasefires’, the warnings’, the standing orders’ and the alert’s, the peace cards’, the muted channel’s, the mustered army’s, leave’s and passage’s ops, the bases’, design phases’, orders’ and refits’ fields and Doctrina’s five', R.parts.length === 14 && R.ops.join() === 'caResolve,caBase,caBaseUp,caBld,caDivNew,caDivMove,caDivDisband,caReadyUp,caBaseMove,caCmdUp,caMarch,caMarchBack,caOdds,caSpy,caPhase,caPhaseFin,caSection,caPower,caOrder,caOrderOff,caRefit,caRefitOff,caRefitKeep,caDrill,caCasus,caCasusAns,caCasusSee,caRebuild,caCease,caWarnMe,caPlan,caAlert,caPeace,caChanMute,caStand,caLeave,caAsk' && R.fields.join() === 'cbe,cde,coe,cor,cfe,cfb,gv,ih,inm,dc,dct', JSON.stringify(R));

/* ── 1. every part, every region, with no switch document ── */
const grid = await P.evaluate(regs => { const C = window.EDICTUM_PROBE.ca, K = Object.keys(C.CA_PARTS);
  return { real: regs.flatMap(r => K.filter(k => C.caOn(r, k)).map(k => r + ':' + k)), reach: K.filter(k => !C.caOn('forbidden', k)), mine: K.filter(k => C.caHere(k)) }; }, REAL);
check('every part is dark in all 45 real regions', REAL.length === 45 && grid.real.length === 0, grid.real.join());
check('and on in the Forbidden Reach', grid.reach.length === 0, grid.reach.join());
check('and dark for this nation', grid.mine.length === 0 && REAL.includes(await P.evaluate(() => G.S.nation.reg)), grid.mine.join());

/* ── 2. every page of the menu, with nothing of the update on it ── */
const pages = await P.$$eval('.nav [data-act="go"][data-v]', l => [...new Set(l.map(b => b.dataset.v))]);
const seen = [], leaked = [];
for (const v of pages) {
  await P.evaluate(v => { const b = document.querySelector(`.nav [data-act="go"][data-v="${v}"]`); if (b) b.click(); }, v);
  await sleep(350);
  seen.push(await P.evaluate(() => G.S.view));
  for (const m of await markLeaks(P)) leaked.push(v + ' ' + m);
}
check('the nation walked every page of its menu', pages.length >= 10 && new Set(seen).size >= 10, `${pages.length} pages: ${pages.join(', ')}`);
check('and no page shows an element of the update', leaked.length === 0, leaked.join('; '));

/* ── 2b. Doctrina Imperii (#960): the Government page, the Museum, the edicts and Settings ── */
const DOC_NAMES = 'Ministry of Custard|Skinner-Hobbs|Secretary for Custard|Custard Ledger|Hall of State|Renaming Day|Crème anglaise';
const docText = p => p.evaluate(rx => { const el = document.querySelector('.layout') || document.body, m = (el.textContent || '').match(new RegExp(rx)); return m ? m[0] : ''; }, DOC_NAMES);
const docHere = p => p.evaluate(() => { const X = window.EDICTUM_PROBE.doc; return ['di1', 'di2'].filter(k => X.docHere(k)); });
const view = (p, v) => p.evaluate(v => { location.hash = '#' + v; }, v).then(() => until(() => p.evaluate(v => G.S.view === v, v), 10000));
check('Doctrina is dark for this nation: its identity layer and its doctrines', (await docHere(P)).length === 0, (await docHere(P)).join());
await view(P, 'government'); await sleep(400);
const gvTabs = await P.$$eval('#gv .gv-pane', l => l.length);
check('the Government page, every tab of it drawn, shows no line of Doctrina and names none of its institutions', gvTabs >= 6 && (await markLeaks(P)).length === 0 && !(await docText(P)),
  `${gvTabs} tabs; ${(await markLeaks(P)).join()} ${await docText(P)}`);
await view(P, 'museum'); await sleep(400);
const halls = await P.$$eval('[data-act="mu-hall"][data-h]', l => [...new Set(l.map(b => b.dataset.h))]), hallLeaks = [];
for (const h of halls) {
  await P.evaluate(h => { const b = document.querySelector(`[data-act="mu-hall"][data-h="${h}"]`); if (b) b.click(); }, h);
  await sleep(300);
  for (const m of await markLeaks(P)) hallLeaks.push(h + ' ' + m);
  const t = await docText(P); if (t) hallLeaks.push(h + ' “' + t + '”');
}
check('and every hall of the Museum, likewise', halls.length >= 8 && hallLeaks.length === 0, `${halls.length} halls: ${halls.join(', ')}; ${hallLeaks.join('; ')}`);
const edicts0 = await P.evaluate(() => window.EDICTUM_PROBE.doc.edicts());
check('none of the update’s edicts may come up here', edicts0.every(e => !e.may), JSON.stringify(edicts0.filter(e => e.may)));
/* the Citadel Ares numbers (#785; game/parts/js/2026-12-12-ca-config.js): a real region follows and reads none of them */
const cfgRead = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.caCfg.CACFG; return { reads: C.reads, on: Object.keys(C.off), err: C.err }; });
const cfg0 = await cfgRead(P);
check('and no page read or followed a Citadel Ares number', cfg0.reads === 0 && cfg0.on.length === 0, JSON.stringify(cfg0));
/* military bases (#797; game/parts/js/2026-12-18-ca-bases.js): a real region follows none, draws none, offers none */
const basesRead = p => p.evaluate(() => { const B = window.EDICTUM_PROBE.caBases; return { reads: B.CAB.reads, on: B.CAB.off.length, mine: B.CAB.mine, drawn: B.drawn(), sec: !!document.getElementById('cab-sec') }; });
const bas0 = await basesRead(P);
check('nor followed or drew a military base', bas0.reads === 0 && bas0.on === 0 && bas0.mine === null && bas0.drawn === 0 && !bas0.sec, JSON.stringify(bas0));
/* the base's own buildings (#799; game/parts/js/2026-12-19-ca-base-buildings.js): no section, and their lazy pages never
   asked for. Read from window.EdictumLazy, as the divisions' below: the probe's mods() asks lzMod, which fetches them */
const bldRead = p => p.evaluate(() => { const Z = window.EdictumLazy || {}; return { sec: !!document.getElementById('cbb-sec') || !!document.querySelector('section[aria-label="Base buildings"]'),
  files: [...document.scripts].filter(s => /\/lazy-cabld(core|s)\./.test(s.src)).length, mods: !!(Z.cabldcore || Z.cablds) }; });
const bld0 = await bldRead(P);
check('nor drew a base building, or fetched their pages', !bld0.sec && !bld0.files && !bld0.mods, JSON.stringify(bld0));
/* divisions (#800; game/parts/js/2026-12-19-ca-divisions.js): a real region follows neither the army record nor the
   ledger, draws no section and fetches none of its lazy pages (readiness's careadycore too, #802, and the commanders'
   cacmdcore, #801) */
const divsRead = p => p.evaluate(() => { const D = window.EDICTUM_PROBE.caDivs.CDV, Z = window.EdictumLazy || {}; return { reads: D.reads, on: D.off.length, army: D.army, head: D.head, sec: !!document.getElementById('cdv-sec') || !!document.querySelector('section[aria-label="Divisions"]'), files: [...document.scripts].filter(s => /\/lazy-ca(div|ready|cmd)/.test(s.src)).length, mods: !!(Z.cadivs || Z.cadivcore || Z.careadycore || Z.cacmdcore) }; });
const div0 = await divsRead(P);
check('nor followed or drew a division', div0.reads === 0 && div0.on === 0 && div0.army === null && div0.head === null && !div0.sec && !div0.files && !div0.mods, JSON.stringify(div0));
/* Muster Day's question (#809; game/parts/js/2027-01-10-ca-stand.js): not even with the mark in the page does it ask, draw its notice or fetch its window */
const stand0 = await P.evaluate(async () => { const D = window.EDICTUM_PROBE.caDivs.CDV, T = window.EDICTUM_PROBE.caStand, out = [];
  for (const mu of [{ t: 1, b: 45, u: 45 }, { t: 1, b: 45, u: 45, q: { t: 1, x: Date.now() + 9e5 } }]) { D.army = { mu }; await new Promise(r => setTimeout(r, 1600)); out.push(T.mu(), T.note(), !!document.getElementById('csd-dlg')); }
  D.army = null; return [...out, [...document.scripts].some(s => /\/lazy-castand\./.test(s.src)), !!(window.EdictumLazy || {}).castand]; });
check('nor is asked whether it keeps its army', JSON.stringify(stand0) === '[null,"",false,null,"",false,false,false]' && !sent.includes('caStand'), JSON.stringify(stand0));
/* leave (#852; game/parts/js/2027-01-11-ca-leave.js): not even with a leave in the page's memory is Holiday mode another card, a word of it said, its files fetched or the stock counted otherwise */
const lv0 = await P.evaluate(() => { const D = window.EDICTUM_PROBE.caDivs.CDV, V = window.EDICTUM_PROBE.caLeave, t = Date.now(); D.army = { div: { D1: {} }, lv: { a: t - 1000, b: t + 9e7, on: true } };
  const box = document.createElement('div'); box.innerHTML = V.card(); const o = [/Holiday mode/.test(box.textContent), box.querySelectorAll('[data-lve], .lve, .lve-n, .lve-go').length, V.on(), V.spans().length, V.bill()]; D.army = null;
  return [...o, [...document.scripts].some(s => /\/lazy-caleave/.test(s.src)), !!((window.EdictumLazy || {}).caleave || (window.EdictumLazy || {}).caleavecore)]; });
check('nor has leave: holiday mode as it was', JSON.stringify(lv0) === '[true,0,false,0,null,false,false]' && !sent.includes('caLeave'), JSON.stringify(lv0));
/* pacts at war (#850; game/parts/js/2027-01-12-ca-pacts.js): an ally's war is an ally's war as it was, nobody waits for peace whatever an alliance's document says, and its files are not fetched */
const pc0 = await P.evaluate(async () => { const C = window.EDICTUM_PROBE.caPacts, me = G.S.uid, A = { id: 'x', name: 'X', members: [me], doc: { ty: 'def', ld: me, t: 1, tt: 1, xp: 0, mem: { [me]: { t: 1, r: '' } }, ...Object.fromEntries(['npc', 'iv', 'rq', 'tr', 'dn', 'pj', 'rel', 'cl', 'ot', 'gr', 'ln', 'sr', 'bar', 'rs', 'mwh', 'tf', 'dp'].map(k => [k, {}])), gd: null, mw: null, mg: null, fh: null, gl: [], pin: [], log: [], wt: { [me]: { k: 'out', t: 1, by: '' } } } }; await C.cptAsk('a', 'b');
  return [C.cptOn(), C.cptLone('someone'), C.cptGoing ? 1 : 0, /You leave at peace|data-cpt/.test(C.leave(A)), /Waiting for peace/.test(C.members(A, true)), C.waiting().length, !!document.getElementById('cas-dlg'), [...document.scripts].some(s => /\/lazy-capact/.test(s.src)), !!((window.EdictumLazy || {}).capact || (window.EdictumLazy || {}).capactcore)]; });
check('nor pacts at war: alliances as they were', JSON.stringify(pc0) === '[false,false,0,false,false,0,false,false,false]', JSON.stringify(pc0));
/* the Design Bureau (#812; game/parts/js/2026-12-20-ca-bureau.js): no menu entry, its address opens the nation's page,
   and its records are never read nor its lazy pages fetched */
const bureauRead = p => p.evaluate(() => { const B = window.EDICTUM_PROBE.caBureau.CDB, Z = window.EdictumLazy || {}; return { view: G.S.view, reads: B.reads, on: B.off.length, des: B.des,
  menu: !!document.querySelector('[data-act="go"][data-v="designbureau"]'), files: [...document.scripts].filter(s => /\/lazy-(cabureau|cakit)/.test(s.src)).length, mods: !!(Z.cabureau || Z.cabureaucore || Z.cakit) }; });
await P.evaluate(() => { location.hash = '#designbureau/arms'; });
await sleep(500);
const bur0 = await bureauRead(P);
check('nor has the Design Bureau: no menu entry, its address opens the nation’s page, nothing read or fetched', bur0.view === 'nation' && !bur0.menu && bur0.reads === 0 && bur0.on === 0 && bur0.des === null && !bur0.files && !bur0.mods, JSON.stringify(bur0));
/* soldiers, manpower and crews (#803; game/parts/js/2026-12-20-ca-manpower.js): no section, no soldiers on a card, and
   their lazy pages never asked for */
const crewRead = p => p.evaluate(() => { const Z = window.EdictumLazy || {}; return { sec: !!document.getElementById('cmp-sec') || !!document.querySelector('section[aria-label="Soldiers and manpower"], .cab-men'),
  files: [...document.scripts].filter(s => /\/lazy-ca(crew|upkeep)/.test(s.src)).length, mods: !!(Z.cacrewcore || Z.cacrews || Z.caupkeepcore || Z.caupkeep),
  up: (U => [!!document.getElementById('cup-sec') || !!document.querySelector('section[aria-label="Upkeep"], .cup-mo'), U.CUP.key, U.held(), 'cup' in G.S.nation, /* the clock held still: what a stock gains moves with the weather, and the two are read one after the other */
    (() => { const real = Date.now, t = real(); Date.now = () => t; try { return JSON.stringify(U.stock()) === JSON.stringify(U.rate()); } finally { Date.now = real; } })()])(window.EDICTUM_PROBE.caUpkeep), warn: window.EDICTUM_PROBE.caCrews.cmpOrderWarn({ boltRifle: 500 }) }; });
const crew0 = await crewRead(P);
check('nor counted a soldier, or fetched their pages', !crew0.sec && !crew0.files && !crew0.mods && crew0.warn === '', JSON.stringify(crew0));
/* upkeep and base morale (#804; game/parts/js/2027-01-07-ca-upkeep.js): nothing shown, nothing taken off the stock */
check('nor charged any upkeep: no section, no morale, no bill in the save, the stock as it was', JSON.stringify(crew0.up) === '[false,"",null,false,true]', JSON.stringify(crew0.up));
/* Military Power (#839; game/parts/js/2026-12-22-ca-power.js): no card, no title in the factbook, the server never
   asked, and its lazy page never fetched */
const powRead = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.caPower.CPW; return { card: !!document.querySelector('.cpw, .cpw-fb, section[aria-label="Military power"]'), asks: C.asks, key: C.key,
  file: [...document.scripts].some(s => /\/lazy-capower\./.test(s.src)), mod: !!(window.EdictumLazy && window.EdictumLazy.capower) }; });
const pow0 = await powRead(P);
check('nor has a Military power card or title, or asked for one', !pow0.card && pow0.asks === 0 && pow0.key === '' && !pow0.file && !pow0.mod, JSON.stringify(pow0));
/* unit orders (#819; game/parts/js/2026-12-22-ca-orders.js): no section, no order or design followed, and their lazy
   pages never asked for */
const orderRead = p => p.evaluate(() => { const Z = window.EdictumLazy || {}, C = window.EDICTUM_PROBE.caOrders.COR; return { sec: !!document.getElementById('cor-sec') || !!document.querySelector('section[aria-label="Unit orders"]'),
  reads: C.reads, on: C.off.length, all: C.all, files: [...document.scripts].filter(s => /\/lazy-caorder/.test(s.src)).length, mods: !!(Z.caordercore || Z.caorders) }; });
const ord0 = await orderRead(P);
check('nor followed or drew an order for units, or fetched their pages', !ord0.sec && ord0.reads === 0 && ord0.on === 0 && ord0.all === null && !ord0.files && !ord0.mods, JSON.stringify(ord0));
/* refits (#821; game/parts/js/2026-12-23-ca-refits.js): nothing drawn, no design followed for Keep current, no payment, and
   their lazy pages never asked for */
const refitRead = p => p.evaluate(() => { const Z = window.EdictumLazy || {}, C = window.EDICTUM_PROBE.caRefits.CRF, n = G.S.nation; return { sec: !!document.querySelector('.crf-sec, [data-crf]'), reads: C.reads, on: C.off.length, key: C.key,
  mine: !!(n.cfe || n.cfb), files: [...document.scripts].filter(s => /\/lazy-carefit/.test(s.src)).length, mods: !!(Z.carefitcore || Z.carefits) }; });
const rf0 = await refitRead(P);
check('nor drew a refit, followed a design for one, or fetched their pages', !rf0.sec && rf0.reads === 0 && rf0.on === 0 && rf0.key === '' && !rf0.mine && !rf0.files && !rf0.mods, JSON.stringify(rf0));
/* passage (#925; game/parts/js/2027-01-13-ca-passage.js): a real region follows no passing army, and draws none put in the page's memory by hand */
const pa0 = await P.evaluate(() => { const Q = window.EDICTUM_PROBE.caPassage, now = Date.now(); Q.CPA.all = new Map([['x', { f: 'x', a: now - 1, x: now + 9e5, reg: 'x', m: ['m'] }]]);
  const out = [Q.here(), Q.CPA.reads, !!Q.CPA.off, Q.bell().length, /passing through your land/.test(document.body.innerText)]; Q.CPA.all = new Map(); return out; });
check('nor followed or told of an army passing through', JSON.stringify(pa0) === '[false,0,false,0,false]', JSON.stringify(pa0));
/* asking for passage (#927; game/parts/js/2027-01-15-ca-ask.js): no request followed, none to be made, its lazy pages never asked for, and
   one put in the page's memory by hand is drawn nowhere: not in the notices, the first page, a war box or the War Room */
const ak0 = await P.evaluate(async () => { const Q = window.EDICTUM_PROBE.caAsk, C = Q.CAK, now = Date.now(), T = G.territory(), x = T.list.find(y => !y.me), Z = window.EdictumLazy || {}, was = [C.all, C.ready];
  C.ready = true; C.all = new Map([[x.id, { reg: 'x', i: 'q', s: 'h', o: x.id, on: 'SECRETASK', hx: [1], n: 3, at: now - 1, st: 'ask', x: now + 9e5 }]]); await Q.room(x.id, null, { hx: [1] });
  const out = { here: Q.here(), may: Q.may(x.id).k, lets: Q.lets(now).size, reads: C.reads, on: !!C.off, bell: Q.bell().length, notice: /data-cak|SECRETASK/.test(Q.notice()), box: /data-cak/.test(Q.box(x)), dlg: !!document.getElementById('cas-dlg'),
    files: [...document.scripts].filter(s => /\/lazy-caask/.test(s.src)).length, mods: !!(Z.caask || Z.caaskcore), sent: await Q.act(x.id, { a: 'yes', i: 'q' }), asked: await Q.ask(x.id, { hx: [1], n: 3 }) };
  [C.all, C.ready] = was; return out; });
check('nor can it ask for passage, or hear that it is asked', !ak0.here && ak0.may === '' && !ak0.lets && ak0.reads === 0 && !ak0.on && !ak0.bell && !ak0.notice && !ak0.box && !ak0.dlg && !ak0.files && !ak0.mods && ak0.sent !== '' && ak0.asked !== '' && !sent.includes('caAsk'), JSON.stringify(ak0));
/* marches and divisions on the map (#836; game/parts/js/2026-12-23-ca-march-map.js): even with a march and a division put
   in the page's memory by hand, a real region's World map draws none, its key and its hover name none, and the drawing is
   never fetched; the memory is put back after */
await P.evaluate(() => { location.hash = '#map'; });
await until(() => P.evaluate(() => G.S.view === 'map' && !!document.querySelector('canvas.map-cv[data-map="main"]')), 8000);
const mapd0 = await P.evaluate(async () => {
  const Q = window.EDICTUM_PROBE.caMarchMap, C = window.EDICTUM_PROBE.caMarches.CMR, D = window.EDICTUM_PROBE.caDivs.CDV, was = [C.all, D.army], c = G.MAP.N >> 1, now = Date.now();
  C.all = new Map([['m1', { id: 'm1', st: 'go', k: 'mv', div: 'd1', b: 'b1', h: [c, c + 1], at: [now, now + 9e5], g: 'oo', dep: now, end: now + 9e5 }]]); D.army = { div: { d1: { b: 'b1', n: 1, mr: 'm1' } } };
  Q.view(c, 9); G.updateMapPanel(); await new Promise(r => setTimeout(r, 400));
  const out = { here: Q.here(), drawn: Q.drawn(), tip: Q.tip(c + 1), panel: !!document.querySelector('.cmm-panel'), key: /Your march|Your division/.test((document.querySelector('.ml-keys') || {}).textContent || ''),
    files: [...document.scripts].filter(s => /\/lazy-camarch/.test(s.src)).length, mods: !!(window.EdictumLazy && (window.EdictumLazy.camarchmap || window.EdictumLazy.camarchcore)) };
  [C.all, D.army] = was; return out;
});
check('nor drew a march or a division on the map, or fetched the drawing, even with one in its memory', mapd0.here === false && mapd0.drawn === null && mapd0.tip === '' && !mapd0.panel && !mapd0.key && !mapd0.files && !mapd0.mods, JSON.stringify(mapd0));
await P.evaluate(() => { location.hash = '#nation'; }); await until(() => P.evaluate(() => G.S.view === 'nation'), 8000);
/* the battle formula (#788; game/parts/js/2026-12-13-ca-battle.js): a real region never fetches it */
const battleRead = p => p.evaluate(() => ({ mod: !!window.EDICTUM_PROBE.caBattle.caBattle(), file: [...document.scripts].some(s => /\/lazy-cabattle\./.test(s.src)), fetched: !!(window.EdictumLazy && window.EdictumLazy.cabattle) }));
const bat0 = await battleRead(P);
check('nor fetched the battle formula, which it cannot ask for here', !bat0.mod && !bat0.file && !bat0.fetched, JSON.stringify(bat0));
/* the War Room (#861; game/parts/js/2027-01-05-ca-war-room.js): no entry in the menu, its address still shows the old war
   office, and its lazy page is never asked for */
const roomRead = p => p.evaluate(() => ({ menu: !!document.querySelector('.nav [data-act="go"][data-v="war"]'), view: G.S.view, h1: (document.querySelector('main h1, .vh h1') || {}).textContent || '', room: !!document.querySelector('.cwm'), file: [...document.scripts].some(s => /\/lazy-cawarroom\./.test(s.src)), mod: !!(window.EdictumLazy && window.EdictumLazy.cawarroom) }));
await view(P, 'war'); const room0 = await roomRead(P);
check('nor has the War Room: no entry in the menu, and its address shows the war office as it was', !room0.menu && room0.view === 'war' && room0.h1 === 'The war office' && !room0.room && !room0.file && !room0.mod, JSON.stringify(room0));
/* the Armed Forces page (#806; game/parts/js/2027-01-09-ca-army.js): no entry in the menu, its address shows the Nation page as an
   address the game does not know does, and its lazy pages are never asked for */
await view(P, 'army'); await until(() => P.evaluate(() => !!document.querySelector('main h1')), 8000);
const army0 = await P.evaluate(() => { const was = document.querySelector('main').innerText.slice(0, 200), Z = window.EdictumLazy || {}; return { menu: !!document.querySelector('.nav [data-act="go"][data-v="army"]'), here: window.EDICTUM_PROBE.caArmy.here(), h1: (document.querySelector('main h1') || {}).textContent || '', name: G.S.nation.name, page: !!document.querySelector('.cay,main [data-ca]'), says: /Armed Forces/i.test(was), files: [...document.scripts].filter(s => /\/lazy-(caarmy|castrcore)\./.test(s.src)).length, mods: !!(Z.caarmy || Z.castrcore) }; });
check('nor has the Armed Forces page: no entry in the menu, and its address shows the Nation page', !army0.menu && !army0.here && army0.h1.includes(army0.name) && !army0.page && !army0.says && !army0.files && !army0.mods, JSON.stringify(army0));
await view(P, 'war');
/* what a nation can lose at most (#849; game/parts/js/2027-01-06-ca-caps.js), on that same page: its count is not followed, its rules are
   not fetched, and no war wears it down faster */
const caps0 = await P.evaluate(() => { const C = window.EDICTUM_PROBE.caCaps; return { key: C.CPS.key, reads: C.CPS.reads, on: !!C.CPS.off, gang: C.gang('nobody'), file: [...document.scripts].some(s => /\/lazy-cacapcore\./.test(s.src)), mod: !!(window.EdictumLazy && window.EdictumLazy.cacapcore) }; });
check('nor followed what it lost in a day, or fetched the rules of its limits', caps0.key === '' && caps0.reads === 0 && !caps0.on && caps0.gang === 1 && !caps0.file && !caps0.mod, JSON.stringify(caps0));
await P.evaluate(() => { const b = document.querySelector('.nav [data-act="go"][data-v="nation"]'); if (b) b.click(); });
await sleep(2500); /* the last save goes (the test's save gap is 1.5 s); a cold emulator may take longer to keep it */
await until(async () => !!(await savedRec(uid)), 15000);
const local = await localNation(P), saved = await savedRec(uid);
check('no field of the update is in the nation’s record, in this browser or on the server', !!saved && fieldLeaks(local, R.fields).length === 0 && fieldLeaks(saved, R.fields).length === 0,
  `${Object.keys(local || {}).length} keys here, ${Object.keys(saved || {}).length} saved`);
check('no op of the update was sent', sent.length > 0 && opLeaks(R.ops).length === 0, `${sent.length} calls: ${[...new Set(sent)].join(', ')}`);

/* ── 3. the admin portal lists the switches, all off ── */
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('Admin › Forbidden Reach lists the switches, all off in the real regions', await until(async () => /All of them are off in the real regions/.test(await text(O, '#ca-adm-sum'))
  && (await O.$$('.ca-adm-t tr[data-ca-part]')).length === 14, 15000), await text(O, '.ca-adm'));
check('with nothing to press', !(await O.$('.ca-adm button')));
check('and the admin’s pages show nothing of the update either', (await markLeaks(O)).length === 0, (await markLeaks(O)).join());

/* ── 4. one switch, turned on and off under the open pages ── */
const swDoc = 'regionStatus/_ca', url = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${swDoc}`;
const turn = parts => fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { parts: { mapValue: { fields: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, { booleanValue: v }])) } }, t: { integerValue: String(Date.now()) } } }) }).then(r => r.status);
const here = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.ca; return Object.keys(C.CA_PARTS).filter(k => C.caHere(k)); });
check('the server turns on Citadel Ares 2 (ca2)', (await turn({ ca2: true })) === 200);
check('the open page hears it with the regions’ status, and only ca2 is on', (await until(async () => (await here(P)).join() === 'ca2', 15000)) && true, (await here(P)).join());
check('in every real region', await P.evaluate(regs => regs.every(r => window.EDICTUM_PROBE.ca.caOn(r, 'ca2') && !window.EDICTUM_PROBE.ca.caOn(r, 'ca3')), REAL));
check('the admin’s list says so', await until(async () => /On in the real regions: 1 of 14/.test(await text(O, '#ca-adm-sum')) && /On/.test(await text(O, '.ca-adm-t tr[data-ca-part="ca2"]')), 15000), await text(O, '#ca-adm-sum'));
await O.locator('.ca-adm').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/ca-dark-switches.png' });
check('a value other than true is off', (await turn({ ca2: false, ca3: true })) === 200 && (await until(async () => (await here(P)).join() === 'ca3', 15000)) && true, (await here(P)).join());
await fetch(url, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('with the document gone, everything is dark again', await until(async () => (await here(P)).length === 0 && /All of them are off/.test(await text(O, '#ca-adm-sum')), 15000), (await here(P)).join());
check('Citadel Ares 1 turned on: the page follows its numbers, which the rules now let it read', (await turn({ ca1: true })) === 200
  && await until(async () => { const r = await cfgRead(P); return r.on.join() === 'ca1' && r.reads >= 1 && !r.err; }, 15000), JSON.stringify(await cfgRead(P)));
check('with ca1 on, the page can fetch the battle formula, the referee’s own file, with the numbers it follows', await until(async () => (await battleRead(P)).mod, 15000)
  && await P.evaluate(() => { const c = window.EDICTUM_PROBE.caBattle.caBattleCfg(); return !!c && c.cfg.odds[0] === 0.05 && c.cfg.odds[1] === 0.95 && c.missing.includes('battle.tier.base'); })
  && await P.evaluate(() => [...document.scripts].some(s => /\/assets\/lazy-cabattle\.[0-9a-f]{10}\.js$/.test(s.src))), JSON.stringify(await battleRead(P)));
await fetch(url, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('and off again, it stops following them', await until(async () => (await cfgRead(P)).on.length === 0 && (await here(P)).length === 0, 15000), JSON.stringify(await cfgRead(P)));
await sleep(500); from = sent.length;

/* ── 4b. the Pax switches (#931; docs/forbidden-reach.md › The Pax switches): Pax's four parts on, every Pax switch off ── */
const paxReg = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.ca, Q = window.EDICTUM_PROBE.pax, X = Object.values(C.PAX_SW);
  return { sw: Object.keys(C.PAX_SW), ops: X.flatMap(x => x.ops), docs: X.flatMap(x => x.docs), fields: X.flatMap(x => x.fields), views: Object.keys(Q.PAX_VIEWS),
    edicts: Q.ISSUES.filter(i => i.pax).map(i => i.id), honours: Q.ACH.filter(a => a.pax).map(a => a.id), hooks: Q.PAX_LAYERS.length + Q.PAX_HOOKS.length }; });
const PX = await paxReg(P);
check('the page has the Pax registry: its five switches', PX.sw.join() === 'neutral,appeals,centres,eras,prize', JSON.stringify(PX));
const turnPax = (parts, pax) => fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { parts: { mapValue: { fields: Object.fromEntries(parts.map(k => [k, { booleanValue: true }])) } }, pax: { mapValue: { fields: Object.fromEntries(pax.map(k => [k, { booleanValue: true }])) } }, t: { integerValue: String(Date.now()) } } }) }).then(r => r.status);
const paxOnHere = p => p.evaluate(() => { const C = window.EDICTUM_PROBE.ca; return Object.entries(C.PAX_SW).flatMap(([s, x]) => x.parts.filter(k => C.paxHere(s, k)).map(k => s + ':' + k)); });
/* every element marked data-pax whose feature is off here */
const paxLeaks = p => p.evaluate(() => [...document.querySelectorAll('[data-pax]')].filter(el => !window.EDICTUM_PROBE.ca.paxHere(el.getAttribute('data-pax'), el.getAttribute('data-ca'))).map(el => el.getAttribute('data-pax') + '/' + el.getAttribute('data-ca') + ':' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')));
/* the map's hook lists on the built page. The game is minified, so this cannot read a hook's code: test/pax-gate.test.mjs
   holds every part file's source to paxLayer and paxHook. Here: a hook tagged pax that paxLayer or paxHook did not make,
   and a legend, control, side-panel or tip hook that answers with a Pax marker whose feature is off here, tagged or not */
const hookLeaks = p => p.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, C = window.EDICTUM_PROBE.ca, H = Q.HOOKS, out = [];
  const marks = (k, i, r) => { if (!r) return; const t = document.createElement('template'); t.innerHTML = typeof r === 'string' ? r : [r.head, r.sub].join(' ');
    for (const el of t.content.querySelectorAll('[data-pax]')) if (!C.paxHere(el.getAttribute('data-pax'), el.getAttribute('data-ca'))) out.push(`${k}[${i}] answers ${el.getAttribute('data-pax')}/${el.getAttribute('data-ca')}`); };
  const ask = (k, i, h, a) => { try { marks(k, i, h(a)); } catch (e) {} };
  for (const [k, l] of Object.entries(H)) l.forEach((h, i) => { if (h && h.pax && !(k.endsWith('_LAYERS') ? Q.PAX_LAYERS : Q.PAX_HOOKS).includes(h)) out.push(`${k}[${i}] ${h.pax}/${h.ca} not made by ${k.endsWith('_LAYERS') ? 'paxLayer' : 'paxHook'}`); });
  for (const k of ['MAP_CONTROLS', 'MAP_LEGEND']) H[k].forEach((h, i) => ask(k, i, h));
  for (const cell of [null, 0, G.S.mapCell]) {
    for (const k of ['MAP_PANEL_TOP', 'MAP_PANEL']) H[k].forEach((h, i) => ask(k, i, h, { cell, sel: null }));
    H.MAP_TIP.forEach((h, i) => ask('MAP_TIP', i, h, { cv: document.querySelector('canvas[data-map]'), kind: 'main', cell, x: 0, y: 0 }));
  }
  return [...new Set(out)]; });
/* computer nations' pool, made afresh, with two copies of an edict it holds, one of them made a Pax edict */
const npcPax = p => p.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, base = Q.npcPool()[0]; if (!base) return 'no pool';
  const a = { ...base, id: 'pax-selftest-plain' }, b = { ...base, id: 'pax-selftest-pax', pax: 'appeals', ca: 'pa1' };
  Q.ISSUES_RANDOM.push(a, b);
  try { const ids = new Set(Q.npcPoolMake().map(i => i.id)); return { player: Q.regionIssueOk(b), plain: ids.has(a.id), pax: ids.has(b.id) }; }
  finally { for (const x of [a, b]) Q.ISSUES_RANDOM.splice(Q.ISSUES_RANDOM.indexOf(x), 1); } });
/* the nation's Pax edicts and honours: offered, in a pool, due, on its desk, in a chain or earned */
const paxDeeds = p => p.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, n = G.S.nation || {}, ids = l => new Set((l || []).map(x => x && x.id));
  const desk = ids(n.inbox), chain = ids(n.chain), got = n.ach || {};
  return [...Q.ISSUES.filter(i => i.pax && (Q.regionIssueOk(i) || Q.safeReq(i, n) || desk.has(i.id) || chain.has(i.id))).map(i => 'edict ' + i.id),
    ...Q.ACH.filter(a => a.pax && (Q.achOn(a) || got[a.id])).map(a => 'honour ' + a.id)]; });
/* a Pax collection with any document in (default), read past the rules */
const paxDocs = async cols => { const out = []; for (const c of cols) { const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${c}?pageSize=1`, { headers: { authorization: 'Bearer owner' } }).then(r => r.json()).catch(() => ({})); if (r.documents && r.documents.length) out.push(c); } return out; };
const sent0 = sent.length;
check('the server turns Pax’s four parts on, with every Pax switch off', (await turnPax(['pa1', 'pas', 'pa2', 'pal'], [])) === 200
  && await until(async () => (await here(P)).join() === 'pa1,pas,pa2,pal', 15000), (await here(P)).join());
check('no Pax feature is on for this nation: a part alone opens none', (await paxOnHere(P)).length === 0, (await paxOnHere(P)).join());
const paxSeen = [], paxLeaked = [];
for (const v of [...pages, ...PX.views]) {
  await P.evaluate(v => { const b = document.querySelector(`.nav [data-act="go"][data-v="${v}"]`); if (b) b.click(); else { location.hash = '#' + v; } }, v);
  await sleep(350);
  paxSeen.push(await P.evaluate(() => G.S.view));
  for (const m of [...await markLeaks(P), ...await paxLeaks(P)]) paxLeaked.push(v + ' ' + m);
}
check('with Pax’s parts on and every Pax switch off, the nation walked every page again, and none shows a Pax feature', paxSeen.length === pages.length + PX.views.length && paxLeaked.length === 0, paxLeaked.join('; '));
check('no registered Pax page opens: each draws the nation’s page instead', PX.views.every(v => !paxSeen.includes(v)), `${PX.views.length} Pax pages: ${PX.views.join(', ')}`);
check('every Pax map hook is one paxLayer or paxHook made, and none answers with a Pax feature', (await hookLeaks(P)).length === 0, `${PX.hooks} Pax hooks: ${(await hookLeaks(P)).join('; ')}`);
check('computer nations’ pool holds no Pax edict', (await P.evaluate(() => window.EDICTUM_PROBE.pax.npcPool().filter(i => i.pax).length)) === 0);
check('no Pax edict or honour is offered, due, on the desk, in a chain or earned', (await paxDeeds(P)).length === 0, `${PX.edicts.length} edicts, ${PX.honours.length} honours: ${(await paxDeeds(P)).join(', ')}`);
await P.evaluate(() => { const b = document.querySelector('.nav [data-act="go"][data-v="nation"]'); if (b) b.click(); });
await sleep(2500);
await until(async () => !!(await savedRec(uid)), 15000);
const paxLocal = await localNation(P), paxSaved = await savedRec(uid);
check('no Pax field is in the nation’s record, in this browser or on the server', !!paxSaved && fieldLeaks(paxLocal, PX.fields).length === 0 && fieldLeaks(paxSaved, PX.fields).length === 0, `${PX.fields.length} Pax fields`);
check('no Pax op was sent', opLeaks(PX.ops).length === 0, `${sent.length - sent0} calls: ${[...new Set(sent.slice(sent0))].join(', ')}`);
check('and no Pax document was written', (await paxDocs(PX.docs)).length === 0, `${PX.docs.length} Pax collections: ${(await paxDocs(PX.docs)).join()}`);
/* the live page's own hooks, with a Pax edict and honour made up here: held back by the built (minified) game itself */
check('the built page holds back a Pax edict and honour of its own too', await P.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, n = G.S.nation, ed = { id: 'pax-selftest', pax: 'appeals', ca: 'pa1', q: '', o: [] }, h = Q.paxAch('appeals', 'pa1');
  return !Q.regionIssueOk(ed) && !Q.safeReq(ed, n) && !h.need() && Q.regionIssueOk({ id: 'plain', o: [] }) !== false; }));
await O.evaluate(() => { location.hash = '#admin-forbidden'; });
check('Admin › Forbidden Reach lists the five Pax switches, all off, with Pax’s parts live', await until(async () => /All of them are off in the real regions/.test(await text(O, '#pax-adm-sum'))
  && (await O.$$('.pax-adm-t tr[data-pax-sw]')).length === 5 && /pa1 live/.test(await text(O, '.pax-adm-t tr[data-pax-sw="appeals"]')), 15000), await text(O, '.pax-adm'));
check('with nothing to press', !(await O.$('.pax-adm button')));
check('one Pax switch turned on (pax.appeals): the open page hears it, and only appeals is on', (await turnPax(['pa1', 'pas', 'pa2', 'pal'], ['appeals'])) === 200
  && await until(async () => (await paxOnHere(P)).join() === 'appeals:pa1,appeals:pas,appeals:pa2,appeals:pal', 15000), (await paxOnHere(P)).join());
check('the admin’s list says so', await until(async () => /On in the real regions: 1 of 5/.test(await text(O, '#pax-adm-sum'))
  && /The Forbidden Reach and every real region/.test(await text(O, '.pax-adm-t tr[data-pax-sw="appeals"]')), 15000), await text(O, '#pax-adm-sum'));
const NP = await npcPax(P);
check('with pax.appeals on, the nation’s own pool takes an appeals edict, and computer nations’ pool, made afresh, leaves it out', NP.player === true && NP.plain === true && NP.pax === false, JSON.stringify(NP));
await O.locator('.pax-adm').scrollIntoViewIfNeeded();
await O.screenshot({ path: OUT + '/ca-dark-pax-switches.png' });
check('the switch on with its parts off opens nothing', (await turnPax([], ['appeals'])) === 200 && await until(async () => (await here(P)).length === 0 && (await paxOnHere(P)).length === 0, 15000), (await paxOnHere(P)).join());
/* the self-test: an ungated Pax marker, map layer and map hook are caught */
await turnPax(['pa1', 'pas', 'pa2', 'pal'], []);
await until(async () => (await here(P)).join() === 'pa1,pas,pa2,pal', 15000);
await P.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-ca', 'pa1'); d.setAttribute('data-pax', 'appeals'); d.id = 'pax-selftest'; d.textContent = 'An ungated appeal'; document.querySelector('.layout').appendChild(d); });
check('self-test: an ungated Pax marker is caught, though its part is on', (await paxLeaks(P)).join() === 'appeals/pa1:div#pax-selftest' && (await markLeaks(P)).length === 0, (await paxLeaks(P)).join());
await P.evaluate(() => document.getElementById('pax-selftest').remove());
check('and gone, the page is clean again', (await paxLeaks(P)).length === 0);
await P.evaluate(() => { const b = document.querySelector('.nav [data-act="go"][data-v="map"]'); if (b) b.click(); });
await sleep(800);
await P.evaluate(() => { const Q = window.EDICTUM_PROBE.pax, H = Q.HOOKS, mark = '<i data-ca="pas" data-pax="centres">A centre</i>';
  const raw = { stage: 'top', pax: 'centres', ca: 'pas', draw() {} }, leg = () => mark;
  const gl = Q.paxLayer('centres', 'pas', { stage: 'top', draw() {} }), gh = Q.paxHook('centres', 'pas', () => mark);
  for (const x of [raw, leg, gl, gh]) x.selftest = 1;
  H.MAP_LAYERS.push(raw, gl); H.MAP_LEGEND.push(leg, gh); Q.redrawMaps(); });
const HL = await hookLeaks(P);
check('self-test: a Pax map layer pushed past paxLayer, and an untagged legend hook with a Pax marker, are caught; the gated pair is not',
  HL.length === 2 && HL.some(l => /^MAP_LAYERS\[\d+\] centres\/pas not made by paxLayer$/.test(l)) && HL.some(l => /^MAP_LEGEND\[\d+\] answers centres\/pas$/.test(l)), HL.join('; '));
await P.evaluate(() => { const Q = window.EDICTUM_PROBE.pax; for (const l of [...Object.values(Q.HOOKS), Q.PAX_LAYERS, Q.PAX_HOOKS]) for (let i = l.length - 1; i >= 0; i--) if (l[i] && l[i].selftest) l.splice(i, 1); });
check('and gone, no Pax map hook is left', (await hookLeaks(P)).length === 0, (await hookLeaks(P)).join('; '));
await fetch(url, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('with the document gone, every part and every Pax switch is dark again', await until(async () => (await here(P)).length === 0 && (await paxOnHere(P)).length === 0 && /All of them are off/.test(await text(O, '#pax-adm-sum')), 15000));

/* ── 5. the self-test: each check catches a deliberately ungated piece ── */
/* Doctrina's (#960): a line, as docLine draws it where its part is on, and its name */
await P.evaluate(() => document.querySelector('.layout').insertAdjacentHTML('beforeend', window.EDICTUM_PROBE.doc.docLine('di1', '<p id="doc-selftest">The Ministry of Custard: operational.</p>', 'forbidden')));
check('self-test: a line of Doctrina is caught, and so is its name', (await markLeaks(P)).join() === 'di1:p#doc-selftest' && (await docText(P)) === 'Ministry of Custard', (await markLeaks(P)).join() + ' ' + await docText(P));
await P.evaluate(() => document.getElementById('doc-selftest').remove());
check('and gone, the page is clean again', (await markLeaks(P)).length === 0 && !(await docText(P)));
/* an edict of Doctrina's, marked by docMark and added as every set of edicts is: it may not come up here, is never drawn, and Settings does not count it */
await view(P, 'settings'); await sleep(300);
const govCount = () => P.evaluate(() => { const el = document.querySelector('#tp-gov .topic-c'); return el ? parseInt(el.textContent, 10) : -1; });
const count0 = await govCount();
await P.evaluate(() => {
  const X = window.EDICTUM_PROBE.doc, L = X.lists;
  for (const is of X.docMark('di1', [{ id: 'doc-selftest-guard', t: 'The Guard asks whether it is still Royal', q: 'A question for the self-test.', o: [{ t: 'It is', fx: 'it is', e: { civil: 1 } }, { t: 'It is not', fx: 'it is not', e: { civil: -1 } }] }])) {
    L.ISSUES.push(is); is.no = L.ISSUES.length; is.nbx = false; L.ISSUE_BY_ID[is.id] = is; L.ISSUES_RANDOM.push(is);
  }
});
const drawn = await P.evaluate(() => { const X = window.EDICTUM_PROBE.doc, n = G.clone(G.S.nation), out = new Set(); for (let k = 0; k < 400; k++) { n.issueSeq = k; out.add(X.pickIssue(n)); } return [...out]; });
const edicts1 = await P.evaluate(() => window.EDICTUM_PROBE.doc.edicts());
await P.evaluate(() => G.render()); await sleep(200);
check('self-test: an edict of Doctrina is registered, and may not come up here', edicts1.some(e => e.id === 'doc-selftest-guard' && e.ca === 'di1' && e.lv === 'gov' && !e.may), JSON.stringify(edicts1));
check('it is never drawn, and Settings counts it nowhere', drawn.length > 20 && !drawn.includes('doc-selftest-guard') && count0 > 0 && (await govCount()) === count0
  && (await P.evaluate(() => window.EDICTUM_PROBE.doc.topicCount('gov'))) === count0, `${drawn.length} drawn; ${count0} → ${await govCount()}`);
/* a field of Doctrina's that the page writes here: caught in this browser, and never saved by the server */
await P.evaluate(() => { const n = G.clone(G.S.nation); n.gv = { c: 4, o: 4, t: 1, p: -1, pt: 0 }; G.commit(n); });
await sleep(2500);
const localGv = await localNation(P), savedGv = await savedRec(uid);
check('self-test: a field of Doctrina written here is caught in this browser, and the server held it back', fieldLeaks(localGv, R.fields).join() === 'gv' && !!savedGv && fieldLeaks(savedGv, R.fields).length === 0,
  `here: ${fieldLeaks(localGv, R.fields).join()}; saved: ${savedGv ? fieldLeaks(savedGv, R.fields).join() || 'none' : 'no record'}`);
await P.evaluate(() => { const n = G.clone(G.S.nation); delete n.gv; G.commit(n); });

await P.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-ca', 'ca1'); d.id = 'ca-selftest'; d.textContent = 'An ungated piece of Citadel Ares'; document.querySelector('.layout').appendChild(d); });
check('self-test: an ungated marker is caught', (await markLeaks(P)).join() === 'ca1:div#ca-selftest', (await markLeaks(P)).join());
await P.evaluate(() => document.getElementById('ca-selftest').remove());
check('and gone, the page is clean again', (await markLeaks(P)).length === 0);
await P.evaluate(() => { const n = G.clone(G.S.nation); n.caSelfTest = 1; G.commit(n); });
const wide = [...R.fields, 'caSelfTest'];
check('self-test: an ungated field is caught', await until(async () => fieldLeaks(await localNation(P), wide).join() === 'caSelfTest', 5000) && fieldLeaks(await localNation(P), R.fields).length === 0);
await P.evaluate(() => { const n = G.clone(G.S.nation); delete n.caSelfTest; G.commit(n); });
await P.evaluate(fn => fetch(fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: { op: 'caSelfTest' } }) }).catch(() => null), `http://${FN_HOST}/${PROJECT}/europe-west1/civic`);
check('self-test: an ungated op is caught', await until(() => opLeaks([...R.ops, 'caSelfTest']).join() === 'caSelfTest', 5000) && opLeaks(R.ops).length === 0, [...new Set(sent)].slice(-3).join());

/* ── 6. Doctrina's switch and its lever, under the open page (#960) ── */
const turnDoc = (parts, lv = {}) => fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: { parts: { mapValue: { fields: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, { booleanValue: v }])) } },
    lv: { mapValue: { fields: Object.fromEntries(Object.entries(lv).map(([k, v]) => [k, { stringValue: v }])) } }, t: { integerValue: String(Date.now()) } } }) }).then(r => r.status);
const mayGuard = () => P.evaluate(() => { const e = window.EDICTUM_PROBE.doc.edicts().find(x => x.id === 'doc-selftest-guard'); return !!(e && e.may); });
check('the identity layer’s switch turned on (di1): the page hears it, and the edict may come up in the real regions', (await turnDoc({ di1: true })) === 200
  && await until(async () => (await docHere(P)).join() === 'di1' && await mayGuard(), 15000), (await docHere(P)).join());
check('its lever off everywhere (gov): dark again, the switch still on', (await turnDoc({ di1: true }, { gov: 'off' })) === 200
  && await until(async () => (await docHere(P)).length === 0 && !(await mayGuard()), 15000), (await docHere(P)).join());
await fetch(url, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
check('and with the document gone, Doctrina is dark as before', await until(async () => (await docHere(P)).length === 0 && !(await mayGuard()), 15000));

await finish();
