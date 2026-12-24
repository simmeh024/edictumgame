// A page still on a build from before 24 December 2026 keeps ten captured cities of a record and no Hall of Keys, and
// saved the nation so. The server puts back what such a page could not see and nothing its player gave up
// (functions/city-keep.js), and this build's page takes it up again (2026-12-24-hall-of-keys.js, ckTakeBack). The older
// page here is the game's own normCities, cut at ten and without the Hall: word for word what main had on 23 December.
// The save itself is in test/server-save.test.mjs. Run with: node --test test/city-keep.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { cityKeep, cityKept, OLD_CAP, OLD_LISTS, HALL } from '../functions/city-keep.js';

const src = gameSource(), read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), J = v => JSON.parse(JSON.stringify(v));
const NOW = Date.now(), DAY = 864e5, PART = '2026-12-24-hall-of-keys.js';
function fn(name) {
  const i = src.indexOf(`\nfunction ${name}(`);assert.ok(i >= 0, name);const s = src.slice(i + 1), one = s.slice(0, s.indexOf('\n'));
  return one.endsWith('}') && (one.match(/\{/g) || []).length === (one.match(/\}/g) || []).length ? one : s.slice(0, s.indexOf('\n}') + 2);
}
const cleaner = { Date, Set, Object, Array, Number, isFinite, DAY, MAP: { N: 9000, T: new Uint8Array(9000).fill(2) }, MAP_T0: [], MAP_VER: 5, MAX_CITIES: 82,
  isdHexOf: () => false, cellOf: l => (Number.isInteger(l) ? l : -1), paidClean: () => null, bCost: () => ({}), whExtras: () => ({}), elExtras: () => ({}),
  cxBldExtras: b => (b.ug ? { ug: b.ug } : {}), cxCityExtras: () => ({}), ccFrom: c => (c.cf ? { cf: c.cf, cfi: c.cfi } : {}) };
/* the older page: a record as it reads it, and the nation it saves */
const old = vm.createContext({ ...cleaner, CQ_HARD: 10, BUILDINGS: { farm: {}, wall: {} } });vm.runInContext(fn('normCities'), old);
const LISTS = { ccd: 60, cqd: 20, czr: 60 };
function oldPage(d) {
  const n = J(d);delete n.cqw;delete n.cqk;       // a field it does not know goes to the private half, which the server does not read
  n.cities = J(old.normCities(n));if (n.mvCap) n.mvCap.b = n.mvCap.b.filter(b => b.k !== HALL);
  for (const k in LISTS) if (n[k]) n[k] = n[k].slice(-LISTS[k]);
  return n;
}
/* this build's page: its part and its cleaner, over the nation S.nation */
function page(nation) {
  const says = [], calls = { local: 0 }, heard = [];
  const c = { ...cleaner, window: { EDICTUM_PROBE() {}, addEventListener: (t, f) => heard.push([t, f]) }, console, Math, JSON, Map, WeakMap, String, S: { mode: 'world', nation }, OBS: '', PV: null, CQ_KEEP: 250,
    CQ_MAX: 50, CQ_LV: 10, CQ_HARD: 170, CX_UG_MAX: 5, BUILDINGS: { farm: { n: 'Farm' }, wall: {} }, BTIER: {}, BLD_ICO: {}, DC_GLYPH: {}, MILESTONES: [{ p: 50, b: [] }], COMMIT_HOOKS: [], NORM_HOOKS: [], HELP_EXT: [], HELP_SUM: {}, HELP_CH: [],
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), fmtPopShort: String, esc: String, clone: J, list: a => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a.at(-1)), CC_SET: new Set(), CQ_SET: new Set(), CC_ISSUES: [], CQ_ISSUES: [], ISSUE_BY_ID: {},
    territory() { throw new Error('no map'); }, myId: () => 'me', nationHas: () => false, wlOf: () => null, toast: m => says.push(m), saveLocal() { calls.local++; }, render() {}, answer() {}, gmbOdds: () => '', nbUgLine: () => '', bldGain: () => null, cityState() {}, ccOpen: () => [], ppLoyalty: () => null };
  vm.createContext(c);vm.runInContext(['normCities', 'cqHeld', 'cqCap', 'cqFull', 'cqKeeps', 'cqUnsettled'].map(fn).join('\n') + '\n' + read('../game/parts/js/' + PART), c, { filename: PART });
  const P = c.window.EDICTUM_PROBE.CK();
  /* a record as this page reads it, and a commit on it */
  const load = d => { const n = J(d);n.cities = J(P.normCities(n));delete n.cqw;delete n.cqk;c.NORM_HOOKS.at(-1)(n, d);return n; };
  const commit = n => { c.COMMIT_HOOKS.at(-1)(n, c.S.nation);c.S.nation = n;return J(n); };
  return { c, P, load, commit, says, calls, heard };
}
const taken = (i, o = {}) => ({ id: 'q' + i, c: 100 + i, nm: 'Taken ' + i, t: NOW - DAY, b: [{ k: 'farm', s: 1, d: 2 }], cq: 'Vesad', cf: 'v', cfi: 'c' + i, ...o });
const hall = (o = {}) => ({ k: HALL, s: 1, d: 2, ug: 3, ...o });
/* a nation of a capital, a founded city, k captured cities and a Hall in the capital, as this build's page saved it */
const nation = (k, o = {}) => ({ name: 'Axe', reg: 'r1', founded: 7, cv: 5, loc: 1, cities: [{ id: 'cap', c: 1, nm: '', t: 1, b: [{ k: 'wall', s: 1, d: 2 }, hall()] }, { id: 'own', c: 2, nm: 'Own', t: 1, b: [] }, ...Array.from({ length: k }, (_, i) => taken(i + 1))], cqw: 'x', ...o });
const ids = n => n.cities.map(c => c.id).sort().join(), hallOf = n => n.cities.flatMap(c => c.b.filter(b => b.k === HALL).map(b => [c.id, b.ug]));

