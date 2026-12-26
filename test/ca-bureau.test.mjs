// The Design Bureau page (#812; docs/ca-bureau.md; game/parts/js/2026-12-20-ca-bureau.js, game/lazy/cabureau.js and
// game/lazy/cabureaucore.js). These tests check:
//   - the catalogue names each office's five design phases, its finale and its five combat sections (ideas 65 and 67),
//     and self-defence for every design; a catalogue that gets one wrong is refused;
//   - the page's catalogue (the lazy page cabureaucore) is current: the server's offices, models and blueprints;
//   - the page: both offices, each laid out like the Research Lab (a drawing, the phases, the progress), the blueprints
//     at Mk 1, a design record's mark and levels, a model not designed yet, the tabs by click and by keyboard;
//   - the stub: dark in a real region (no menu entry, the address opens the nation's page, nothing read), and in the
//     Forbidden Reach the menu entry, the address #designbureau/<office>, and the records followed only while the page
//     is open, by name.
// In a browser: test/ca-bureau-e2e.mjs (npm run test:ca-bureau); real regions in the suite ca-dark.
//   node --test test/ca-bureau.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import CATALOGUE from '../functions/ca-models.json' with { type: 'json' };
import * as Mo from '../functions/ca-models.js';
import * as De from '../functions/ca-designs.js';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-bureau-lazy.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const PART = read('game/parts/js/2026-12-20-ca-bureau.js'), PAGE = read('game/lazy/cabureau.js'), CORE = read(LAZY);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function roman(v) { let o = ''; for (const [k, r] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (v >= k) { o += r; v -= k; } return o; }
function lazy(src, name, G = {}) {
  const box = { window: {} };
  vm.createContext(box);
  vm.runInContext(src, box);
  return box.window.EdictumLazy[name](G);
}
const K = lazy(CORE, 'cabureaucore'), kit = lazy(read('game/lazy/cakit.js'), 'cakit', {}); // the drawings: test/ca-kits.test.mjs
const text = h => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('the catalogue names each office’s phases, finale and combat sections, and self-defence for every design', () => {
  assert.deepEqual(Mo.modelsCheck(CATALOGUE), []);
  assert.deepEqual([...Mo.DRAWN_OFFICES], ['arms', 'tanks'], 'the offices the Bureau can open; artillery’s come with #874');
  const T = Mo.WORKSHOPS.tanks, A = Mo.WORKSHOPS.arms;
  assert.deepEqual([...T.phases], ['Chassis', 'Tracks and wheels', 'Engine', 'Armoured hull', 'Turret, cannon and crew'], 'idea 65');
  assert.equal(T.finale, 'Rollout');
  assert.deepEqual([...A.phases], ['Barrel', 'Action', 'Stock', 'Sight', 'Magazine'], 'idea 65');
  assert.equal(A.finale, 'Test firing');
  assert.deepEqual(T.sections.map(s => s.name), ['Tracks and wheels', 'Cannon', 'Engine', 'Armour', 'Cockpit'], 'idea 67');
  assert.deepEqual(A.sections.map(s => s.name), ['Barrel', 'Action', 'Stock', 'Sight', 'Magazine'], 'idea 67');
  assert.equal(Mo.SELF_DEFENCE_SECTION.name, 'Self-defence');
  assert.equal(Mo.PHASES, 5); assert.equal(Mo.COMBAT_SECTIONS, De.COMBAT, 'five combat sections, as the design records hold');
  assert.equal(De.SECTIONS, Mo.COMBAT_SECTIONS + 1, 'and self-defence the sixth');
  /* what the check refuses */
  const C = () => structuredClone(CATALOGUE);
  const one = (f, rx) => { const c = C(); f(c); assert.match(Mo.modelsCheck(c).join(' | '), rx); };
  one(c => { c.workshops.tanks.phases.pop(); }, /tanks: 5 design phases/);
  one(c => { c.workshops.arms.phases[2] = ' '; }, /arms: 5 design phases/);
  one(c => { delete c.workshops.tanks.finale; }, /tanks: phases, finale and sections come together/);
  one(c => { c.workshops.tanks.sections[1] = { name: 'Cannon' }; }, /tanks: 5 combat sections, each \{name, aim\}/);
  one(c => { c.workshops.artillery.finale = 'Proof firing'; }, /artillery: phases, finale and sections come together/);
  one(c => { delete c.selfDefence; }, /selfDefence: a section/);
});

test('the page’s catalogue is current: the server’s offices, models and blueprints', () => {
  assert.equal(CORE, lazyNow(), `${LAZY} is not current: run node tools/ca-bureau-lazy.mjs`);
  assert.deepEqual(Object.keys(K.OFFICES), [...Mo.DRAWN_OFFICES]);
  for (const w of Mo.DRAWN_OFFICES) {
    assert.equal(K.OFFICES[w].name, Mo.WORKSHOPS[w].name);
    assert.deepEqual([...K.OFFICES[w].tiers.flat().map(m => m.id)], Mo.WORKSHOPS[w].tiers.flat().map(m => m.id));
  }
  assert.deepEqual(JSON.parse(JSON.stringify(K.BLUEPRINTS)), JSON.parse(JSON.stringify(De.BLUEPRINTS)));
  assert.deepEqual([K.SECTIONS, K.COMBAT, K.LEVELS, K.MARK_MAX, K.PHASES], [6, 5, 5, 31, 5]);
  assert.ok(Object.isFrozen(K.OFFICES.tanks.tiers[0][0]), 'frozen');
  /* every office the page opens is one the catalogue draws, with a tier I blueprint */
  const tabs = PART.match(/const CDB_TABS=(\[[^\]]*\]);/);
  assert.ok(tabs, 'the stub lists its offices');
  for (const w of JSON.parse(tabs[1].replace(/'/g, '"'))) {
    assert.ok(Mo.DRAWN_OFFICES.includes(w), w);
    assert.ok(De.BLUEPRINT_SHOPS.includes(w), w + ' has a blueprint');
  }
});

/* the page, with what the game lends it */
function page(des = {}) {
  const CDB = { tab: 'tanks', sel: {}, des, key: '', off: [], reads: 0, err: '' }, drawn = { n: 0 }, shown = [];
  const G = { S: { view: 'designbureau' }, CDB, CDB_TABS: ['tanks', 'arms'], esc, roman, render: () => { drawn.n++; },
    lzMod: n => (n === 'cabureaucore' ? K : n === 'cakit' ? kit : null), cdbShow: t => { shown.push(t); CDB.tab = t; } };
  const ui = lazy(PAGE, 'cabureau', G);
  return { ui, CDB, drawn, shown };
}
/* the phases whose parts the large drawing shows so (the kits: test/ca-kits.test.mjs) */
const phasesIn = (h, c) => [...new Set([...h.slice(h.indexOf('cdb-fig'), h.indexOf('cdb-prog')).matchAll(new RegExp(`class="cak-p ${c}" data-k="[a-z]+" data-p="(\\d)"`, 'g'))].map(m => +m[1]))].sort();
const click = (P, data) => P.ui.on({}, { dataset: data });

test('both offices, laid out like the Research Lab: the drawing, the phases and the progress, the blueprint at Mk 1', () => {
  const P = page();
  const h = P.ui.view();
  assert.match(h, /^<div class="cdb" id="cdb" data-ca="ca1" data-tab="tanks">/, 'marked as ca1’s, for the gate’s check');
  assert.match(h, /<h1>Design Bureau<\/h1>/);
  assert.match(h, /role="tablist" aria-label="Design offices"/);
  assert.match(h, /id="cdb-tab-tanks" data-cdb="tab" data-v="tanks" aria-selected="true"[^>]*>Tank Design Office</);
  assert.match(h, /id="cdb-tab-arms" data-cdb="tab" data-v="arms" aria-selected="false"[^>]*>Small Arms Design Office</);
  assert.match(h, /class="section rs-box rs-labhead cdb-head"/, 'the Research Lab’s head: one large drawing beside its words');
  assert.match(h, /<svg class="cak cak-pt" viewBox="0 0 320 200" role="img" aria-label="Landship, Mk 1: 5 of 5 phases drawn">/);
  assert.deepEqual(phasesIn(h, 'done'), [0, 1, 2, 3, 4], 'every part of the drawing done');
  const t = text(h);
  assert.match(t, /Tank Design Office · Tier I · Balanced Landship Mk 1 Blueprint Every nation holds the Landship as a blueprint/);
  assert.match(t, /Upgrades 0 of 30 levels · Mk 1 of 31/, 'the progress under the drawing');
  assert.match(h, /<ol class="rs-steps">/, 'the stages, as the lab’s');
  assert.match(t, /✓ Chassis Phase 1 of 5 ✓ Tracks and wheels Phase 2 of 5 ✓ Engine Phase 3 of 5 ✓ Armoured hull Phase 4 of 5 ✓ Turret, cannon and crew Phase 5 of 5 ✓ Rollout/);
  assert.match(t, /All 5 phases drawn The Landship is ready to build/);
  assert.match(t, /Tracks and wheels Mobility .* As drawn/);
  assert.equal((h.match(/class="cdb-sec"/g) || []).length, 6, 'six sections');
  assert.match(t, /Self-defence Fewer losses and weaknesses/);
  assert.match(t, /Tier I Landship Balanced · Blueprint · Mk 1 Tier II Cavalry tank Offensive · Not designed yet Infantry tank Defensive · Not designed yet Tier III Assault gun/);
  /* the other office */
  click(P, { cdb: 'tab', v: 'arms' });
  assert.deepEqual(P.shown, ['arms']);
  const a = P.ui.view(), ta = text(a);
  assert.match(a, /data-tab="arms"/);
  assert.match(a, /id="cdb-p-arms" role="tabpanel" aria-labelledby="cdb-tab-arms" data-office="arms" data-model="boltRifle"/);
  assert.match(ta, /Small Arms Design Office · Tier I · Balanced Bolt-action rifle Mk 1 Blueprint/);
  assert.match(ta, /✓ Barrel .* ✓ Magazine Phase 5 of 5 ✓ Test firing/);
  assert.match(ta, /Sight Aim at a distance/);
});

test('a design record: its mark, its levels grey to gold; a malformed one reads as the blueprint', () => {
  const rec = { ws: 'tanks', br: 'tanks', tier: 1, m: 'landship', sec: [2, 0, 0, 5, 0, 1], mark: 9, mk: {} };
  const P = page({ landship: rec });
  const h = P.ui.view(), t = text(h);
  assert.match(t, /Landship Mk 9 Your design Your engineers have brought the Landship to Mk 9: 8 of its 30 levels bought/);
  assert.match(t, /8 of 30 levels · Mk 9 of 31/);
  assert.match(h, /aria-label="Tracks and wheels: level 2 of 5, green"><span class="cdb-pip l1"><\/span><span class="cdb-pip l2"><\/span><span class="cdb-pip"><\/span>/);
  assert.match(t, /Armour Protection and fewer losses Level V · Gold/);
  assert.match(t, /Self-defence Fewer losses and weaknesses: smoke launchers Level I · Grey/);
  assert.match(t, /Landship Balanced · Mk 9/, 'the model’s card');
  assert.match(h, /aria-label="Landship, Mk 9: 5 of 5 phases drawn"/);
  /* one that is not the model's record, or has no levels, is not taken */
  for (const bad of [{ ...rec, m: 'boltRifle' }, { ...rec, sec: [1, 2] }, { ...rec, mark: '9' }]) {
    const Q = page({ landship: bad });
    assert.match(text(Q.ui.view()), /Landship Mk 1 Blueprint/, JSON.stringify(bad));
  }
  /* while the records are read, and when they cannot be */
  const R = page(null);
  assert.match(text(R.ui.view()), /Landship Mk 1 Blueprint .* Reading your designs…/);
  R.CDB.err = 'Your designs could not be read just now.';
  assert.match(R.ui.view(), /<p class="hint dn" role="alert">Your designs could not be read just now\.<\/p>/);
});

test('a model not designed yet: its phases still to come, the drawing dashed', () => {
  const P = page();
  click(P, { cdb: 'model', w: 'tanks', m: 'cavalryTank' });
  assert.equal(P.CDB.sel.tanks, 'cavalryTank'); assert.equal(P.drawn.n, 1, 'drawn again');
  const h = P.ui.view(), t = text(h);
  assert.match(h, /data-model="cavalryTank"/);
  assert.match(h, /class="cdb-model on later" data-cdb="model" data-w="tanks" data-m="cavalryTank" aria-pressed="true"/);
  assert.match(t, /Tank Design Office · Tier II · Offensive Cavalry tank Not designed yet Your engineers have not drawn the Cavalry tank yet\. It is built in 5 design phases, each paid in materials, and the rollout names it\. Every model can be built side by side\./);
  assert.match(t, /Design 0 of 5 phases drawn/);
  assert.deepEqual([phasesIn(h, 'todo'), phasesIn(h, 'done')], [[0, 1, 2, 3, 4], []], 'every part still to draw');
  assert.match(h, /aria-label="Cavalry tank: 0 of 5 phases drawn"/);
  assert.match(h, /NOT YET DRAWN · TIER II/);
  assert.match(t, /1 Chassis Phase 1 of 5 .* ★ Rollout/);
  assert.match(t, /0 of 5 phases drawn The design phases are not ready yet: their times and prices are still being set\./, 'until the portal sets them (test/ca-phases.test.mjs draws the rest)');
  assert.doesNotMatch(t, /Your design|Mk 1 of 31|Upgrades \d/, "no mark or upgrades for a model not held");
  /* a click on a model of another office, or none at all, changes nothing */
  click(P, { cdb: 'model', w: 'tanks', m: 'boltRifle' }); click(P, { cdb: 'model', w: 'navy', m: 'x' });
  assert.equal(P.CDB.sel.tanks, 'cavalryTank'); assert.equal(P.drawn.n, 1);
  /* each office keeps its own choice */
  P.CDB.tab = 'arms';
  assert.match(P.ui.view(), /data-model="boltRifle"/);
});

test('the tabs by keyboard: arrows go round, Home and End', () => {
  const P = page(), keys = [];
  const k = (key, v) => P.ui.key({ key, preventDefault() { keys.push(key); } }, { dataset: { cdb: 'tab', v } });
  k('ArrowRight', 'tanks'); k('ArrowRight', 'arms'); k('ArrowLeft', 'tanks'); k('End', 'tanks'); k('Home', 'arms'); k('a', 'tanks');
  assert.deepEqual(P.shown, ['arms', 'tanks', 'arms', 'arms', 'tanks']);
  assert.deepEqual(keys, ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'End', 'Home'], 'other keys are left alone');
});

/* the stub, run with a stand-in of the game: the menu, the address, the listener */
function game({ reach }) {
  const listen = [], went = [], ctx = vm.createContext({
    S: { db: null, uid: 'me', nation: { name: 'Ownerland' }, view: 'nation' }, REG: { id: reach ? 'forbidden' : 'meridian' }, OBS: null, PV: null,
    caHere: p => reach && p === 'ca1', esc, roman, render: () => {}, lzWait: (n, l) => `<wait ${n}: ${l}>`, lzMod: () => null,
    LZ_API: {}, EXT_PAGES: [], NAV_LABELS: {}, NAV_WORDS: {}, NAV_ICONS: {}, VIEWS_EXT: {}, NAV_SVG: p => '<svg>' + p + '</svg>',
    NAV_GROUPS: [{ k: 'nation', l: 'Your nation', v: ['nation', 'issues', 'cities', 'research', 'stats'] }, { k: 'other', l: 'Other', v: [] }],
    location: { hash: '' }, history: { state: null, replaceState(s, t, h) { ctx.location.hash = h; } },
    document: { addEventListener() {} }, window: {}, setTimeout: f => f(), console,
    COMMIT_HOOKS: [], NORM_HOOKS: [], caCfg: () => undefined, regMs: ms => ms, toast() {}, list: a => a.join(', '), lacking: () => [],
    cabCost: () => '', stockNow: () => ({}), rareNow: () => 0, num0: x => Number(x) || 0, cabSaved: async () => true
  });
  vm.runInContext(`
    function navGroups(){return NAV_GROUPS.map(g=>({...g,items:g.v.concat(EXT_PAGES.filter(p=>!NAV_GROUPS.some(x=>x.v.includes(p)))).map(v=>[v,NAV_LABELS[v]||v])}));}
    function uxHashView(h){return h;}
    function go(v){S.view=v;this.went&&this.went.push(v);}
    function shell(){return 'shell';}
  ` + PART + '\n;this.X={CDB,CDB_TABS,cdbOn,cdbFollow,cdbStop,cdbShow};', ctx);
  const db = { collection: path => ({ limit: n => ({ as: name => ({ onSnapshot: (ok, no) => { const l = { path, n, name, ok, no, on: true }; listen.push(l); return () => { l.on = false; }; } }) }) }) };
  ctx.went = went;
  return { ctx, X: ctx.X, listen, db };
}
const items = g => g.flatMap(x => x.items.map(([v]) => v));

test('dark in a real region: no menu entry, the address opens the nation’s page, nothing read', () => {
  const G = game({ reach: false }), c = G.ctx;
  c.S.db = G.db;
  assert.ok(c.EXT_PAGES.includes('designbureau'), 'a page of the game, as Research is');
  assert.equal(items(c.navGroups()).includes('designbureau'), false, 'but not in the menu here');
  assert.equal(c.uxHashView('designbureau'), 'nation');
  assert.equal(c.uxHashView('designbureau/arms'), 'nation');
  assert.equal(c.uxHashView('cities'), 'cities', 'other addresses as they were');
  c.go('designbureau'); assert.equal(c.S.view, 'nation', 'go takes it to the nation’s page');
  c.S.view = 'designbureau';
  assert.equal(c.VIEWS_EXT.designbureau(), '', 'and the page, were it asked for, draws nothing and leaves');
  assert.equal(c.S.view, 'nation');
  c.S.view = 'designbureau'; c.shell();
  assert.deepEqual(G.listen, [], 'no record is read');
  assert.equal(G.X.CDB.reads, 0);
  assert.equal(c.LZ_API.cabureau().CDB, G.X.CDB, 'the page’s loan is ready, though nothing asks for it here');
});

test('in the Forbidden Reach: the menu entry beside Research, the address, and the records followed only on the page', () => {
  const G = game({ reach: true }), c = G.ctx;
  c.S.db = G.db;
  const nation = c.navGroups().find(g => g.k === 'nation');
  assert.deepEqual(nation.items.map(([v]) => v), ['nation', 'issues', 'cities', 'research', 'designbureau', 'stats'], 'after Research');
  assert.equal(c.NAV_LABELS.designbureau, 'Design Bureau');
  assert.match(c.NAV_ICONS.designbureau, /^<svg>/);
  assert.match(c.NAV_WORDS.designbureau, /\btank\b.*\brifle\b/);
  assert.equal(c.uxHashView('designbureau/arms'), 'designbureau'); assert.equal(G.X.CDB.tab, 'arms');
  assert.equal(c.uxHashView('designbureau'), 'designbureau'); assert.equal(G.X.CDB.tab, 'tanks');
  assert.equal(c.uxHashView('designbureau/navy'), 'designbureau'); assert.equal(G.X.CDB.tab, 'tanks', 'an office it does not open: the first');
  assert.equal(c.uxHashView('designbureau/x/y'), 'designbureau/x/y', 'not its address');
  /* the address follows the tab */
  c.go('designbureau'); assert.equal(c.S.view, 'designbureau'); assert.equal(c.location.hash, '#designbureau');
  G.X.cdbShow('arms'); assert.equal(c.location.hash, '#designbureau/arms');
  G.X.cdbShow('navy'); assert.equal(G.X.CDB.tab, 'arms', 'no such office');
  /* until the lazy pages arrive */
  assert.equal(c.VIEWS_EXT.designbureau(), '<header class="vh" data-ca="ca1"><p class="eyebrow">Armed forces</p><h1>Design Bureau</h1></header><wait cabureaucore: the Design Bureau>');
  /* the records: followed on the page, by name, once */
  c.S.view = 'nation'; c.shell();
  assert.deepEqual(G.listen, [], 'not on another page');
  c.S.view = 'designbureau'; c.shell(); c.shell();
  assert.deepEqual(G.listen.map(l => [l.path, l.n, l.name]), [['caForces/me/des', 300, 'ca.designs'], ['caForces/me/dph', 300, 'ca.design-builds']]);
  G.listen[0].ok({ docs: [{ id: 'landship', data: () => ({ m: 'landship', mark: 2 }) }] });
  assert.deepEqual(JSON.parse(JSON.stringify(G.X.CDB.des)), { landship: { m: 'landship', mark: 2 } });
  assert.equal(G.X.CDB.reads, 1);
  G.listen[0].no(new Error('denied'));
  assert.equal(G.X.CDB.err, 'Your designs could not be read just now.');
  /* the builds of new models (#814), beside them */
  assert.equal(G.X.CDB.bld, null, 'not read yet');
  G.listen[1].ok({ docs: [{ id: 'cavalryTank', data: () => ({ ws: 'tanks', tier: 2, m: 'cavalryTank', ph: [] }) }] });
  assert.deepEqual(Object.keys(G.X.CDB.bld), ['cavalryTank']);
  assert.equal(G.X.CDB.reads, 2);
  /* left: stopped, and the records dropped */
  c.S.view = 'cities'; c.shell();
  assert.equal(G.listen[0].on, false); assert.equal(G.listen[1].on, false);
  assert.equal(G.X.CDB.des, null); assert.equal(G.X.CDB.bld, null); assert.equal(G.X.CDB.err, '');
  /* an observer, or a player view, never has the page */
  c.OBS = 'forbidden';
  assert.equal(items(c.navGroups()).includes('designbureau'), false);
});

test('the docs: the page, its listener and its lazy pages', () => {
  const doc = read('docs/ca-bureau.md');
  for (const s of ['#812', 'game/lazy/cabureau.js', 'game/lazy/cabureaucore.js', 'node tools/ca-bureau-lazy.mjs', '#designbureau/arms', 'ca.designs', "caHere('ca1')", '#814', '#815', '#817', '#818'])
    assert.ok(doc.includes(s), 'docs/ca-bureau.md names ' + s);
  assert.ok(read('docs/game-source.md').includes('game/lazy/cabureau.js'), 'docs/game-source.md › Lazy pages names it');
});
