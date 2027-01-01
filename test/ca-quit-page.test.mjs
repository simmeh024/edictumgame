// What the page says of an army nobody commands, and of a move that cannot be made (#851; docs/ca-quit.md;
// game/parts/js/2027-01-08-ca-quit.js, game/lazy/caupkeep.js, game/lazy/caorders.js, game/lazy/frscen.js), from the files alone:
//   - why a nation cannot move: at war, under a casus belli, with divisions away; nothing where Citadel Ares 1 is off;
//   - a move the server refuses is taken back: the nation, what it had not saved yet, and the reload;
//   - the card of a player who comes back, and the Cities page of a nation whose army left;
//   - a base's morale while nobody plays, and after; an order that waited;
//   - the scenario: its card asks for a stage and no computer nation, and its press sends that.
//   node --test test/ca-quit-page.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import CFG from '../functions/ca-config.json' with { type: 'json' };
import { QUIT_STAGES, QUIT_MOVE } from '../functions/ca-quit-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const PART = read('game/parts/js/2027-01-08-ca-quit.js'), T0 = 1_800_000_000_000, HOUR = 36e5, DAY = 24 * HOUR;
const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'), list = a => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0] || '');
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim();

/* ── the part, with a stand-in game ── */
function game({ on = true, wars = [], rec = {}, sent = [], got = [], army = {}, bases = [], mode = 'world', orders = [] } = {}) {
  const out = { toasts: [], commits: [], renders: 0, other: [] }, probe = function () {}, window = { EDICTUM_PROBE: probe };
  const names = { 'npc-x': 'Exland', nB: 'Brask', nC: 'Corvin' };
  const ctx = vm.createContext({ window, Date: { now: () => T0 }, OBS: false, PV: false, REG: { id: 'here' }, commitNo: 7, ownActs: [{ c: 6 }, { c: 7 }, { c: 8 }, { c: 9 }], ownActsBroken: 0, moveBusy: true, saves: 0,
    S: { nation: { name: 'Ardent', reg: 'here', _rev: 3, loc: { c: 5 }, ...rec }, uid: 'me', mode, moving: '', wrAsk: 'there' }, caHere: () => on,
    CDV: { army }, CAB: { mine: bases }, cabMine: () => bases, COR: { all: new Map(orders.map((o, i) => ['o' + i, o])) }, CCB: { out: new Map(sent.map((c, i) => ['s' + i, c])), in: new Map(got.map((c, i) => ['g' + i, c])) }, cwrMine: () => wars,
    casName: (id, n) => n || names[id], nameOf: id => names[id], NPC_SET: new Set(['npc-x']), warIn: (n, id) => !!(n.wars && n.wars[id] && !((n.peace && n.peace[id]) > n.wars[id].t)), list, cap1: s => s[0].toUpperCase() + s.slice(1), numWord: n => ['no', 'one', 'two', 'three'][n], esc, clone: J, cellOf: l => (l ? l.c : -1), fmtDate: () => '1 Jan',
    commit: n => out.commits.push(J(n)), toast: t => out.toasts.push(t), render: () => { out.renders++; }, moveTo() {}, cpwRefused: e => { out.other.push(e && e.code); return false; }, fadeBackView: () => '<header></header><div class="fade-back"><section>people</section>\n    </div>', citiesView: () => '<p>Cities</p>' });
  vm.runInContext(PART, ctx); return { ctx, out, P: probe.caQuit, S: ctx.S, get: x => vm.runInContext(x, ctx) };
}
const W = (a, d, more = {}) => ({ a, d, an: a === 'me' ? 'Ardent' : 'Brask', dn: d === 'me' ? 'Ardent' : 'Brask', st: 'war', at: 1, ...more });
test('why a nation cannot move: each reason in a sentence, the other nation named', () => {
  const at = o => J(game(o).P.held()); assert.deepEqual(at({}), []); assert.deepEqual(at({ wars: [W('me', 'nB', { st: 'peace' })] }), []);
  assert.deepEqual(at({ wars: [W('me', 'nB')], rec: { wars: { 'npc-x': { t: 5 }, nC: { t: 5 } } } }), ['Ardent is at war with Brask and Exland. Make peace or surrender first, or wait until it is over by itself.'], 'another player’s war is the server’s to say'); assert.match(at({ wars: [W('nB', 'me')] })[0], /at war with Brask\./); assert.deepEqual(at({ rec: { wars: { 'npc-x': { t: 5 } }, peace: { 'npc-x': 6 } } }), []);
  const cas = (more = {}) => ({ u: 'nC', d: 'me', un: 'Corvin', dn: 'Ardent', st: 'on', open: true, a: T0 + 1, ...more }); assert.deepEqual(at({ got: [cas()] }), ['A casus belli is open between Ardent and Corvin. It has to be settled, or to run out, first.']); assert.equal(at({ sent: [cas({ u: 'me', d: 'nC', un: 'Ardent', dn: 'Corvin' })] }).length, 1); assert.equal(at({ got: [cas({ st: 'gave', a: 1, g: {} })] }).length, 1);
  for (const c of [cas({ a: T0 }), cas({ open: false }), cas({ st: 'war' }), cas({ st: 'gave', g: { ok: true } })]) assert.deepEqual(at({ got: [c] }), []);
  assert.deepEqual(at({ army: { div: { a: { mr: 'm1' }, b: {} } } }), ['One of your divisions is away from its base. Call it home first.']); assert.deepEqual(at({ army: { div: { a: { mr: 'm1' }, b: { mr: 'm2' } } } }), ['Two of your divisions are away from their bases. Call them home first.']);
  assert.equal(at({ wars: [W('me', 'nB')], got: [cas()], army: { div: { a: { mr: 'm' } } } }).length, 3); assert.deepEqual(at({ on: false, wars: [W('me', 'nB')], army: { div: { a: { mr: 'm' } } } }), [], 'dark'); assert.deepEqual(at({ mode: 'local', wars: [W('me', 'nB')] }), []);
});
test('a move the server refuses is taken back: the nation of before, at the revision it has now, and what it still had to save', () => {
  for (const code of Object.keys(QUIT_MOVE)) {
    const g = game(); Object.assign(g.S.nation, { name: 'Before', bv: 9 }); g.P.keep(); g.S.nation = { name: 'Moved', reg: 'there', _rev: 4, bv: 9 }; g.S.moving = 'There';
    assert.equal(g.ctx.cpwRefused({ code, message: 'No.' }), true, code); assert.deepEqual([g.S.nation.name, g.S.nation.reg, g.S.nation._rev, g.S.nation.bv, g.S.moving, g.S.wrAsk], ['Before', 'here', 4, 9, '', null]); assert.deepEqual([g.out.commits.length, g.out.commits[0].name, J(g.out.toasts)], [1, 'Before', [{ m: 'No.', p: true }]]); assert.deepEqual(J(g.get('ownActs')), [{ c: 6 }, { c: 7 }], 'the move is not played again'); assert.equal(g.get('moveBusy'), false);
    assert.equal(g.ctx.cpwRefused({ code, message: 'No.' }), false, 'once');
  }
  const g = game(); g.P.keep(); assert.equal(g.ctx.cpwRefused({ code: 'ca_move_war' }), false, 'it has not moved'); g.S.nation = { reg: 'there' }; assert.equal(g.ctx.cpwRefused({ code: 'ca_war_small' }), false); assert.equal(g.ctx.cpwRefused(null), false); assert.deepEqual(J(g.out.other), ['ca_move_war', 'ca_war_small', null], 'the others are asked as before');
  /* the build mark goes along in the copy: it is written in five places and no more (test/old-pages-e2e.mjs) */
  assert.doesNotMatch(PART, /\.bv\b/);
  /* the wiring: the sheet and the move ask first, and the page does not reload when it was taken back */
  const reg = read('game/parts/js/0190-regions-after-load.js'), at = reg.indexOf('async function moveTo('), fn = reg.slice(at, reg.indexOf('\n}\n', at)); assert.match(fn, /const held=wake\?\[\]:cquHeld\(\);if\(held\.length\)\{toast\(held\[0\]\);return;\}/); assert.match(fn, /cquKeep\(n0\);commit\(n\);[\s\S]*await flushNow\(\)[\s\S]*if\(!S\.moving\)return;[\s\S]*location\.reload\(\)/); assert.match(reg, /S\.wrAsk===R\.id&&cquHeld\(\)\.length/); assert.match(reg, /cquHeld\(\)\.length\?'You cannot move now\. '\+esc\(cquHeld\(\)\.join\(' '\)\):'You are free to move\.'/);
  assert.match(read('game/parts/js/0410-state-storage.js'), /e\.code==='save_conflict'\|\|\/\^ca_move_\/\.test\(e\.code\)/, 'sent again by a page that has moved on: the server’s record is taken');
});
test('the card of a player who comes back, and the Cities page of a nation whose army left', () => {
  const back = (q, more = {}) => text(game({ army: { mo: { q } }, ...more }).ctx.fadeBackView()); assert.equal(back(undefined), 'people'); assert.match(back({ s: 'quiet', t: 1, c: 0 }), /^people The army Nobody deserted your army, but the morale at your bases fell\. It rises again now that you are back\.$/); assert.match(back({ s: 'neglect', t: 1, c: 1 }), /One unit deserted while nobody commanded your army/);
  assert.match(back({ s: 'unrest', t: 1, c: 1234 }, { orders: [{ st: 'on', wt: 5 }] }), /1,234 units deserted .* Units you had ordered wait at your factories, and come in within the hour\.$/); assert.equal(back({ s: 'quiet', t: 1, c: 0 }, { on: false }), 'people'); assert.match(game({ army: { mo: { q: { s: 'quiet', t: 1, c: 0 } } } }).ctx.fadeBackView(), /<\/section><\/div>$/, 'a card beside the others');
  const left = (lf, more = {}) => text(game({ army: { lf }, ...more }).ctx.citiesView()); assert.match(left({ t: 5, u: 1200, b: 3 }), /^Cities Your army left while nobody played Ardent\. 3 military bases and 1,200 units went with it on 1 Jan\. What you have researched and designed is still yours: found a base to begin again\.$/); assert.match(left({ t: 5, u: 1, b: 1 }), /1 military base and 1 unit went/);
  assert.equal(left(undefined), 'Cities'); assert.equal(left({ t: 5, u: 1200, b: 3 }, { bases: [{ id: 'b' }] }), 'Cities', 'it has a base again'); assert.equal(left({ t: 5, u: 1200, b: 3 }, { on: false }), 'Cities'); assert.equal(left({ t: 5, u: 0, b: 0 }), 'Cities');
});