test('twelve captured cities and a Hall, saved by an older page: all of it is still there', () => {
  const before = nation(12), sent = oldPage(before);
  assert.equal(sent.cities.filter(c => c.cq).length, 10, 'what the older page made of it');assert.deepEqual(hallOf(sent), []);
  sent.motto = 'From the old tab';const k = cityKeep(sent, before);
  assert.equal(ids(sent), ids(before));assert.deepEqual(hallOf(sent), [['cap', 3]]);
  assert.deepEqual(sent.cities.find(c => c.id === 'q12'), before.cities.at(-1), 'with its buildings and where it came from');
  assert.equal(sent.motto, 'From the old tab', 'the rest of the save stands');assert.deepEqual(sent.cqk, ['q11', 'q12']);
  assert.equal(cityKept(k), '2 cities,keyhall');assert.deepEqual(k.c.map(c => c.id), ['q11', 'q12']);assert.deepEqual(k.h, { id: 'cap', b: hall() });
  k.c[0].nm = 'x';assert.equal(sent.cities.find(c => c.id === 'q11').nm, 'Taken 11', 'the answer is a copy');
  k.c[0].nm = 'Taken 11';assert.deepEqual(cityKeep(sent, before), k, 'the transaction run again: the same answer');assert.deepEqual(sent.cqk, ['q11', 'q12']);assert.equal(ids(sent), ids(before));
  const all = nation(170), cut = oldPage(all);cityKeep(cut, all);assert.equal(ids(cut), ids(all), 'and 160 of them');
});

test('the same tab goes on for days, and its player gives up a city it can see', () => {
  let before = nation(12);const tab = oldPage(before);
  for (let i = 0; i < 3; i++) { const n = J(tab);cityKeep(n, before);assert.equal(ids(n), ids(before));before = n; }
  tab.cities = tab.cities.filter(c => c.id !== 'q3');
  for (let i = 0; i < 3; i++) { const n = J(tab);cityKeep(n, before);assert.equal(n.cities.filter(c => c.cq).length, 11, 'one abandoned, and not one more');assert.ok(!ids(n).split(',').includes('q3'));assert.deepEqual(hallOf(n), [['cap', 3]]);before = n; }
  /* and loaded again on that build: it sees one of the two it did not */
  const n = oldPage(before);assert.equal(n.cities.filter(c => c.cq).length, 10);cityKeep(n, before);assert.equal(ids(n), ids(before));
});

test('what a page that knows them leaves out, its player gave up', () => {
  const before = nation(12), n = nation(11);n.cities[0].b.pop();
  assert.equal(cityKeep(n, before), null);assert.equal(n.cities.length, 13);assert.deepEqual(hallOf(n), []);
  const m = nation(12, { cqk: ['q11'] });cityKeep(m, before);assert.equal(m.cqk, undefined, 'the server’s note goes with the first whole save');
  const few = nation(9);few.cities[0].b.pop();const o = oldPage(few);o.cities = o.cities.filter(c => c.id !== 'q9');
  assert.equal(cityKeep(o, few), null, 'nothing an older page could not see');assert.equal(o.cqk, undefined);
});

test('a capital that moves, a nation that moves or falls, and a new nation', () => {
  const before = nation(12);
  /* the government fled to the founded city; the capital that fell, and the Hall in it, are gone from the list */
  const fled = oldPage(before);fled.loc = 2;fled.cities = [fled.cities[1], ...fled.cities.slice(2)];
  const k = cityKeep(fled, before);assert.equal(k.h, null);assert.equal(fled.cities[0].id, 'own');assert.equal(fled.cities.filter(c => c.cq).length, 12);assert.deepEqual(hallOf(fled), []);
  /* the capital settled again elsewhere in the region: the captured cities stay behind, the Hall was packed with it */
  const moving = oldPage(before);Object.assign(moving, { loc: null, cities: [], mvCap: { id: 'cap', nm: '', t: 1, b: [{ k: 'wall', s: 1, d: 2 }] } });
  assert.equal(cityKept(cityKeep(moving, before)), HALL);assert.deepEqual(moving.cities, []);assert.deepEqual(moving.mvCap.b.map(b => b.k), ['wall', HALL]);
  const settled = oldPage(moving);settled.loc = 500;settled.cities = [{ ...settled.mvCap, c: 500 }];delete settled.mvCap;
  cityKeep(settled, moving);assert.equal(ids(settled), 'cap');assert.deepEqual(hallOf(settled), [['cap', 3]]);
  const abroad = oldPage(before);Object.assign(abroad, { reg: 'r2', loc: 2, cities: [{ id: 'cap', c: 2, nm: '', t: 1, b: [] }] });
  cityKeep(abroad, before);assert.equal(ids(abroad), 'cap', 'another region');
  const fresh = { ...oldPage(before), founded: 9, cities: [{ id: 'cap', c: 1, nm: '', t: 1, b: [] }] };
  assert.equal(cityKeep(fresh, before), null, 'founded anew');assert.equal(ids(fresh), 'cap');
  for (const x of [[null, before], [{}, null], [{ founded: 7 }, before], [{ founded: 7, cities: 'x' }, before], [oldPage(before), { founded: 7 }]]) assert.equal(cityKeep(...x), null);
});

