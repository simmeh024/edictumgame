// The War Room (#861; docs/ca-war-room.md): game/lazy/cawarroom.js and its part of the game, drawn with the divisions', readiness's
// and marches' own pages. The page in a real browser, and dark in a real region, is test/ca-war-room-e2e.mjs's.
//   node --test test/ca-war-room.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import CONFIG from '../functions/ca-config.json' with { type: 'json' };

import * as CAP from '../functions/ca-cap-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const VALS = Object.fromEntries(Object.entries(CONFIG.entries).map(([k, x]) => [k, x.def]));
const MIN = 60000, HOUR = 60 * MIN, NOW = Date.now(), RIFLE = 'boltRifle', TANK = 'landship';
const PART = read('game/parts/js/2027-01-05-ca-war-room.js');
const slot = (m, c, mk = 1, more = {}) => ({ m, x: 0, pk: c, u: { [mk]: c }, wc: 0, ...more });
const text = h => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/* one section of the page, up to the next */
const part = (h, id) => { const i = h.indexOf(`<section`, h.lastIndexOf('<', h.indexOf(`id="${id}"`))), l = ['cwm-wars', 'cwm-side', 'cwm-sieges', 'cwm-losses'].map(x => h.indexOf(`id="${x}"`)).filter(x => x > i + 60), j = Math.min(...l, h.includes('cwm-old') ? h.indexOf('<section class="cwm-old"') : h.length); return h.slice(i, h.lastIndexOf('<', j)); };

