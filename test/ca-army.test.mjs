// The Armed Forces page (#806; docs/ca-army.md): game/lazy/caarmy.js and its part of the game, drawn with the divisions', readiness's,
// refits' and strength's own pages. This checks that:
//   - the page's strength is the server's own, battalion by battalion (functions/ca-strength-core.js, run on both sides);
//   - where Citadel Ares 1 is off there is no entry in the menu and the address shows the Nation page;
//   - a player starts in the simple view: a line for each division with its strength, its readiness and its refit;
//   - the expert view has the whole Order of Battle, with marks, sections, tags, self-defence and the counter table;
//   - it is drawn again as news comes in, and not under the player's hands.
// The page in a real browser, with the keyboard and on a phone, is test/ca-army-e2e.mjs's.
//   node --test test/ca-army.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import CONFIG from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { current, lazyOf, OUT } from '../tools/ca-strength-lazy.mjs';
import * as Core from '../functions/ca-strength-core.js';
import * as Srv from '../functions/ca-strength.js';
import * as Bat from '../functions/ca-battle.js';
import * as De from '../functions/ca-designs.js';
import { catOf } from '../tools/ca-div-lazy.mjs';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const J = v => JSON.parse(JSON.stringify(v)), CAT = catOf(JSON.parse(read('functions/ca-models.json')));
const VALS = { ...Object.fromEntries(Object.entries(CONFIG.entries).map(([k, x]) => [k, x.def])), ...STAND_IN };
const MIN = 60000, HOUR = 60 * MIN, NOW = Date.now(), RIFLE = 'boltRifle', TANK = 'landship';
const PART = read('game/parts/js/2027-01-09-ca-army.js'), PAGE = read('game/lazy/caarmy.js');
const text = h => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim();
const slot = (m, u, more = {}) => ({ m, x: 0, pk: Object.values(u).reduce((a, b) => a + b, 0), u, wc: 0, ...more });
/* a design with n levels bought, one section after the other (the sixth is self-defence) */
const design = (m, n) => { let r = De.blueprintOf(m); for (let i = 0; i < n; i++) r = De.designNext(r, i % 6, { sb: 0.02 }); return J(r); };
const DIVS = { D1: { b: 'b1', n: 1, s: [slot(RIFLE, { 1: 40 }, { x: 2 })] }, D2: { b: 'b1', n: 2, s: [slot(TANK, { 1: 10, 8: 20 }), slot(RIFLE, { 1: 30 })] } };
const BASES = [{ id: 'b1', c: 5, nm: 'Camp Vigil', lv: 3, at: 1, bb: { motor: { lv: 1 }, armoury: { lv: 1 } } }, { id: 'b2', c: 6, nm: 'Fort <Aquila>', lv: 1, at: 2 }];