/* ── a base's morale, an order ── */
function morale(mo, { bm = { b1: 40 }, now = T0 } = {}) {
  const V = Object.fromEntries(Object.entries(CFG.entries).map(([k, e]) => [k, e.def])), mods = {}, b = vm.createContext({ window: {}, Date: { now: () => now }, document: { getElementById: () => null } });
  const G = { S: { nation: { name: 'O', budget: { defence: 8, edu: 92 } } }, CDV: { army: { bm, mo } }, CAB: { mine: [] }, esc, caCfg: k => V[k], cabMine: () => [{ id: 'b1', nm: 'Fort Ardent', lv: 5, bb: {} }], lzMod: n => mods[n] || null, regMs: ms => ms / 4, fmtAmt: x => String(Math.round(x * 10) / 10), fmtWait: ms => Math.round(ms / 6e4) + ' min', fmtDate: () => '1 Jan', cupRate: () => ({}), cupClock: () => 4 };
  for (const n of ['cadivcore', 'cacrewcore', 'caupkeepcore', 'caupkeep']) { vm.runInContext(read(`game/lazy/${n}.js`), b); mods[n] = b.window.EdictumLazy[n](G); }
  return text(mods.caupkeep.baseLine('b1'));
}
const P = { food: 5, pay: 0, room: 5, furlough: 5, weary: 0 }, mo = (q, more = {}) => ({ t: T0 - HOUR, nx: T0 + HOUR, due: 'd', b: { b1: { g: q && !q.b ? 0 : 75, p: P } }, ...(q ? { q } : {}), ...more });
test('a base’s morale: while nobody commands the army, in the days after, and no more after that', () => {
  assert.match(morale(mo({ s: 'quiet', t: 5, c: 0 })), /^Morale 40 of 100 · .* · falling towards 0 Nobody has commanded your army since 1 Jan\. Its morale falls day by day, and units you order wait at the factory\. That ends on the first day after you are back, in 60 min\.$/);
  assert.match(morale(mo({ s: 'neglect', t: 5, c: 9 }, { d: { t: T0 - HOUR, c: { b1: 4 } } })), /4 units have deserted this base\. Soldiers leave an army that nobody has commanded for weeks\. Nobody has commanded .* units desert it, and units you order wait/); assert.match(morale(mo({ s: 'unrest', t: 5, c: 9 })), /only your Home Guard defends your land\./);
  const after = morale(mo({ s: 'unrest', t: 5, c: 9, b: T0 - HOUR })); assert.match(after, /rising towards 75 It fell while nobody commanded your army, and 9 units deserted\. Now it goes by the life at your bases again\. What makes its morale/); assert.doesNotMatch(after, /Nobody has commanded/);
  assert.doesNotMatch(morale(mo({ s: 'unrest', t: 5, c: 9, b: T0 - DAY })), /It fell while/); assert.match(morale(mo(null, { d: { t: T0 - HOUR, c: { b1: 4 } } }), { bm: { b1: 20 } }), /Soldiers leave while its morale is under 25\./, 'low morale says its own');
  assert.match(morale(mo({ s: 'neglect', t: 5, c: 9, b: T0 - 2 * HOUR }, { d: { t: T0 - HOUR, c: { b1: 4 } } }), { bm: { b1: 20 } }), /Soldiers leave while its morale is under 25\./, 'and so it does once somebody plays');
});
test('an order whose units waited says when they come in, and the page asks for them no sooner', () => {
  assert.match(read('game/lazy/caorders.js'), /o\.wt > now && built > o\.n \?/); assert.match(read('game/parts/js/2026-12-22-ca-orders.js'), /soon=Math\.min\(soon,Math\.max\(at,o\.wt\|\|0\)\)/); assert.match(read('game/lazy/cadivs.js'), /m\.cb === 'gone' \? 'Called back: /);
});

/* ── the scenario ── */
test('the scenario’s stages are the server’s, and it asks for no computer nation', async () => {
  const src = read('game/parts/js/2026-12-14-reach-scenarios.js'), sent = [], asked = [], window = { EDICTUM_PROBE() {}, claude: { use: async () => ({ caResolve: async () => { asked.push(1); } }) } };
  const S = { frIn: true, nation: { name: 'T', capital: 'C', log: [] }, mode: 'world' }, ctx = vm.createContext({ window, document: { addEventListener() {} }, S, FR_IN: true, OBS: false, PV: false, npcsUp: () => [], NPC_SET: new Set(), myId: () => 'u', geoProfile: () => null, warIn: () => false, tyPeace: () => null, cellOf: () => 1, alReq: async d => { sent.push(J(d)); return { ok: true, s: d.s, st: d.st }; }, alErrText: e => 'refused: ' + e.message, toast() {}, render() {}, go() {}, TY_K: {}, esc, canFeature: () => true, featureAt: () => 1, fmtPop: String, FRG_APPLY: {}, LZ_API: {}, EXT_PAGES: [], NAV_LABELS: {}, NAV_ICONS: {}, NAV_SVG: s => s, VIEWS_EXT: {}, lzMod: () => null, navGroups: () => [] });
  vm.runInContext(src, ctx); const F = window.EDICTUM_PROBE.frScen(), G = ctx.LZ_API.frscen === undefined ? vm.runInContext('LZ_API', ctx).frscen() : ctx.LZ_API.frscen(); assert.deepEqual(Object.keys(G.FRS_ST).sort(), [...QUIT_STAGES].sort());
  for (const st of ['neglect', 'dormant', 'active', 'x']) { G.FRSC.st = st; await F.frsRun('fade'); } assert.deepEqual(sent, ['neglect', 'dormant', 'active', 'quiet'].map(st => ({ op: 'frScenario', s: 'fade', st })), 'with no computer nation about'); await new Promise(r => setImmediate(r)); assert.equal(asked.length, 4, 'its day is run at once'); assert.equal(G.FRSC.err.fade, false);
  assert.match(F.frsDone('fade', { st: 'neglect' }), /nobody has commanded for 25 days/); assert.match(F.frsDone('fade', { st: 'dormant' }), /leaves with your nation/); assert.match(F.frsDone('fade', { st: 'active' }), /You command your army again/); assert.equal(F.FRS.filter(s => s.solo).map(s => s.k).join(), 'fade');
  assert.equal(await F.frsRun('war'), null); assert.equal(G.FRSC.err.war, true, 'the others still need one');
});