/* the page with its part and the real pages of the divisions beside it; what the game has is stood in for */
function page({ on = true, phone = false, divs = { e1: { b: 'b1', n: 1, s: [slot(RIFLE, 40)] }, e2: { b: 'b1', n: 2, s: [slot(TANK, 30)] } }, marches = [], warns = {}, foes = [], wars = {}, des = null, reps = [], conq = {}, bases = [{ id: 'b1', c: 5, nm: 'Camp Vigil', lv: 1 }], sieging = [], ground = [], units = { [RIFLE]: { 1: { b: 100 } }, [TANK]: { 1: { b: 50 } } }, day = null, acts = true, refit = false, folds = {}, now = NOW } = {}) {
  const N = { me: { name: 'Valoria', loc: 1, conq: [], ...(conq.me ? { conq: conq.me } : {}) }, foe: { name: 'Brask & <Co>', conq: conq.foe || [] }, old: { name: 'Orrin', conq: conq.old || [] } };
  const P = { drawn: 0, listeners: [], went: [], asked: [], fights: [], now, ticks: [], els: {} }, on_ = {};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mods = {}, w = { claude: { use: async () => ({ request: async d => { P.asked.push(d); return { ok: true, hm: Date.now() + HOUR, gv: 0 }; } }) }, matchMedia: q => ({ matches: phone && /700px/.test(q) }), EDICTUM_PROBE: () => {} };
  const box = {
    window: w, console, Map, Set, Object, Date: class extends Date { static now() { return P.now; } }, JSON, P,
    document: { hidden: false, activeElement: null, head: { appendChild() {} }, createElement: () => ({}), getElementById: id => P.els[id] || null, addEventListener: (t, f) => { (on_[t] || (on_[t] = [])).push(f); } },
    UXP: { data: { folds } }, setInterval: f => { P.ticks.push(f); }, setTimeout,
    S: { nation: N.me, uid: 'me', view: 'war', mode: 'world', db: { collection: path => ({ where: (...q) => ({ orderBy: () => ({ limit: n => ({ get: async () => { P.fights.push([path, ...q, n]); return { docs: (P.older || []).map(r => ({ id: r.id, data: () => r })) }; } }) }) }) }) } },
    OBS: false, PV: null, REG: { id: 'forbidden' }, caHere: () => on, LZ_API: {}, lzWait: (n, l) => `<i>wait ${n}: ${l}</i>`, lzMod: n => mods[n] || null, esc, warOfficeView: () => '<header class="vh"><h1>The war office</h1></header><div class="wo-grid"></div>', shell: () => '', quietRender: () => { P.drawn++; }, render: () => { P.drawn++; },
    diplomacyView: () => '<button data-act="go" data-v="war">Open the war office</button>', NAV_WHEN: [], NAV_WORDS: {}, NAV_ICONS: {}, NAV_SVG: p => `<svg>${p}</svg>`, NAV_PARENT: { war: 'diplomacy' }, NAV_GROUPS: [{ k: 'abroad', v: ['region', 'diplomacy', 'trade'] }],
    CDV: { army: { rv: 1, div: Object.fromEntries(Object.entries(divs).map(([k, d]) => [k, { at: 0, rd: { gr: 1, p: 3, t: now }, ...d }])) }, head: { u: units }, reads: 1, err: '', ui: {}, msg: '', busy: false }, CMR: { all: new Map(marches.map(m => [m.id, m])), reads: 1, err: '' }, CWN: { all: new Map(Object.entries(warns)), reads: 1, err: '' },
    CRP: { key: 'me|forbidden', all: reps, old: new Map(), reads: 1 }, CRF: { des, key: 'k', reads: 1 }, COR: { des: null, reads: 0 }, CAB: { ver: 1 }, CRP_KEPT: 8, crpWell: r => !!r && !!r.me, crpPage: () => ({ listHTML: l => `<ul>${l.map(r => `<li>${r.id}</li>`).join('')}</ul>` }),
    CCB: { in: new Map(), out: new Map() }, WCH: { heads: new Map() }, cpsNow: () => (day ? { M: CAP, V: VALS, day, win: 6 * HOUR } : null), casHere: () => on, wchHere: () => on, cwrHere: () => on, casUI: () => ({ office: () => '<section class="section cas-office"><h2 class="h2" id="cas-o-h">Casus belli</h2></section>' }), wchUI: () => ({ office: () => '<section class="section wch-office">War channels</section>' }),
    cwrOf: (a, b) => wars[b] || null, cwrUI: () => ({ brief: W => `<span>Score ${W.sc}</span>` }), ccfOn: W => W.cf || null, regMs: x => x / 4, fmtWait: ms => Math.round(ms / MIN) + ' min', fmtDate: () => '31 Dec 2026', peaceWhen: t => 'T+' + Math.round((t - now) / MIN), placePhrase: c => 'on hex ' + c, nameOf: id => (N[id] ? N[id].name : id),
    enemies: () => foes.map(id => ({ id, n: N[id] })), territory: () => T, myId: () => 'me', cellOf: l => (l === undefined || l === null ? -1 : l), cabMine: () => bases, cabActs: () => acts, cbgOn: () => bases.filter(b => b.sg), cbgMine: () => sieging, cbgLeft: (end, t) => (end > t ? 'in ' + Math.round((end - t) / MIN) + ' min' : 'any moment now'), cbgStill: () => '',
    cwnMod: () => null, cdpRow: x => `<b>alert ${x.id}</b>`, crfOld: () => refit, crfGo: () => { P.went.push('refit'); }, tutGo: (...a) => { P.went.push(a); }, gsWin: () => 21 * HOUR, gsMeter: () => '<div class="gs-meter">Hexes taken: 3 of 28</div>',
    woStrip: () => '<div class="wo-strip">strip</div>', woFront: (x, _T, _n, F) => `<details class="front" data-uxk="${F.k}"${F.open ? ' open' : ''}><summary>${esc(x.n.name)}${F.line}</summary>front</details>`, woJoins: () => '', woTargetCard: () => '<section>targets<div class="gs-meter">Hexes taken: 3 of 28</div></section>', woGroundItems: () => ground, woGround: (_T, _n, I) => `<p>ground ${I.length}</p>`, woCities: () => '', wwCard: () => 'weariness', woReports: () => 'reports',
  };
  const T = { byId: { me: 0, foe: 1, old: 2 }, list: [{ id: 'me', n: N.me }, { id: 'foe', n: N.foe }, { id: 'old', n: N.old }] };
  vm.createContext(box);
  vm.runInContext(PART + '\nObject.assign(this,{CWM,cwmHere,cwmOpen,cwmBattles,cwmOld,cwmSig});this.view=n=>warOfficeView(n);this.dip=()=>diplomacyView();', box);
  const lent = { S: box.S, CDV: box.CDV, caPzOn: () => null, CAB: box.CAB, CAB_LV: ['', 'Outpost'], esc, render: box.render, toast() {}, caCfg: k => (VALS[k] === undefined ? null : VALS[k]), cabMine: box.cabMine, cabActs: box.cabActs, cabLack: () => [], cabCost: () => '', fmtWait: box.fmtWait, pol: () => ({}), maxReady: () => 3, READY_BASE: 3, RESERVE_READY: 1, rsFxN: () => ({}), regMs: box.regMs, lzMod: box.lzMod, CMR: box.CMR, CRP: box.CRP, MAP: { COLS: 100 }, placePhrase: box.placePhrase, nameOf: box.nameOf, cmrDue() {} };
  if (on) for (const [k, g] of [['cadivcore', {}], ['careadycore', {}], ['camarchcore', {}], ['cadivs', lent]]) { vm.runInContext(read(`game/lazy/${k}.js`), box); mods[k] = w.EdictumLazy[k](g); }
  P.load = () => { vm.runInContext(read('game/lazy/cawarroom.js'), box); mods.cawarroom = w.EdictumLazy.cawarroom(box.LZ_API.cawarroom()); return P; };
  P.fire = (t, target) => { for (const f of on_[t] || []) f({ target, preventDefault() {} }); };
  return Object.assign(P, { box, mods, view: () => box.view(P.now), part: id => part(box.view(P.now), id), t: id => text(part(box.view(P.now), id)) });
}
const rep = (id, at, l, more = {}) => ({ id, t: at, at, s: 'a', o: 'foe', c: 9, w: true, me: { n: 1, k: 5, w: 10, u: [{ m: RIFLE, mk: 1, c: 40, l }] }, him: {}, ...more });
const march = (id, more) => ({ id, reg: 'forbidden', b: 'b1', h: [5, 6, 7], g: 'ooe', at: [NOW - HOUR, NOW, NOW + 20 * MIN], dep: NOW - HOUR, end: NOW + 20 * MIN, to: 7, k: 'at', st: 'go', ...more });

