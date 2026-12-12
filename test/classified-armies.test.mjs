// Bug VIT-I286S (12 Dec 2026): a player saw Caed's brigades under Alliances while Caed's nation page and statistics
// marked the army classified. The Alliances pages (the members, the totals, the war room, its table and the war
// planner) and the map's nation panels printed brigades() with no clearance check. They now ask armyHid, the nation
// page's own rule (clsHide 'mil'). The game's own code runs here, cut from the joined page.
//   node --test test/classified-armies.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const cut = (from, to) => { const a = html.indexOf(from), b = html.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from); return html.slice(a, b); };
const CLS = cut('const VL_SECS=[', "/* each section's HTML by key");
const ARMY = cut('function armyHid(x,now)', '\n}\n') + '\n}\n';

const DAY = 864e5, NOW = Date.UTC(2026, 11, 12, 20, 0);
const fmt0 = v => Math.round(v).toLocaleString('en-US');
function game(nations, over = {}) {
  const ctx = {
    DAY, OBS: '', S: { nation: { name: 'Visitor', ifl: {} } }, CV_KINDS: { g: { n: 'Gather intelligence' } },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    pol: n => (n && n.policies) || {}, buLv: () => 0, obsStaff: () => false, pgAvailable: () => true,
    ibFile: (n, id) => (n && n.ifl && n.ifl[id]) || {}, ibFileSet: () => {}, rng: () => () => 0.5, hash: () => 1,
    fmtDate: t => new Date(t).toISOString().slice(0, 10), rel: () => 'just now', fmt0,
    brigades: n => n.b, brig: n => fmt0(n.b) + (n.b === 1 ? ' brigade' : ' brigades'),
    findNation: id => nations.find(x => x.id === id), ...over
  };
  vm.createContext(ctx);
  vm.runInContext(CLS + ARMY + '\n;this.G={armyHid,armyWords,armiesOf,armiesWords,CLS_TIP};', ctx);
  return ctx;
}
const me = { id: 'me', me: true, n: { name: 'Quorvale', b: 1200, vl: { c: ['mil'] } } };
const caed = { id: 'caed', n: { name: 'Caed', b: 4321, vl: { c: ['mil', 'eco'] } } };
const open = { id: 'ola', n: { name: 'Ola', b: 34, vl: { c: ['eco'] } } };
const npc = { id: 'npc1', npc: true, n: { name: 'Gravia', b: 77, npc: true } };
const ALL = [me, caed, open, npc];

test('a visitor without a file sees no figure for a classified army, only the stamp that says why', () => {
  const { G } = game(ALL);
  assert.equal(G.armyHid(caed, NOW), true);
  const w = G.armyWords(caed, NOW);
  assert.doesNotMatch(w, /4,321|brigade/);
  assert.match(w, /^Army <span class="cls-st sm" title="[^"]+">Classified<\/span>$/);
  assert.ok(w.includes('title="' + G.CLS_TIP + '"'));
});

test('the nation itself, a nation that keeps its army open, and a computer nation show their brigades', () => {
  const { G } = game(ALL);
  assert.equal(G.armyWords(me, NOW), '1,200 brigades');
  assert.equal(G.armyWords(open, NOW), '34 brigades');
  assert.equal(G.armyWords(npc, NOW), '77 brigades');
});

test('what agents read opens the army for 7 days, as on the nation page; being allies does not', () => {
  const g = game(ALL);
  g.S.nation.allyOf = 'caed';
  g.S.nation.ifl.caed = { r: { mil: NOW - 2 * DAY } };
  assert.equal(g.G.armyWords(caed, NOW), '4,321 brigades');
  g.S.nation.ifl.caed = { r: { mil: NOW - 8 * DAY } };
  assert.equal(g.G.armyHid(caed, NOW), true);
  g.S.nation.ifl.caed = { r: { eco: NOW - DAY } };
  assert.equal(g.G.armyHid(caed, NOW), true, 'reading the economy does not open the army');
});

test('staff observing see every army; a player observing a region sees what a stranger does', () => {
  assert.equal(game(ALL, { OBS: 'greywater', obsStaff: () => true }).G.armyHid(caed, NOW), false);
  assert.equal(game(ALL, { OBS: 'greywater' }).G.armyHid(caed, NOW), true);
});

test('a total counts the armies the reader may see and names the classified ones, so none can be had by subtraction', () => {
  const { G } = game(ALL);
  assert.equal(G.armiesWords(['me', 'caed', 'ola'], NOW), '1,234 brigades + 1 classified army');
  assert.equal(G.armiesWords(['me', 'ola', 'npc1'], NOW), '1,311 brigades');
  assert.equal(G.armiesWords(['caed'], NOW), '1 classified army');
  const two = { id: 'two', n: { name: 'Two', b: 9, vl: { c: ['mil'] } } };
  assert.equal(game([...ALL, two]).G.armiesWords(['caed', 'two', 'gone'], NOW), '2 classified armies');
  assert.equal(game([{ id: 'one', n: { name: 'One', b: 1 } }]).G.armiesWords(['one'], NOW), '1 brigade');
  assert.doesNotMatch(G.armiesWords(['me', 'caed'], NOW), /4,321|5,521/);
});

// every place on the Alliances pages and the map's panels that shows a nation's army asks armyHid first
const body = name => { const a = html.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = html.indexOf('\nfunction ', a + 9); return html.slice(a, b < 0 ? undefined : b); };
test('the Alliances pages and the map panels print no army without asking armyHid', () => {
  assert.equal(html.includes('alBrigades('), false, 'the unchecked alliance total is gone');
  for (const f of ['alHead', 'alMembersHTML', 'alWarRoomHTML', 'alJoinHTML', 'alPlanHTML', 'alWarTableSVG']) {
    const s = body(f);
    assert.match(s, /armyHid\(|armyWords\(|armiesWords\(/, f + ' asks for clearance');
    assert.doesNotMatch(s, /\bbrig\(/, f + ' prints no army unchecked');
    for (const m of s.matchAll(/\bbrigades\(/g)) assert.match(s.slice(Math.max(0, m.index - 60), m.index), /armyHid\(/, f + ': brigades() only after armyHid');
  }
  for (const f of ['mapPanel0', 'obsMapPanel']) assert.ok(body(f).includes('<dt>Army</dt><dd>${armyHid(x)?CLS_BAR:brig(x.n)}</dd>'), f);
});