function page({ on = true, phone = false, divs = DIVS, rs = {}, bm = { b1: 80 }, bases = BASES, des = { [TANK]: design(TANK, 7) }, marches = [], vals = {}, pop = 0, loc = 1, folds = {}, store = {}, army, head, stock = 1e6, acts = true } = {}) {
  const P = { drawn: 0, ticks: [], went: [], now: NOW, store, els: {}, on: {}, asked: [] }, V = { ...VALS, ...vals }, mods = {};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const date = { now: () => P.now };
  const all = Object.values(divs).flatMap(d => d.s).concat(Object.values(rs).flat()), units = [];
  for (const sl of all) for (const [mk, c] of Object.entries(sl.u)) units.push({ k: 'build', m: sl.m, mk: Number(mk), c });
  const CDV = { army: army === undefined ? { rv: 1, div: Object.fromEntries(Object.entries(divs).map(([k, d]) => [k, { at: 0, rd: { gr: 1, p: 9, t: NOW }, ...d }])), rs, bm } : army,
    head: head === undefined ? (units.length ? ledgerNext(ledgerEmpty(), units, { now: 1, o: 'test' }).head : ledgerEmpty()) : head, reads: 1, err: '', ui: {}, msg: '', busy: false };
  const box = {
    console, Map, Set, Object, JSON, Date: date, P, document: { hidden: false, activeElement: null, head: { appendChild: e => { P.css = e.textContent; } }, createElement: () => ({}), getElementById: () => null, querySelector: () => P.page || null, addEventListener: (t, f) => { (P.on[t] || (P.on[t] = [])).push(f); } },
    window: { EDICTUM_PROBE: () => {}, claude: { use: async () => ({ request: async q => { P.asked.push(q); return { ok: true }; } }) } }, setInterval: f => P.ticks.push(f), setTimeout,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } }, UXP: { data: { folds } }, cwmPhone: () => phone,
    S: { nation: { name: 'Valoria', loc }, uid: 'me', view: 'army', mode: 'world' }, OBS: false, PV: null, REG: { id: 'forbidden' }, caHere: () => on, LZ_API: {}, lzWait: (n, l) => `<i>wait ${n}: ${l}</i>`, lzMod: n => mods[n] || null, esc,
    quietRender: () => { P.drawn++; }, render: () => { P.drawn++; }, tutGo: (...a) => P.went.push(a), nationView: (v, now) => `<h1>The nation page</h1>${v.name} ${now > 0}`, syncInbox: n => n,
    EXT_PAGES: [], NAV_LABELS: {}, VIEWS_EXT: {}, NAV_WORDS: {}, NAV_ICONS: {}, NAV_SVG: p => `<svg>${p}</svg>`, NAV_PARENT: {}, NAV_GROUPS: [{ k: 'nation', v: ['nation', 'cities', 'stats'] }, { k: 'opts', v: ['help'] }],
    CDV, CAB: { ver: 1, mine: bases, sum: new Map() }, CAB_LV: ['', 'Outpost', 'Camp', 'Fort'], CMR: { all: new Map(marches.map(m => [m.id, m])), reads: 1, err: '' }, CRF: { des, key: 'k', reads: 1, msg: '', at: '' }, COR: { des: null, reads: 0 }, CRP: { all: [] },
    caCfg: k => (V[k] === undefined ? null : V[k]), cabMine: () => bases, cabActs: () => acts, cabLack: () => [], cabCost: () => 'a price', fmtWait: ms => Math.round(ms / MIN) + ' min', fmtPopShort: m => m + 'M', regMs: x => x / 4, cellOf: l => l, cpwLocked: () => pop, CPW_TITLES: { militia: 'Militia', standing: 'Standing Army' }, cpwTitle: () => 'militia',
    stockNow: () => ({ iron: stock, oil: stock, goods: stock }), rareNow: () => stock, num0: x => Number(x) || 0, corCost: c => ['iron', 'oil', 'goods', 'gold'].filter(k => c[k]).map(k => c[k] + ' ' + k).join(', '), list: a => a.join(', '), crfEsc: () => null,
  };
  vm.createContext(box);
  vm.runInContext('function navGroups(){return NAV_GROUPS.map(g=>({k:g.k,items:g.v.map(v=>[v,v])}));}\n' + PART + '\nObject.assign(this,{CAY,cayHere,cayOpen,cayExpert,caySig,groups:()=>navGroups()});', box);
  const lent = { ...box, toast() {}, cabPaid: () => ({}), pol: () => ({}), maxReady: () => 3, READY_BASE: 3, RESERVE_READY: 1, rsFxN: () => ({}), MAP: {}, placePhrase: c => 'on hex ' + c, nameOf: x => x, cmrDue: () => {} };
  const lazy = (n, G) => { const b = { window: {}, Date: date, document: box.document, crypto: {}, setTimeout }; b.window.claude = box.window.claude; vm.createContext(b); vm.runInContext(read(`game/lazy/${n}.js`), b); return b.window.EdictumLazy[n](G); };
  P.load = (...skip) => {
    for (const n of ['cadivcore', 'careadycore', 'camarchcore', 'castrcore', 'cabattle', 'caordercore', 'carefitcore', 'cabureaucore']) if (!skip.includes(n)) mods[n] = lazy(n, {});
    mods.cadivs = lazy('cadivs', lent); if (!skip.includes('carefits')) mods.carefits = lazy('carefits', lent); mods.caarmy = lazy('caarmy', box.LZ_API.caarmy()); return P;
  };
  P.fire = (t, sel, dataset) => { const el = { dataset, matches: () => true }; for (const f of P.on[t] || []) f({ target: { closest: s => (s.includes(sel) ? el : null) }, preventDefault() {} }); };
  return Object.assign(P, { box, mods, CDV, view: () => box.VIEWS_EXT.army(P.now), t: () => text(box.VIEWS_EXT.army(P.now)), menu: () => [...box.groups()].flatMap(g => g.items.map(x => x[0])) });
}
const expert = () => ({ 'statehood.armyView': 'expert' });
/* one division's line in the simple view; one fold of the expert view, by its key, with what is in it */
const row = (h, id) => { const i = h.indexOf(`<li class="cay-d" data-id="${id}">`); assert.ok(i >= 0, 'a line for ' + id); return h.slice(i, h.indexOf('</li>', i)); };
const fold = (h, k) => { const i = h.indexOf(`data-uxk="${k}"`); assert.ok(i >= 0, 'a fold ' + k); let n = 1, j = i; while (n && j >= 0) { const o = h.indexOf('<details', j + 1), c = h.indexOf('</details>', j + 1); if (o >= 0 && o < c) { n++; j = o; } else { n--; j = c; } } return h.slice(h.lastIndexOf('<', i), j); };