test('dark: where Citadel Ares 1 is off the war office is as it was, with no page of its own in the menu', () => {
  const P = page({ on: false }); assert.equal(P.view(), '<header class="vh"><h1>The war office</h1></header><div class="wo-grid"></div>');
  const [[id, label, here]] = P.box.NAV_WHEN; assert.deepEqual([id, label, here()], ['war', 'War Room', false]); assert.equal(P.box.NAV_PARENT.war, 'diplomacy', 'the menu marks Diplomacy');
  assert.match(P.box.dip(), /Open the war office/); for (const f of P.ticks) f(); assert.equal(P.drawn, 0); assert.deepEqual(P.fights, []);
});

test('on: it waits for its pages, then stands in the war office’s place, with a place in the menu and its name on the way there', () => {
  const P = page(); assert.match(P.view(), /<header class="vh" data-ca="ca1">[\s\S]*The War Room<\/h1><\/header><i>wait cawarroom: the War Room<\/i>/); P.load();
  assert.equal(P.box.NAV_WHEN[0][2](), true); assert.equal(P.box.NAV_PARENT.war, undefined); assert.deepEqual([...P.box.NAV_GROUPS[0].v], ['region', 'diplomacy', 'war', 'trade']); assert.match(P.box.dip(), /Open the War Room/);
  const h = P.view(); assert.match(h, /<div class="cwm" data-ca="ca1">/); const at = ['cwm-muster', 'cwm-wars', 'cwm-marches', 'cwm-sieges', 'cwm-losses', 'cwm-o-h'].map(x => h.indexOf(`id="${x}"`));
  assert.ok(at.every((x, i) => x > (i ? at[i - 1] : -1)), 'the muster first, then wars, marches, sieges, losses, and the regular army last: ' + at);
  assert.equal(h.split('Hexes taken: 3 of 28').length, 2, 'the day’s limit is there once');
  P.box.S.nation.loc = null; assert.match(text(P.view()), /The War Room Valoria is not on the map yet/);
});

