// Captured cities and the Hall of Keys (24 December 2026; game/parts/js/2026-12-24-hall-of-keys.js, docs/captured-cities.md):
// fifty captured cities for every nation, ten more a level of its one Hall of Keys, the Governorate's two lines, an edict
// that waits when there is no room, and a city refused before that comes back to the desk. The part runs in a sandbox over
// stand-ins for what it wraps, with the limit's own functions and the wealth part's wlOf taken from the game.
//   node --test test/hall-of-keys.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { BQ_B } from '../functions/build-rules.js';
import { successor } from '../functions/war-rules.js';

const src = gameSource(), read = f => fs.readFileSync(new URL('../game/parts/js/' + f, import.meta.url), 'utf8');
const PART = '2026-12-24-hall-of-keys.js', NOW = Date.now(), DAY = 864e5, J = v => JSON.parse(JSON.stringify(v));
/* a function of the game by name, to the brace that ends it at the start of a line or on its own line */
function fn(name) {
  const i = src.indexOf(`\nfunction ${name}(`);assert.ok(i >= 0, name);const s = src.slice(i + 1), one = s.slice(0, s.indexOf('\n'));
  return one.endsWith('}') && !s.startsWith(`function ${name}(n,k,now,T,i){\n`) ? one : s.slice(0, s.indexOf('\n}') + 2);
}
function load(o = {}) {
  const toasts = [], answered = [];
  const T = { byId: { me: 0, v: 1 }, owner: Object.assign({}, o.owner), list: [] };
  const S = { mode: 'world', nation: o.nation || null };
  const c = {
    window: { EDICTUM_PROBE() {}, addEventListener() {} }, Date, Math, JSON, Object, Array, Map, Set, WeakMap, String, Number, console, isFinite, DAY, S, OBS: '', PV: null,
    CQ_MAX: 50, CQ_LV: 10, CQ_HARD: 170, CQ_UNSETTLED: 14 * DAY, CX_UG_MAX: 5, BUILDINGS: { farm: { n: 'Farm' } }, BTIER: {}, BLD_ICO: {}, DC_GLYPH: {},
    MILESTONES: [{ p: 25, b: [] }, { p: 50, c: 8, city: 1, b: ['spaceport'] }], COMMIT_HOOKS: [], NORM_HOOKS: [], HELP_EXT: [], HELP_SUM: {}, HELP_CH: [['econ', 'Cities and the economy', ['cities', 'trade']]],
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), fmtPopShort: p => p + ' million', esc: s => String(s),
    list: L => L.join(' and '), cxTier: b => ({ t: b.tr || 1, ln: b.ln || '' }), cxUps: b => b.ug || 0,
    bTierLineKey: (k, t, ln) => ln, territory: () => T, myId: () => 'me', nationHas: (n, k) => n.cities.some(x => (x.b || []).some(b => b.k === k)),
    CC_SET: new Set(['cc-gates']), CQ_SET: new Set(['cq-keys']), CC_ISSUES: [], CQ_ISSUES: [],
    ISSUE_BY_ID: { 'cc-gates': { o: [{ e: { ccc: 'keep', ccb: 1 } }, { e: { ccr: 1 } }] }, 'cq-keys': { o: [{ e: { cqc: 'keep' } }, { e: { cqr: 1 } }] }, other: { o: [{ e: {} }] } },
    toast: m => toasts.push(m), answer: (...a) => { answered.push(a); }, gmbOdds: () => '', nbUgLine: () => '', bldGain: () => ({ x: [] }), normCities() {}, cityState() {},
    ccOpen: n => (o.open || []).filter(C => !(n.ccd || []).includes(C.key)),
    ppLoyalty: ct => (ct.home ? { v: 100, parts: [], R: { home: true } } : { v: 45, parts: [[-55, 'born elsewhere']], R: { home: false, x: T.list[ct.hi], o: ct.hi } })
  };
  T.list = [{ id: 'me', n: S.nation }, { id: 'v', n: { cities: [] } }];
  vm.createContext(c);
  vm.runInContext(['cqHeld', 'cqCap', 'cqFull', 'cqKeeps', 'cqUnsettled', 'wlOf'].map(fn).join('\n') + '\n' + read(PART), c, { filename: PART });
  return { c, P: c.window.EDICTUM_PROBE.CK(), T, S, toasts, answered };
}
const hall = (o = {}) => Object.assign({ k: 'keyhall', s: NOW - 2 * DAY, d: NOW - DAY }, o);
/* a nation holding k captured cities, its Hall (b) in the capital on hex 0 */
const nation = (k, b, o = {}) => Object.assign({ name: 'Axe', answered: [], cities: [{ id: 'cap', c: 0, b: b ? [b] : [] }, ...Array.from({ length: k }, (_, i) => ({ id: 'q' + i, c: 100 + i, t: 1, b: [], cq: 'Vesad' }))] }, o);