test('one strength formula: the page’s copy is current, has no import, and its constants are the server’s', () => {
  assert.equal(read(OUT), current(), 'game/lazy/castrcore.js is current: run node tools/ca-strength-lazy.mjs');
  assert.throws(() => lazyOf("import x from './y.js';\nexport const A = 1;"), /imports something/);
  assert.deepEqual([...Core.STR_BRANCHES], [...Bat.BRANCHES]); assert.equal(Core.STR_TIERS, Bat.TIERS); assert.equal(Core.STR_BANDS, Srv.EXP_BANDS.length); assert.equal(Core.STR_DEFENCE, De.SELF_DEFENCE); assert.equal(Core.STR_LEVELS, De.LEVELS);
  for (const k of ['STR_KEYS', 'strCfg', 'moraleOf', 'expOf', 'specOf']) assert.equal(Srv[k], Core[k], k + ' is the same one');
  for (const k of Core.STR_KEYS) { assert.ok(CONFIG.entries[k], k); assert.ok(!CONFIG.entries[k].secret, k + ' is not secret: the page may know it'); }
  assert.equal(Core.strOk(Core.strCfg(k => STAND_IN[k] ?? VALS[k]).cfg), true); assert.equal(Core.strOk(Core.strCfg(() => null).cfg), false);
});

test('the strength of every division is the server’s, whatever it is made of', () => {
  let s = 806; const rnd = n => { s = (s * 1103515245 + 12345) % 2147483648; return s % n; };
  const models = Object.keys(CAT).filter(m => ['infantry', 'tanks', 'artillery'].includes(CAT[m].branch)), some = models.filter(m => De.blueprintOf(m));
  for (let i = 0; i < 25; i++) {
    const des = {}, divs = {}, bm = { b1: rnd(101) };
    for (let d = 1; d <= 4; d++) divs['D' + d] = { b: d % 2 ? 'b1' : 'b2', n: d, s: Array.from({ length: rnd(5) }, () => {
      const m = rnd(3) ? some[rnd(some.length)] : models[rnd(models.length)];
      if (!des[m] && rnd(4)) des[m] = De.blueprintOf(m) ? design(m, rnd(20)) : { br: CAT[m].branch, tier: CAT[m].tier, mark: 2, mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] }, 2: { sb: 0.04, sec: [1, 0, 0, 0, 0, 0] } } };
      return slot(m, { 1: 1 + rnd(40), ...(rnd(2) ? { 2: 1 + rnd(30) } : {}) }, { x: rnd(41) / 10 });
    }) };
    const P = page({ divs, bm, des }).load(), ui = P.mods.caarmy, L = P.mods.cadivs.layout(), F = ui.facts(); assert.equal(F.why, '');
    /* as the server loads them: a blueprint for each tier I model it has no record of */
    const known = { ...des }; for (const m of some) if (!known[m]) known[m] = De.blueprintOf(m);
    const A = Srv.armyOf(P.CDV.head, known, P.CDV.army, Srv.strCfg(k => VALS[k]).cfg);
    for (const [id, d] of Object.entries(L.divs)) assert.ok(Math.abs(ui.strength(F, d) - A.divs[id].s) < 1e-9, `${id}: ${ui.strength(F, d)} is ${A.divs[id].s}`);
  }
});