test('the daily muster: readiness by division, the refits due and the warnings', () => {
  const quiet = page().load(); assert.match(quiet.t('cwm-muster'), /Daily muster 31 Dec 2026 Readiness \d+ of \d+ points All 2 divisions are at full readiness\. Refits due .* Warnings None Your border patrols see no troops coming, and no base of yours is under siege\./);
  const P = page({ divs: { e1: { b: 'b1', n: 1, rd: { gr: 1, p: 1, t: NOW }, s: [slot(RIFLE, 40)] }, e2: { b: 'b1', n: 2, s: [slot(TANK, 30), slot(TANK, 5, 1, { rf: { to: 2 } })] }, e3: { b: 'b1', n: 3, s: [] } },
    des: { [RIFLE]: { mark: 3 }, [TANK]: { mark: 2 } }, refit: true, warns: { m1: { f: 'foe', c: 8, end: NOW + 12 * MIN } }, bases: [{ id: 'b1', c: 5, nm: 'Camp Vigil', lv: 1, sg: { by: 'foe', end: NOW + 90 * MIN } }] }).load(), t = P.t('cwm-muster');
  assert.match(t, /1st Division: 1 of \d+, the next in \d+ min/); assert.doesNotMatch(t, /2nd Division:|3rd Division/, 'those at full readiness, or with no unit, are not listed');
  assert.match(t, /Refits due 2 battalions In 2 divisions, behind the current mark of their models\. Refit your divisions 1 battalion is in refit now\./);
  assert.match(t, /Warnings 2 warnings Troops of Brask & &lt;Co&gt; are coming to your land on hex 8: there in 12 min\. Camp Vigil is under siege\. The final storm comes in 90 min\./);
  P.fire('click', { closest: s => (/cwm-refit/.test(s) ? { dataset: { act: 'cwm-refit' } } : null) }); assert.deepEqual(P.went, ['refit']);
  assert.match(page({ des: { [RIFLE]: { mark: 1 }, [TANK]: { mark: 1 } } }).load().t('cwm-muster'), /Refits due None Every battalion is at the current mark of its model\./);
  assert.match(page({ des: { [RIFLE]: { mark: 2 } } }).load().t('cwm-muster'), /1 battalion In 1 division, behind the current mark of its model\. A division is refitted at home/);
  assert.match(page({ bases: [], divs: {} }).load().t('cwm-muster'), /You have no military base yet, so no division\. Found one on the Cities page/);
});

test('wars and demands: each war with its score, a casus belli among them; one that ended or none', () => {
  const P = page({ foes: ['foe', 'old'], wars: { foe: { st: 'war', sc: 12 }, old: { st: 'peace', sc: 3 } } }).load(); P.box.CCB.in.set('c', {});
  const h = P.part('cwm-wars'); assert.match(h, /<h3 class="h3" id="cas-o-h">Casus belli<\/h3>/); assert.match(h, /data-uxk="w:foe" open><summary>Brask &amp; &lt;Co&gt;<span class="cwm-sc"><span>Score 12<\/span><\/span>/); assert.doesNotMatch(h, /Score 3/);
  P.box.cwrOf('me', 'foe').cf = { x: NOW + 30 * MIN }; assert.match(P.t('cwm-wars'), /Score 12 A ceasefire holds until T\+30/);
  assert.match(page().load().t('cwm-wars'), /You are at war with nobody, and nobody demands anything of you\./);
});