test('fifty for every nation, ten more a level of the Hall of Keys, on to 170 at a gold II Viceroy’s Court', () => {
  const cap = b => { const n = nation(0, b);return load({ nation: n, owner: { 0: 0 } }).P.cqCap(n); };
  assert.equal(cap(null), 50);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(ug => cap(hall({ ug }))), [60, 70, 80, 90, 100, 110]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(ug => cap(hall({ tr: 2, ln: 'viceroy', ug }))), [120, 130, 140, 150, 160, 170]);
  assert.deepEqual([0, 5].map(ug => cap(hall({ tr: 2, ln: 'concord', ug }))), [110, 110], 'the House of Concord keeps the room of gold I');
  assert.equal(cap(hall({ d: NOW + DAY })), 50, 'not before it is finished');
  const n = nation(0, hall());assert.equal(load({ nation: n, owner: { 0: 1 } }).P.cqCap(n), 50, 'not while another nation holds its city');
  assert.match(src, /CQ_MAX=50,CQ_LV=10,CQ_HARD=CQ_MAX\+12\*CQ_LV,/, 'and a record is cut at what a gold II Court allows');
});

test('one per nation: the best one counts, and a captured city never brings a second', () => {
  const two = nation(0, hall({ ug: 1 }));two.cities.push({ id: 'b', c: 1, b: [hall({ ug: 3 })] });
  const { P, c } = load({ nation: two, owner: { 0: 0, 1: 0 } });
  assert.equal(P.cqCap(two), 90, 'never added together');assert.equal(P.BUILDINGS.keyhall.one, 1);
  assert.equal(P.cqKeeps(two, 'keyhall'), false);assert.equal(P.cqKeeps(two, 'farm'), true);assert.equal(P.cqKeeps(nation(0), 'keyhall'), true, 'a nation without one keeps it');
  assert.match(src, /cqBuildings\(F,now\)\.filter\(b=>cqKeeps\(n,b\.k\)\)/);assert.match(src, /\+x\.d<=now&&cqKeeps\(n,x\.k\)\)\.slice\(0,CITY_SLOTS\)/);
  assert.ok(c.MILESTONES.find(m => m.p === 50).b.includes('keyhall'));assert.equal(BQ_B.keyhall, P.BUILDINGS.keyhall.h, 'the server knows its hours');
  assert.deepEqual(Object.keys(P.BTIER.keyhall[2].lines), ['viceroy', 'concord']);
});

test('with no room an answer that keeps a city is turned back, and every other answer goes through', () => {
  const n = nation(50), { P, toasts, answered } = load({ nation: n, owner: { 0: 0 } });
  P.answer('cc-gates', 0);P.answer('cq-keys', 0);
  assert.equal(answered.length, 0, 'nothing decided');assert.equal(toasts.length, 2);
  assert.match(toasts[0], /^Axe holds the most captured cities it can \(50\)\. A Hall of Keys \(from 50 million people\) makes room for 10 more, and 10 more with each upgrade\. The edict stays on your desk\.$/);
  P.answer('cc-gates', 1);P.answer('cq-keys', 1);P.answer('other', 0);assert.equal(answered.length, 3);
  const m = nation(49), G = load({ nation: m, owner: { 0: 0 } });G.P.answer('cc-gates', 0);assert.equal(G.answered.length, 1, 'the fiftieth is taken');
  const g = nation(50, hall()), H = load({ nation: g, owner: { 0: 0 } });H.P.answer('cc-gates', 0);assert.equal(H.answered.length, 1, 'and past it with a Hall');
});