test('dark: where Citadel Ares 1 is off there is no entry in the menu, the address shows the Nation page, and nothing is drawn or fetched', () => {
  const P = page({ on: false }); assert.deepEqual(P.menu(), ['nation', 'cities', 'stats', 'help']); assert.equal(P.view(), '<h1>The nation page</h1>Valoria true');
  assert.equal(P.box.NAV_PARENT.army, 'nation'); for (const f of P.ticks) f(); P.fire('click', 'cay-view', { act: 'cay-view', k: 'expert' }); assert.equal(P.drawn, 0); assert.deepEqual(P.store, {});
  for (const over of [{ OBS: true }, { PV: {} }]) { const Q = page(); Object.assign(Q.box, over); assert.equal(Q.box.cayHere(), false); assert.ok(!Q.menu().includes('army')); }
  assert.doesNotMatch(PART, /@eager/, 'it is no part of the start-up'); assert.match(PART, /caHere\('ca1'\)/);
});

test('on: in the menu after Cities; it waits for its pages, then says whose army this is', () => {
  const P = page(); assert.deepEqual(P.menu(), ['nation', 'cities', 'army', 'stats', 'help']); assert.equal(P.box.NAV_LABELS.army, 'Armed Forces'); assert.equal(P.box.NAV_PARENT.army, undefined); assert.deepEqual([...P.box.EXT_PAGES], ['army']);
  assert.match(P.view(), /^<header class="vh" data-ca="ca1">[\s\S]*<h1>Armed Forces<\/h1><\/header><i>wait caarmy: your armed forces<\/i>$/); P.load();
  const h = P.view(); assert.match(h, /<div class="cay" data-ca="ca1">/); assert.match(text(h), /^Ministry of war Armed Forces The whole world knows you as a Militia\. Here is all you have under arms\. \d+ strength 2 divisions 100 units \d+ of \d+ readiness points View Simple Expert Your divisions/);
  assert.match(P.css, /@media \(max-width:700px\)/);
});

test('simple is what a player starts with: a line for each division, in order, with strength, readiness and refit', () => {
  const P = page({ divs: { ...DIVS, D3: { b: 'b2', n: 3, s: [], rd: { gr: 1, p: 1, t: NOW } } } }).load(), h = P.view(), ui = P.mods.caarmy, F = ui.facts();
  assert.match(h, /id="cay-v-simple"[^>]*aria-pressed="true"/); assert.match(h, /id="cay-v-expert"[^>]*aria-pressed="false"/);
  assert.equal(h.split('<li class="cay-d"').length, 4); assert.ok(h.indexOf('data-id="D1"') < h.indexOf('data-id="D2"') && h.indexOf('data-id="D2"') < h.indexOf('data-id="D3"'));
  const r1 = text(row(h, 'D1')), r2 = text(row(h, 'D2')), L = P.mods.cadivs.layout();
  assert.match(r1, /^1st Division Infantry Camp Vigil, at its base · 40 squads \d+ strength Readiness: 3 of 3 · ready Up to date$/); assert.match(r1, new RegExp(` ${Math.round(ui.strength(F, L.divs.D1))} strength`));
  assert.match(r2, /^2nd Division .+ Camp Vigil, at its base · 60 units \d+ strength Readiness: 3 of 3 · ready Refit 1 battalion: /);
  assert.match(text(row(h, 'D3')), /3rd Division .+ Fort &lt;Aquila&gt;, at its base · 0 units 0 strength Readiness: 1 of \d · next in \d+ min No battalions yet$/);
  /* none of what the expert view is for */
  assert.doesNotMatch(h, /cdv-bats|cay-secs|cay-tags|<table|Mk \d|Order of Battle/);
});