test('marches: the enemy’s seen, with the alert; the nation’s own, the next to arrive first, with Order home', async () => {
  const P = page({ divs: { e1: { b: 'b1', n: 1, mr: 'a', s: [slot(RIFLE, 40)] }, e2: { b: 'b1', n: 2, mr: 'b', s: [slot(TANK, 30)] }, e3: { b: 'b1', n: 3, mr: 'c', s: [slot(TANK, 9)] }, e4: { b: 'b1', n: 4, s: [slot(TANK, 9)] } },
    marches: [march('a', { st: 'in', hd: true, w: true }), march('b'), march('c', { st: 'back', hm: NOW + 5 * MIN })], warns: { m2: { f: 'foe', c: 9, end: NOW + 30 * MIN }, m1: { f: 'foe', c: 8, end: NOW + 12 * MIN } } }).load(), t = P.t('cwm-marches');
  assert.match(t, /Marches Coming to your land Troops of Brask & &lt;Co&gt; 12 min Coming to your land on hex 8: there at T\+12\. alert m1 Show on the map Troops of .* 30 min .*alert m2/);
  assert.match(t, /Your own 3rd Division Going home .*there in 5 min\. Show on the map 2nd Division Attacking On its way to attack a hex on hex 7: there in 20 min\. Show on the map Order home 1st Division Holding Holds a hex on hex 7\./);
  assert.match(t, /One division is at its base\. Go to your divisions/);
  const btn = { dataset: { cdv: 'home', id: 'e2' }, tagName: 'BUTTON', closest: () => null }; P.mods.cadivs.on({ type: 'click', preventDefault() {} }, btn); assert.match(P.t('cwm-marches'), /It goes the whole way back to its base\. Order the 2nd Division home Leave it there/);
  P.mods.cadivs.on({ type: 'click', preventDefault() {} }, { ...btn, dataset: { cdv: 'home-go', id: 'e2' } }); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(JSON.parse(JSON.stringify(P.asked)), [{ op: 'caMarchBack', m: 'b' }]);
  assert.match(page().load().t('cwm-marches'), /^Marches Your border patrols see no troops coming\. 2 divisions are at their bases\./);
});

test('sieges: a base of its own, one it besieges, and a capital’s; or none', () => {
  const P = page({ bases: [{ id: 'b1', c: 5, nm: 'Camp Vigil', lv: 1, sg: { by: 'foe', end: NOW + 90 * MIN } }], sieging: [{ c: 7, nm: 'Fort Brask', end: NOW + 60 * MIN }], ground: [['siege', '<b>Your capital is under siege.</b>'], ['fort', 'x']] }).load(), t = P.t('cwm-sieges');
  assert.match(t, /Camp Vigil Under siege Brask & &lt;Co&gt; besieges it\. The final storm comes in 90 min\. Win its hex back/); assert.match(t, /Fort Brask Your siege Your final storm comes in 60 min\. Hold the hex until then\./); assert.match(t, /Your capital is under siege\./);
  assert.match(P.view(), /<p>ground 1<\/p>/, 'and what is a siege is not said again further down'); assert.match(page().load().t('cwm-sieges'), /you besiege none/);
});