test('the edict says how much room there is before it is answered, and how to make more', () => {
  const keep = { e: { ccc: 'keep' } }, note = n => load({ nation: n, owner: { 0: 0 } }).P.ckOptNote(keep, n, { id: 'cc-gates' });
  assert.equal(note(nation(12)), 'Your captured cities: 12 of 50, 13 with this one.');
  assert.match(note(nation(50)), /^No room: you hold 50 of 50 captured cities\. .* Until then this edict waits\.$/);
  assert.match(note(nation(60, hall())), /The next upgrade of your Hall of Keys makes room for 10 more\./);
  assert.match(note(nation(110, hall({ ug: 5 }))), /Retooled to a Viceroy’s Court, your Hall of Keys makes room for 10 more\./);
  assert.match(note(nation(120, hall({ tr: 2, ln: 'viceroy' }))), /The next upgrade of your Viceroy’s Court makes room for 10 more\./);
  assert.match(note(nation(170, hall({ tr: 2, ln: 'viceroy', ug: 5 }))), /No nation can hold more\. In peacetime you can abandon a captured city on the Cities page\. Until then this edict waits\.$/);
  assert.match(note(nation(110, hall({ tr: 2, ln: 'concord' }))), /A House of Concord makes no more room\. In peacetime you can abandon/);
  const { P } = load({ nation: nation(1) });assert.equal(P.ckOptNote({ e: { ccr: 1 } }, nation(1), { id: 'cc-gates' }), '', 'only where a city is kept');
});

test('a city refused before today comes back to the desk once, when there is room', () => {
  const C = (key, c, at) => ({ key, c, at, nm: 'City ' + key }), open = [C('v:a', 500, 1000), C('v:b', 501, 2000), C('v:s', 502, 3000)];
  const mk = o => nation(10, null, { ccd: ['v:a', 'v:b', 'v:s'], prt: { 502: { sk: 3100 } }, answered: [{ id: 'cc-gates', o: 0, t: 900000 }], ...o });
  const n = mk(), { P, c } = load({ nation: n, owner: { 0: 0 }, open });
  assert.deepEqual(J(P.ckAgain(n, null, NOW)), ['There is room for City v:b now: its fate is back on your desk.'], 'the latest, for the one answer that kept nothing; not one it sacked');
  assert.deepEqual(J(n.ccd), ['v:a', 'v:s']);assert.equal(n.ckr, NOW);
  assert.deepEqual(J(P.ckAgain(n, null, NOW + 1)), [], 'once');
  const m = mk({ answered: [{ id: 'cc-gates', o: 0, t: 3 }, { id: 'cc-gates', o: 1, t: 900000 }] });
  assert.deepEqual(J(P.ckAgain(m, null, NOW)), [], 'an answer whose city was kept (taken at the same moment), or that kept none, brings nothing back');
  assert.ok(c.COMMIT_HOOKS.includes(P.ckAgain));const r = {};c.NORM_HOOKS[0](r, { ckr: 5 });assert.equal(r.ckr, 5, 'and the record remembers it was looked at');
});