test('its Refit button is the refit’s own, and it says why there is none', () => {
  const P = page().load(), h = row(P.view(), 'D2'), L = P.mods.cadivs.layout(), D2 = { ...L.divs.D2, id: 'D2' };
  assert.match(h, /<button type="button" class="btn small" id="crf-b-D2" data-crf="go" data-at="\{&quot;d&quot;:&quot;D2&quot;\}" aria-label="Refit the 2nd Division">Refit<\/button>/); assert.equal(P.mods.carefits.brief(L, D2).k, 'due');
  /* too little in stock: there, and not to be pressed */
  assert.match(row(page({ stock: 0 }).load().view(), 'D2'), /data-crf="go"[^>]* disabled>Refit</);
  /* in refit; away on a march; for a visitor no button */
  const far = { to: 8, n: 0, s: NOW - MIN, ms: 30 * MIN, id: 'cfA1b2C3d4E5_0', u: { 1: 10 }, p: {}, at: 1, cv: 1, due: 'x' }, busy = page({ divs: { D2: { b: 'b1', n: 2, s: [slot(TANK, { 1: 10 }, { rf: far })] } } }).load();
  assert.match(text(row(busy.view(), 'D2')), /in refit · 10 tanks .+ In refit, done in 29 min$/); assert.doesNotMatch(row(busy.view(), 'D2'), /data-crf/);
  const gone = page({ divs: { D2: { ...DIVS.D2, mr: 'M1' } }, marches: [{ id: 'M1', st: 'go', k: 'at', div: 'D2', b: 'b1', h: [5, 6], at: [NOW - 1, NOW + HOUR], end: NOW + HOUR, to: 6 }] }).load();
  assert.match(text(row(gone.view(), 'D2')), /on its way to attack · .+ That division is away on a march: units are refitted at their base alone\.$/);
  assert.doesNotMatch(row(page({ acts: false }).load().view(), 'D2'), /data-crf/);
  assert.match(text(row(page({ divs: { D2: { ...DIVS.D2, b: 'gone' } } }).load().view(), 'D2')), /at the capital, with no base · .+ Without a base it cannot be refitted$/);
  /* while the refits' page or the designs are on their way the line says no more than it knows */
  assert.match(text(row(page().load('carefits').view(), 'D2')), /…$/);
  const wait = page({ des: null }).load().t(); assert.match(wait, /– strength/); assert.match(wait, /Your designs are being read, for the strength of each division/);
});

test('where a division is, in a few words', () => {
  const say = (d, m) => { const P = page({ divs: { D1: { ...DIVS.D1, ...d } }, marches: m ? [{ id: 'M1', div: 'D1', b: 'b1', h: [5, 6], at: [1, NOW + HOUR], end: NOW + HOUR, to: 6, ...m }] : [] }).load(); return P.mods.caarmy.state({ ...P.mods.cadivs.layout().divs.D1, id: 'D1' }); }, mr = { mr: 'M1' };
  assert.equal(say({}), 'at its base'); assert.equal(say({ b: 'gone' }), 'at the capital, with no base'); assert.equal(say(mr, { st: 'go', k: 'mv' }), 'on a march'); assert.equal(say(mr, { st: 'go', k: 'at' }), 'on its way to attack'); assert.equal(say(mr, { st: 'back' }), 'on its way home');
  assert.equal(say(mr, { st: 'done', hd: true }), 'holding a hex'); assert.equal(say(mr, { st: 'done', hd: true, sg: 'x' }), 'besieging a base'); assert.equal(say(mr, null), 'on a march');
});

test('the switch: expert, kept on this device, and back', () => {
  const P = page().load(); P.fire('click', 'cay-view', { act: 'cay-view', k: 'expert' }); assert.equal(P.drawn, 1); assert.deepEqual(P.store, { 'statehood.armyView': 'expert' });
  assert.match(P.view(), /id="cay-v-expert"[^>]*aria-pressed="true"/); assert.match(P.t(), /Order of Battle/); assert.doesNotMatch(P.view(), /class="cay-d"/);
  P.fire('click', 'cay-view', { act: 'cay-view', k: 'simple' }); assert.deepEqual(P.store, {}); assert.match(P.t(), /Your divisions/);
  P.fire('click', 'cay-divs', { act: 'cay-divs' }); P.fire('click', 'cay-bases', { act: 'cay-bases' }); assert.deepEqual(J(P.went), [['cities', '', 'cdv-sec'], ['cities', '', 'cab-sec']]);
});