test('today’s losses: units of the battles of the last 21 hours, against the army; hexes by who took them; a Home Guard loses none', () => {
  const P = page({ reps: [rep('r1', NOW - HOUR, 8), rep('r2', NOW - 20 * HOUR, 2, { w: false }), rep('r3', NOW - 22 * HOUR, 30), rep('r4', NOW - 2 * HOUR, 0, { s: 'd', me: { hg: true, u: [{ m: RIFLE, mk: 1, c: 50, l: 9 }] } })],
    conq: { foe: [{ c: 3, d: 'me', t: NOW - HOUR }, { c: 3, d: 'me', t: NOW - 2 * HOUR }, { c: 4, d: 'old', t: NOW }, { c: 6, d: 'me', t: NOW - 30 * HOUR }, { c: 7, d: 'me', t: NOW, n: 1 }], old: [{ c: 2, d: 'me', t: NOW - HOUR }], me: [{ c: 1, d: 'foe', t: NOW }] } }).load(), t = P.t('cwm-losses');
  assert.match(t, /Today’s losses In the last 21 hours\. Units lost 10 of 160 3 battles, 2 won\. Bolt-action rifle: 10\. 10 soldiers killed, 20 wounded\./);
  assert.match(t, /Hexes lost 2 Brask & &lt;Co&gt;: 1, Orrin: 1\. Hexes taken: 3 of 28 The battles \(3\) r1 r4 r2/);
  assert.match(page().load().t('cwm-losses'), /Units lost None No battle of yours\. Hexes lost None Hexes taken/);
  assert.doesNotMatch(t, /cap|limit|at most|battered/i, 'no limit is named before the nation’s own count is here');
});

test('what a day can still cost (#849): by the server’s own count and rules, for the hexes and for the units', () => {
  const hexes = (n, t) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { t: t + i, u: i % 3 ? 'foe' : 'old' }]));
  const P = page({ reps: [rep('r1', NOW - HOUR, 10, { s: 'd' })], day: { h: hexes(5, NOW - HOUR), u: [{ t: NOW - HOUR, c: 10 }] } }).load(), t = P.t('cwm-losses');
  assert.match(t, /Units lost 10 of 160 1 battle, 1 won\. .* In your defence 30 more units can be destroyed for now\. Beyond that yours are battered, not lost\. Hexes lost 5 of 28 Brask & &lt;Co&gt;: 3, Orrin: 2\. The most you can lose in 21 hours, to all your enemies together\. A hex you win back does not count\./);
  assert.match(page({ day: { u: [{ t: NOW - HOUR, c: 49 }] } }).load().t('cwm-losses'), /In your defence one more unit can be destroyed for now\./);
  assert.match(page({ day: { u: [{ t: NOW - HOUR, c: 50 }] } }).load().t('cwm-losses'), /You have lost as many units in your defence as a day can cost you\. Until some of that time is over yours are battered, not lost\./);
  const F = page({ day: { h: hexes(28, NOW - 20 * HOUR) } }).load().t('cwm-losses'); assert.match(F, /Hexes lost 28 of 28 .* That is the most you can lose in 21 hours, to all your enemies together\. The next hex can be taken in 60 min\./);
  assert.match(page({ day: {} }).load().t('cwm-losses'), /Hexes lost 0 of 28 The most you can lose/);
});

test('battered units among the refits due (#849)', () => {
  const sl = (m, c, bt, mk = 1) => slot(m, c, mk, bt ? { bt } : {}), P = (divs, des = { [RIFLE]: { mark: 1 }, [TANK]: { mark: 1 } }) => page({ divs, des, refit: true }).load().t('cwm-muster');
  assert.match(P({ e1: { b: 'b1', n: 1, s: [sl(RIFLE, 40, 6)] }, e2: { b: 'b1', n: 2, s: [sl(TANK, 30, 0)] } }), /Refits due 1 battalion In 1 division, with 6 battered units\. Refit your divisions/);
  assert.match(P({ e1: { b: 'b1', n: 1, s: [sl(RIFLE, 40, 1), sl(TANK, 5, 0)] } }, { [RIFLE]: { mark: 1 }, [TANK]: { mark: 3 } }), /Refits due 2 battalions In 1 division, 1 of them behind the current mark of its model, and with 1 battered unit\./);
});