test('a city the older page founded on a hex it thought free gives way', () => {
  const before = nation(12), n = oldPage(before);n.cities.push({ id: 'new', c: 112, nm: 'New', t: NOW, b: [] });
  cityKeep(n, before);assert.equal(ids(n), ids(before));
});

test('the fates decided and the cities razed past what an older page keeps', () => {
  const L = (k, f) => Array.from({ length: k }, (_, i) => f(i)), before = nation(12, { ccd: L(70, i => 'v:' + i), cqd: L(25, i => 'f' + i), czr: L(64, i => ({ c: i, d: 'v', id: 'c' + i, t: i, nm: 'R' + i })) });
  const n = oldPage(before);n.ccd = n.ccd.concat('v:new').slice(-60);
  const k = cityKeep(n, before);assert.deepEqual(n.ccd, before.ccd.concat('v:new'));assert.deepEqual(n.cqd, before.cqd);assert.deepEqual(n.czr, before.czr);assert.deepEqual(k.l, { ccd: n.ccd, cqd: n.cqd, czr: n.czr });
  for (const f in LISTS) assert.equal(OLD_LISTS[f][0], LISTS[f]);assert.equal(OLD_CAP, 10);
});

test('this page signs what it holds, and never a copy an older tab cut', () => {
  const X = page(null), n = X.commit(X.load(nation(12)));assert.equal(n.cqw, '12.1.0.0.0');
  X.c.S.nation = X.load(n);assert.equal(X.c.S.nation.cqw, n.cqw, 'read back');
  /* the copy an older tab left in this browser keeps the field it did not know, and its count is not its own */
  const copy = { ...oldPage(n), cqw: n.cqw, _fk: ['cqw'] }, cut = X.load(copy);assert.equal(cut.cqw, undefined);
  X.c.S.nation = cut;const sent = X.commit({ ...J(cut), motto: 'x' });assert.equal(sent.cqw, undefined, 'so the server is asked');
  const k = J(cityKeep(sent, n));X.heard.find(h => h[0] === 'edictum:saved')[1]({ detail: { cq: k } });
  const now = X.c.S.nation;assert.equal(ids(now), ids(n));assert.deepEqual(J(hallOf(now)), [['cap', 3]]);assert.equal(now.cqw, n.cqw, 'whole, and signed');
  assert.equal(X.calls.local, 1);assert.equal(X.says[0], '2 captured cities and the Hall of Keys are back. A page still on an older version of Edictum had left them out of your nation.');
  X.P.ckTakeBack(k);assert.equal(X.calls.local, 1, 'a second answer changes nothing');assert.equal(X.says.length, 1);
  /* the eleventh abandoned here, and the Hall demolished: signed in the very save that takes them below what an older page holds */
  const Y = page(null);Y.c.S.nation = Y.load({ ...nation(11), cqw: undefined });const m = J(Y.c.S.nation);m.cities.pop();m.cities[0].b.pop();
  const gone = Y.commit(m);assert.equal(gone.cqw, '10.0.0.0.0');assert.equal(cityKeep(gone, nation(11)), null);assert.equal(gone.cities.length, 12);
  const Z = page(null), small = nation(3);small.cities[0].b.pop();assert.equal(Z.commit(Z.load(small)).cqw, undefined, 'a nation with nothing to lose carries nothing');
});

test('every way of saving asks the server’s rule before the record is made, and tells the page', () => {
  const civic = read('../functions/civic.js'), shim = read('../src/shim.js'), i = civic.indexOf('async function settleSave('), at = civic.indexOf('cityKeep(n, before)', i);
  assert.ok(at > i && at < civic.indexOf('bqSettle(n, before', i) && at < civic.indexOf('const result = { j: JSON.stringify(n)', i), 'before the queue is settled and the record permitted');
  assert.equal((civic.match(/\.\.\.\((?:s\.)?cqKept \? \{ cq: (?:s\.)?cqKept \} : \{\}\)/g) || []).length, 2);
  assert.equal((shim.match(/cq: isObj\((?:done|approved)\.cq\) \? (?:done|approved)\.cq : null/g) || []).length, 2);
});