test('expert: the Order of Battle as a tree of bases, divisions and battalions, each with its strength', () => {
  const P = page({ store: expert(), rs: { b1: [slot(RIFLE, { 1: 12 })] } }).load(), h = P.view(), ui = P.mods.caarmy, F = ui.facts(), L = P.mods.cadivs.layout(), n = x => String(Math.round(x));
  const b1 = fold(h, 'b:b1'), b2 = fold(h, 'b:b2'), d1 = fold(h, 'd:D1'), d2 = fold(h, 'd:D2'), r = fold(h, 'r:b1');
  assert.ok(b1.includes(d1) && b1.includes(d2) && b1.includes(r), 'its divisions and its reserve stand under their base'); assert.ok(!b2.includes('data-uxk="d:'));
  const all = ui.strength(F, L.divs.D1) + ui.strength(F, L.divs.D2) + ui.strength(F, { s: L.rs.b1, b: 'b1' });
  assert.match(text(b1), new RegExp(`^Camp Vigil Fort 2 of 3 divisions · strength ${n(all)} · morale 80 of 100 1st Division Infantry strength ${n(ui.strength(F, L.divs.D1))} · readiness 3 of 3 · 1 battalion · at its base `));
  assert.match(text(b2), /^Fort &lt;Aquila&gt; Outpost 0 of 1 division · strength 0 Reserve no battalions/, 'no morale is kept of it yet, and its name is a word, not markup');
  /* a battalion: its experience (its own line), and its strength mark by mark, each with its sections */
  assert.match(text(d2), /Landship .*Mk 1 · 10 tanks · strength \d+ · as drawn, no section upgraded Mk 8 · 20 tanks · strength \d+ /); assert.match(d2, /<ul class="cay-secs">/); assert.match(text(d2), /: level 2 of 5/); assert.match(text(d1), /Bolt-action rifle/);
  /* the whole of its card: the same orders as on the Cities page */
  const card = P.mods.cadivs.card(L, P.mods.cadivs.limits(), { ...L.divs.D1, id: 'D1' }); for (const a of [...card.matchAll(/data-cdv="[a-z-]+"/g)].map(x => x[0])) assert.ok(d1.includes(a), a);
  assert.match(card, /<b>1st Division<\/b>/); assert.doesNotMatch(d1.slice(d1.indexOf('</summary>')), /<b>1st Division<\/b>/, 'its name once: in the line that opens it');
  assert.match(text(r), /^Reserve strength \d+ · 1 battalion .+Form a division$/);
});

test('expert: what a division is strong and weak at as tags, and the self-defence it carries and lacks', () => {
  const P = page({ store: expert() }).load(), tags = h => h.slice(h.indexOf('<ul class="cay-tags"'), h.indexOf('</ul>', h.indexOf('<ul class="cay-tags"'))), d1 = tags(fold(P.view(), 'd:D1')), d2 = fold(P.view(), 'd:D2');
  assert.match(d1, /<li class="up">Strong in the mountains<\/li>/); assert.match(d1, /<li class="dn">Weak against aircraft<\/li>/); assert.match(text(d1), /Strong: Veteran troops/); assert.match(text(tags(d2)), /Weak: untried: no battle experience yet$/); assert.doesNotMatch(d2, /<b>Strong:<\/b>/);
  /* the lowest among a model's units counts: ten of the tanks are still Mk 1 */
  assert.match(text(d2), /Self-defence Landship: none yet, still without smoke launchers\. .+: none yet, still without steel helmets\./i);
  const all8 = page({ store: expert(), divs: { D2: { b: 'b1', n: 2, s: [slot(TANK, { 8: 20 })] } } }).load(); assert.match(text(fold(all8.view(), 'd:D2')), /Self-defence Landship: smoke launchers \(level 1 of 5\), still without spaced armour\./i);
  const top = design(TANK, 30), k = Object.keys(top.mk).at(-1), full = page({ store: expert(), des: { [TANK]: top }, divs: { D2: { b: 'b1', n: 2, s: [slot(TANK, { [k]: 20 })] } } }).load(); assert.match(text(fold(full.view(), 'd:D2')), /anti-drone jammer \(level 5 of 5\)\./i); assert.doesNotMatch(text(fold(full.view(), 'd:D2')), /still without/);
});

test('expert: divisions with no base have a place of their own, and the counter table is the formula’s', () => {
  const P = page({ store: expert(), divs: { D1: { ...DIVS.D1, b: 'gone' } } }).load(), h = P.view(), cap = fold(h, 'b:capital');
  assert.match(text(cap), /^At the capital 1 division with no base Their base fell, and no other had room\..+ 1st Division .+ at the capital, with no base/);
  const c = h.slice(h.indexOf('id="cay-c-h"')), pc = v => { const p = Math.round(v * 100); return !p ? '– no difference' : (p > 0 ? '+' : '−') + Math.abs(p) + '%'; };
  assert.equal((c.match(/<table/g) || []).length, 2); assert.equal((c.match(/<th scope="row">/g) || []).length, 6); assert.match(text(c), /Against another branch Yours Infantry Tanks Artillery Infantry /);
  for (const b of ['infantry', 'tanks', 'artillery']) assert.match(text(c), new RegExp(`${b[0].toUpperCase() + b.slice(1)} ${VALS['battle.counter.' + b].slice(0, 3).map(pc).join(' ').replace(/[+]/g, '\\+')}`), b);
  assert.match(text(page({ store: expert(), vals: { 'battle.counter.tanks': null, 'battle.terrain.tanks': null } }).load().view()), /Counter table The numbers of the battle formula are not set yet\./);
});