test('a day of more battles than the page follows: the older ones are read once, for that day alone', async () => {
  const eight = Array.from({ length: 8 }, (_, i) => rep('n' + i, NOW - (i + 1) * MIN, 1)), P = page({ reps: eight }); P.older = [...eight, rep('o1', NOW - 5 * HOUR, 4), rep('o2', NOW - 6 * HOUR, 3)]; P.load();
  P.view(); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(JSON.parse(JSON.stringify(P.fights)), [['caForces/me/rep', 't', '>', NOW - 21 * HOUR, 200]]); assert.equal(P.drawn, 1);
  assert.match(P.t('cwm-losses'), /Units lost 15 of 165 10 battles/); assert.equal(P.box.CRP.old.has('o1'), true, 'and See the battle finds them');
  P.now += 11 * MIN; P.view(); assert.equal(P.fights.length, 1, 'the oldest it follows is among them: nothing is missing');
  P.box.CRP.all = Array.from({ length: 8 }, (_, i) => rep('m' + i, NOW + (9 - i) * MIN, 1)); P.view(); assert.equal(P.fights.length, 2, 'more than eight came since'); P.view(); assert.equal(P.fights.length, 2, 'and not at every drawing');
  const late = page({ reps: [] }).load(); late.view(); late.box.CRP.all = eight; late.view(); assert.equal(late.fights.length, 1, 'opened before the reports were in: read once they are');
  const Q = page({ reps: eight.slice(1) }).load(); Q.view(); assert.equal(Q.fights.length, 0, 'fewer than eight: the page has them all'); const R = page({ reps: [...eight.slice(1), rep('x', NOW - 30 * HOUR, 1)] }).load(); R.view(); assert.equal(R.fights.length, 0, 'the eighth is older than the day');
});

test('folding: a war is open on a computer and folded on a phone, and what the player chose is the game’s own to keep', () => {
  const at = o => page({ foes: ['foe'], ...o }).load().part('cwm-wars'); assert.match(at({}), /data-uxk="w:foe" open>/); assert.match(at({ phone: true }), /data-uxk="w:foe">/);
  assert.match(at({ folds: { 'native:war:w:foe': true } }), /data-uxk="w:foe">/); assert.match(at({ phone: true, folds: { 'native:war:w:foe': false } }), /data-uxk="w:foe" open>/);
  assert.match(read('game/parts/js/0540-stamps-that-mean-something-the-reach.js'), /function uxDetailKey\(el\)\{const base=el\.dataset\.uxk\|\|[^}]*return 'native:'\+S\.view\+':'\+base;\}/, 'the key the game keeps it under');
  assert.match(page().load().view(), /data-uxk="army" open>/); assert.match(page({ phone: true }).load().view(), /data-uxk="army"><summary>/);
  const P = page({ reps: [rep('r1', NOW - HOUR, 1)], folds: { 'native:war:fights': false } }).load(); assert.match(P.part('cwm-losses'), /data-uxk="fights" open>/);
});

test('news draws it again, a minute only what counts down; hidden or elsewhere nothing is drawn', () => {
  const P = page({ warns: { m1: { f: 'foe', c: 8, end: NOW + 12 * MIN } } }).load(), tick = () => { for (const f of P.ticks) f(); }; P.view(); tick(); assert.equal(P.drawn, 0);
  P.box.CWN.reads++; tick(); assert.equal(P.drawn, 1); P.view(); P.els = { 'cwm-muster': { contains: () => false }, 'cwm-side': { contains: () => false } }; P.now += MIN; tick(); assert.equal(P.drawn, 1);
  assert.match(text(P.els['cwm-muster'].outerHTML), /there in 11 min/); assert.match(text(P.els['cwm-side'].innerHTML), /^Marches [\s\S]* 11 min [\s\S]*Sieges [\s\S]*losses/);
  P.els['cwm-side'] = { contains: () => true, innerHTML: 'held' }; P.now += MIN; tick(); assert.equal(P.els['cwm-side'].innerHTML, 'held', 'a button that has the focus stays');
  P.box.CMR.reads++; P.box.document.hidden = true; tick(); assert.equal(P.drawn, 1); P.box.document.hidden = false; P.box.S.view = 'map'; tick(); assert.equal(P.drawn, 1);
});