test('the House of Concord: captured cities settle sooner and are more loyal, for its own nation only', () => {
  const at = ug => { const n = nation(1, hall({ tr: 2, ln: 'concord', ug }));const { P, T } = load({ nation: n, owner: { 0: 0 } });return { P, T, ct: { hi: 0, tT: T } }; };
  for (const [ug, days, v] of [[0, 7, 55], [3, 4, 61], [5, 2, 65]]) {
    const { P, T, ct } = at(ug);assert.equal(P.cqUnsettled(ct, NOW) / DAY, days);
    const L = P.ppLoyalty(ct, T, NOW);assert.equal(L.v, v);assert.equal(L.parts.at(-1)[1], 'The House of Concord');
  }
  const { P, T } = at(5);assert.equal(P.cqUnsettled({ hi: 1, tT: T }, NOW) / DAY, 14);assert.equal(P.ppLoyalty({ hi: 1 }, T, NOW).v, 45, 'another nation’s captured cities');
  assert.equal(P.ppLoyalty({ hi: 0, home: true }, T, NOW).v, 100, 'a city of its own is as it was');
  const vic = load({ nation: nation(1, hall({ tr: 2, ln: 'viceroy', ug: 5 })), owner: { 0: 0 } });assert.equal(vic.P.cqUnsettled({ hi: 0, tT: vic.T }, NOW) / DAY, 14, 'not the Viceroy’s Court');
  assert.match(src, /c\.cq&&now-\(\+c\.t\|\|0\)<cqUnsettled\(ct,now\)\)/);
});

test('How to play has a topic of its own, and the Cities page, the war office and the attack panel give the limit', () => {
  const { P, c } = load({ nation: nation(1), owner: { 0: 0 } }), h = P.ckHelp();
  assert.deepEqual(J(c.HELP_CH[0][2]), ['cities', 'captured', 'trade'], 'in the contents, after Cities');
  assert.equal(c.HELP_EXT[0].t, 'Captured cities');assert.equal(c.HELP_SUM.captured(), 'Every nation may hold 50 captured cities, and up to 170 with a Hall of Keys.');
  assert.match(h, /up to <b>50 captured cities<\/b>/);assert.match(h, /That makes 60, 70, 80, 90, 100, and 110 at gold/);assert.match(h, /from 120 to 170 at gold II/);
  assert.match(h, /the limit stays at 110/);assert.match(h, /A nation can have only one\./);assert.match(h, /waits on your desk until you make room/);
  assert.match(src, /captured cities have a limit of their own, \$\{CQ_MAX\} for every nation/, 'said under Cities too');
  assert.match(src, /You may keep up to \$\{CQ_MAX\} captured capitals and cities in all, and more with a Hall of Keys/, 'and under War');
  assert.match(src, /\['captured cit\(\?:y\|ies\)','Captured city',.*'captured'\],/, 'and in the glossary');
  assert.equal(src.split("add('Captured cities',()=>`${cqHeld(n)} of ${cqCap(n)} you may hold`)").length, 3, 'the reader’s own count under Captured cities and War');
  assert.match(src, /\$\{oq\} of \$\{cqm\} captured/);assert.match(src, /Captured cities: <b>\$\{cqHeld\(S\.nation\)\} of \$\{cqCap\(S\.nation\)\}<\/b>/);assert.match(src, /rows\.push\(\['Your captured cities',/);
  assert.match(src, /if\(k==='buy'\|\|k==='vote'\)\{const full=cqFull\(S\.nation\);if\(full\)/, 'a free city is not paid for when there is no room for it');
});

test('the server follows: a government can never flee to a city past the fortieth that is held by the enemy', () => {
  const occ = Array.from({ length: 60 }, (_, i) => 'c' + i), them = { cities: [{ id: 'cap', c: 1 }, ...occ.map((id, i) => ({ id, c: 10 + i, b: [{ k: 'farm', d: 1 }] })), { id: 'free', c: 99, b: [] }] };
  assert.equal(successor(them, { prior: [], occ, now: NOW }).id, 'free');
  assert.match(fs.readFileSync(new URL('../functions/index.js', import.meta.url), 'utf8'), /data\.occ\.filter\(x => typeof x === 'string' && x\.length <= 16\)\.slice\(0, 300\)/);
  assert.match(src, /s&&s\.length<=16\)\)\]\.slice\(0,300\);/, 'the attacker’s page sends as many');
});