test('what is open: bases where there is room, or the only one; divisions folded; and what the player chose', () => {
  const open = (o = {}) => [...page({ store: expert(), ...o }).load().view().matchAll(/<details class="[^"]*" data-uxk="([^"]+)"( open)?>/g)].filter(m => m[2]).map(m => m[1]);
  assert.deepEqual(open(), ['b:b1', 'b:b2']); assert.deepEqual(open({ phone: true }), []); assert.deepEqual(open({ phone: true, bases: BASES.slice(0, 1) }), ['b:b1']);
  assert.deepEqual(open({ folds: { 'native:army:b:b1': true, 'native:army:d:D2': false } }), ['d:D2', 'b:b2']);
});

test('before there is an army: not on the map, no base, too few people, still being read, a number not set', () => {
  assert.match(page({ loc: -1 }).load().t(), /Valoria is not on the map yet, so it has no armed forces\.$/);
  const none = page({ divs: {}, bases: [] }).load(); assert.match(none.t(), /begin with a military base: a division comes with it\. You have no military base yet\. Found one on the Cities page$/); assert.doesNotMatch(none.view(), /cay-sw/);
  const small = page({ divs: {}, bases: [], pop: 10 }).load(); assert.match(small.t(), /Your armed forces begin at 10M people, with your first military base\./); assert.doesNotMatch(small.view(), /data-act="cay-bases"/);
  assert.match(page({ army: null }).load().t(), /Your armed forces are being read…$/); const bad = page({ head: null }); bad.CDV.err = 'Your divisions could not be read just now.'; assert.match(bad.load().t(), /Your divisions could not be read just now\.$/);
  const idle = page({ divs: {} }).load(); assert.match(idle.t(), /You have no division yet\. Form one from the battalions in a base’s reserve\. Go to your bases/);
  const unset = page({ vals: { 'battle.tier.base': null } }).load(); assert.match(unset.t(), /– strength .+Strength is not worked out yet: its numbers are not all set\./);
  const msg = page(); msg.CDV.msg = 'A <b>word</b> from the server.'; assert.match(msg.load().view(), /<p class="war-msg" role="alert">A &lt;b&gt;word&lt;\/b&gt; from the server\.<\/p>/);
});

test('news draws it again at once, a new minute when the player is at nothing on it, and a hidden or other page never', () => {
  const P = page().load(), tick = () => { for (const f of P.ticks) f(); }; P.view(); tick(); assert.equal(P.drawn, 0, 'nothing new');
  P.CDV.reads++; tick(); assert.equal(P.drawn, 1); P.view(); tick(); assert.equal(P.drawn, 1);
  P.now += MIN; tick(); assert.equal(P.drawn, 2); P.view(); P.now += MIN;
  P.CDV.ui = { form: 'move' }; tick(); assert.equal(P.drawn, 2, 'a form is open'); P.CDV.ui = {}; const at = {}; P.box.document.activeElement = at; P.page = { contains: e => e === at }; tick(); assert.equal(P.drawn, 2, 'the focus is in it');
  P.box.CRF.reads++; tick(); assert.equal(P.drawn, 3, 'news all the same'); P.view(); P.box.document.activeElement = null; P.now += MIN; P.box.document.hidden = true; tick(); P.box.document.hidden = false; P.box.S.view = 'cities'; tick(); assert.equal(P.drawn, 3);
});

test('the ways in, and the documents', () => {
  assert.match(read('game/lazy/cadivs.js'), /data-act="go" data-v="army"/); assert.match(read('game/lazy/capower.js'), /data-act="go" data-v="army"/); assert.match(read('game/parts/js/2026-12-23-ca-refits.js'), /S\.view==='army'/, 'the designs are followed while the page is open');
  assert.doesNotMatch(PART, /onSnapshot|\.request\(/, 'it follows and sends nothing of its own'); assert.doesNotMatch(PAGE, /onSnapshot|\.request\(/);
  for (const f of ['ca-army', 'ca-strength', 'ca-divisions', 'ca-refits', 'ca-power', 'game-source']) assert.match(read(`docs/${f}.md`), /ca-army|caarmy/, f);
});
