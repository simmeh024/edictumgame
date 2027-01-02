// A division for a hex, on the page (#826; game/lazy/casend.js, game/parts/js/2026-12-26-ca-send.js; docs/ca-odds.md): the
// list under a tapped hex and its order. The rules are the server's own copies and the odds come from the server's own code
// (functions/ca-odds.js) over a stand-in database, so what is drawn here is what a player gets. This checks:
//   - who is listed: every division that can reach the hex, the soonest there first, from its base or the hex it stands on;
//     one on its way is counted, one without a way too; the route is one the server takes (marchRules, marchCheck);
//   - a row: the odds as a range, Best choice, readiness, way, and only the strengths and weaknesses that count on that hex;
//   - one opened: the four buckets of both sides, each number a button that opens its parts, the enemy's only as far as known;
//   - the order: what is sent, and what happens after; no war, a truce, a peace offered, days of grace, a full cap;
//   - asked once for the same question, again when a minute old; an error says so and can be tried again;
//   - a move onto own land or a held hex: once opened, with its time, and no odds asked;
//   - a computer nation's land as any nation's once it has its army (#810), with today's way to declare war on one;
//   - friendly land passed through and named, closed land gone around with what that costs, and the question whether to go to war
//     for it (#925), or to ask for passage; land a nation let this one over, hex by hex and in time (#927);
//   - nothing where Citadel Ares 1 is off, for a page that only looks, for a computer nation with no army and for allies.
// The server's side is test/ca-odds.test.mjs; in a real page, test/ca-send-e2e.mjs. Run with: node --test test/ca-send.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as O from '../functions/ca-odds.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as FT from '../functions/ca-fight.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const J = x => JSON.parse(JSON.stringify(x));   /* the page's lists are another realm's */
const MIN = 60000, T0 = 1_700_000_000_000, REG = 'forbidden', M = MS.regionMap(REG), N = M.cols * M.rows;
const VALS = { ...Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def])), ...STAND_IN, 'battle.dig': 0.3, 'battle.surprise': 0.2 };
const T = Array.from({ length: N }, (_, c) => (M.land[c] ? { lowland: 2, hills: 3, mountains: 4 }[FT.groundAt(REG, c).terrain] : M.shallow[c] ? 1 : 0));
/* a straight run of eight land hexes: the base, own land, and the last ones the enemy's */
const row = [...Array(N).keys()].find(c => c % M.cols < M.cols - 9 && Array.from({ length: 8 }, (_, i) => c + i).every(x => T[x] === 2 && !FT.groundAt(REG, x).forest));
const at = i => row + i, BASE = at(1), FOE1 = at(5), FOE2 = at(6);
const slot = (m, c, x = 0, more = {}) => ({ m, x, pk: c, u: { 1: c }, wc: 0, ...more });
const division = (n, s, more = {}) => ({ b: 'B1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s, ...more });
const DIVS = () => ({ D1: division(1, [slot('landship', 60, 2)]), D2: division(2, [slot('boltRifle', 30)]) });
const head = divs => ledgerNext(ledgerEmpty(), Object.entries(Object.values(divs).flatMap(d => d.s).reduce((o, s) => ({ ...o, [s.m]: (o[s.m] || 0) + s.u[1] }), {})).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;

function game({ divs = DIVS(), marches = [], own = [0, 1, 2, 3, 4], theirs = [5, 6, 7], war = { war: true, direct: true, byMe: true }, title = 'standing', npc = false, ally = false, cap = '', safe = 0, foeRec = {}, vals = VALS, fail = null, hold = 0, pause = false, truce = 0, base = 7, spied = null, zatra = [], friend = false, can = true, hid = false, put = [] } = {}) {
  const P = { now: T0 + 5 * MIN, sent: [], toasts: [], drawn: 0, asked: [] };
  const owner = new Int32Array(N).fill(-1); for (const i of own) owner[at(i)] = 0; for (const i of theirs) owner[at(i)] = 1;
  const enemy = { id: 'nB', n: { name: 'Brask', army: 1, ...foeRec }, me: false, npc, hid: false }, me = { id: 'nA', n: { name: 'Ardent' }, me: true, npc: false, hid: false };
  /* a third nation, on the hexes named: a friend, or not (#925) */
  const third = { id: 'nZ', n: { name: 'Zatra' }, me: false, npc: false, hid }; for (const c of zatra) owner[c] = 2; for (const c of put) owner[c] = 0;
  P.T = { owner, byId: { nA: 0, nB: 1, nZ: 2 }, list: [me, enemy, third], isCap: new Uint8Array(N) }; P.too = []; P.boxes = []; P.can = can; P.lets = new Map(); P.may = {}; P.room = [];
  P.CDV = { army: { rv: 4, reg: REG, div: divs, rs: {} }, head: head(divs), ui: {}, msg: '', busy: false };
  P.CMR = { all: new Map(marches.map(m => [m.id, m])) };
  P.CAB = { mine: [{ id: 'B1', c: BASE, lv: 1, nm: 'Fort Ardent' }], sum: new Map([['nB', { title, bases: [{ id: 'b1', hex: at(base), lv: 1, nm: 'Fort Brask' }] }]]) };
  P.CSN = { q: new Map(), c: -1, div: '', part: '', mv: false, busy: '', msg: '', asked: 0 };
  P.S = { nation: { name: 'Ardent', wars: { nB: { t: T0 } }, policies: {} }, uid: 'nA', view: 'map', mode: 'world' };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const mods = {}, win = {}, box = { window: win, document: { activeElement: null, querySelectorAll: () => [] }, Date: class extends Date { static now() { return P.now; } }, Map, Set, Math, Number, Array, Object, JSON, Infinity, String, Float64Array, Int32Array, Uint8Array, Promise, Error, parseInt, console };
  vm.createContext(box);
  const load = (name, G) => { vm.runInContext(read(`game/lazy/${name}.js`), box); mods[name] = win.EdictumLazy[name](G); };
  /* the server's own answer, from the same world */
  P.db = () => fakeDb({
    'nations/nA': { reg: REG, army: 1, j: JSON.stringify(P.S.nation) }, 'nations/nB': { reg: REG, army: 1, j: JSON.stringify(enemy.n) },
    'caLedger/nA': P.CDV.head, 'caForces/nA': P.CDV.army, 'caForces/nA/bas/B1': { reg: REG, c: BASE, lv: 1, at: 0 }, ...Object.fromEntries(marches.map(m => ['caForces/nA/mar/' + m.id, { ...m, reg: REG }])),
    'caPublic/nB': { reg: REG, title, bases: [{ id: 'b1', hex: at(base), lv: 1, nm: 'Fort Brask' }] }, ...(spied ? { 'caForces/nA/spy/nB': { v: 1, reg: REG, f: spied } } : {}),
  });
  win.claude = { use: async () => ({ request: async q => {
    P.sent.push(JSON.parse(JSON.stringify(q)));
    if (P.fail) throw new Error(P.fail);
    if (q.op === 'caOdds') { const db = P.db(); return db.runTransaction(tx => O.oddsAnswer(tx, db, { uid: 'nA', reg: REG, parts: caPartsOf(null), cfg: { v: 1, vals }, q: O.oddsInput(q), now: P.now })); }
    return { ok: true, rv: 5, id: 'm9', k: q.g.endsWith('e') ? 'at' : 'mv', at: [], end: P.now + 90 * MIN, rd: { gr: 1, p: 2, t: P.now }, sea: false };
  } }) };
  P.fail = fail;
  const common = { caPzOn: () => (pause ? { w: 'admin' } : null), caPzSay: () => 'The wars are paused.', S: P.S, CDV: P.CDV, CAB: P.CAB, CMR: P.CMR, esc, toast: t => P.toasts.push(t), caCfg: k => vals[k], cabMine: () => P.CAB.mine, lzMod: n => mods[n] || null, pol: n => n.policies || {}, regMs: x => x, fmtWait: ms => Math.ceil(ms / MIN) + ' min', rel: t => Math.round((P.now - t) / MIN) + ' min ago', placePhrase: c => 'at ' + c, cmrDue: () => { P.due = (P.due || 0) + 1; } };
  load('camarchcore', {}); load('cadivcore', {}); load('careadycore', {});
  load('cadivs', { ...common, CAB_LV: ['', 'Outpost'], render: () => {}, cabActs: () => true, cabPaid: () => {}, cabLack: () => [], cabCost: () => '', maxReady: () => 3, READY_BASE: 3, RESERVE_READY: 1, rsFxN: () => ({}), MAP: { COLS: M.cols } });
  load('casend', { ...common, CSN: P.CSN, CPW_TITLES: { militia: 'Militia', standing: 'Standing Army', regional: 'Regional Power', hyper: 'Hyperpower' }, MAP: { N, COLS: M.cols, T }, MAP_T0: T, list: a => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]), peaceWhen: t => new Date(t).toISOString().slice(11, 16), territory: () => P.T, cityState: () => ({ byCell: new Map() }), myId: () => 'nA',
    lets: now => new Map([...P.lets].filter(([, l]) => l.x > now)), askMay: id => P.may[id] || { k: '' }, askSig: () => JSON.stringify([P.may, [...P.lets].map(([id, l]) => [id, l.x, [...l.hx]])]), askRoom: (id, el, o) => P.room.push([id, o]),
    alSame: (_, id) => id === 'nZ' && friend, warCan: x => { P.boxes.push(x.id); return x.id === 'nZ' && P.can; }, warToo: id => P.too.push(id),
    warWith: id => (id === 'nZ' ? P.zwar || { war: false } : war), sameAlliance: () => ally, conqCap: () => cap, wrAttackWhy: () => (pause ? 'The wars are paused.' : ''), wrSafeUntil: () => safe, casHere: () => true, cundHold: () => hold, ccfHold: () => truce, ccfWaitSay: () => 'A ceasefire holds.', cundAsk: id => { P.cund = id; }, cpwTitle: () => title, updateMapPanel: () => { P.drawn++; }, redrawMaps: () => {}, tunnels: () => new Set() });
  P.m = mods.casend; P.html = c => P.m.panel(P.T, c); P.txt = c => text(P.html(c));
  P.press = (csn, more = {}) => P.m.on({ dataset: { csn, k: 'x', ...more } });
  P.settle = async () => { for (let i = 0; i < 40; i++) await new Promise(r => setImmediate(r)); };
  P.see = async c => { P.html(c); await P.settle(); return P.txt(c); };
  return P;
}
const row1 = (h, id) => { const l = String(h).split('<li class="csn-div').slice(1).find(x => x.includes(`data-id="${id}"`)); return l ? text('<li' + l.split('</li>\n')[0]) : ''; };

test('who can attack: every division with a way there, the soonest first, by a route the server takes', async () => {
  const P = game(), Z = P.m.choices(P.T, FOE1, 'nB');
  assert.deepEqual(Z.rows.map(r => r.id).length, 2); assert.ok(Z.rows[0].w.ms <= Z.rows[1].w.ms);
  for (const r of Z.rows) {
    const h = [...r.w.h], e = Object.fromEntries(h.filter((_, i) => r.w.g[i] === 'e').map(c => [c, 'nB']));
    assert.deepEqual([h[0], h[h.length - 1], r.w.g], [BASE, FOE1, 'ooooe']);
    const v = K.marchRules({ h, g: r.w.g, e, uid: 'nA' }); assert.equal(v.k, 'at'); assert.equal(v.fo, 'nB');
    assert.equal(K.marchCheck({ h, g: r.w.g, from: BASE, cols: M.cols, rows: M.rows, land: M.land, shallow: M.shallow, made: new Set(), tunnels: new Set(), cfg: K.marchCfg(k => VALS[k]) }), '');
  }
  /* a hex with no land of yours beside it is out of reach: an attack starts from a hex you hold */
  assert.equal(P.m.choices(P.T, FOE2, 'nB').rows.length, 0); assert.match(P.txt(FOE2), /None of your divisions can attack this hex: an attack starts from a hex you hold beside it/); assert.equal(P.sent.length, 0, 'and nothing is asked');
  /* one that holds a hex in the field goes on from there; one on its way is counted */
  const held = { id: 'm1', reg: REG, div: 'D1', b: 'B1', h: [at(4), FOE1], g: 'oe', at: [T0, T0 + MIN], dep: T0, end: T0 + MIN, st: 'in', hd: true, k: 'at' }, go = { id: 'm2', reg: REG, div: 'D2', b: 'B1', h: [BASE, at(2)], g: 'oo', at: [T0, T0 + 99 * MIN], end: T0 + 99 * MIN, st: 'go', k: 'mv' };
  const d = DIVS(); d.D1.mr = 'm1'; d.D2.mr = 'm2';
  const F = game({ divs: d, marches: [held, go] }), on = F.m.choices(F.T, FOE2, 'nB');
  assert.deepEqual(J(on.rows.map(r => [r.id, r.w.h, r.w.g])), [['D1', [FOE1, FOE2], 'oe']]); assert.equal(on.away, 1); assert.match(await F.see(FOE2), /1 division is on the way somewhere/);
  assert.equal(F.m.kindOf(F.T, FOE1).k, 'held');
});

test('a row: the odds as a range, the Best choice, readiness, the way, and what counts on that hex', async () => {
  const P = game(); assert.match(P.txt(FOE1), /Attack with a division .*Working out…/);
  const t = await P.see(FOE1), h = P.html(FOE1), r = [...P.CSN.q.values()][0].r;
  assert.deepEqual(P.sent, [{ op: 'caOdds', c: FOE1, f: 'nB', d: J(P.m.choices(P.T, FOE1, 'nB').rows.map(x => [x.id, 0])) }]);
  for (const id of ['D1', 'D2']) assert.ok(row1(h, id).includes(P.m.oddsText(r.d[id].p)), row1(h, id));
  assert.equal(r.best, 'D1'); assert.match(row1(h, 'D1'), /Best choice/); assert.equal(h.match(/Best choice/g).length, 1);
  assert.match(row1(h, 'D1'), /Readiness 3 of 3, grade I · 4 hexes, there in \d+ min \(\d\d:\d\d\)/);
  assert.match(t, /Brask is a Standing Army\. Its Home Guard here is worth \d+; its divisions are not known to you, so the odds are a range/);
  assert.equal(P.m.oddsText([0.38, 0.71]), '38 to 71%'); assert.equal(P.m.oddsText([0.384, 0.712]), '38 to 72%'); assert.equal(P.m.oddsText([0.95, 0.95]), '95%');
  /* only what counts there: no other ground, no branch the Home Guard has not */
  const Z = P.m.choices(P.T, FOE1, 'nB').rows.find(x => x.id === 'D1'), tr = P.m.traits(Z, FOE1, r, r.d.D1), all = [...tr.plus, ...tr.less].join('; ');
  assert.doesNotMatch(all, /hills|mountains|forest|against (armour|artillery|aircraft)|hold ground/); assert.match(all, /Veteran troops/); assert.match(all, /strong against infantry \(its Home Guard\)/); assert.doesNotMatch(all, /may not be seen coming/, 'its border patrols see it');
  const Q = game({ vals: { ...VALS, 'warn.left': [0] } }); await Q.see(FOE1); const r2 = [...Q.CSN.q.values()][0].r; assert.match(Q.m.traits(Z, FOE1, r2, r2.d.D1).plus.join('; '), /may not be seen coming/);
  assert.match([...P.m.traits({ ...Z, sea: true, sup: { ok: false } }, FOE1, r, null).less].join('; '), /crosses the sea; out of supply there/);
});

test('one opened: four buckets, both sides; every number a button that opens its parts', async () => {
  const P = game(); await P.see(FOE1); P.press('div', { id: 'D1' });
  let h = P.html(FOE1); assert.equal((h.match(/data-csn="part"/g) || []).length, 10); assert.match(text(h), /Forces .* Situation .* Ground .* Support .* Strength in all/);
  assert.match(text(h), /You Brask/); assert.equal((h.match(/aria-expanded="true"/g) || []).length, 1);
  const open = p => { P.CSN.part = ''; P.press('part', { p }); const x = P.html(FOE1); return text(x.slice(x.indexOf('class="csn-part"'), x.indexOf('</div>', x.indexOf('class="csn-part"')))); };
  assert.match(open('af'), /Landship Mk 1: 60 units worth [\d.]+ each, × [\d.]+ for experience and morale.*: \d+/); assert.match(open('as'), /Nothing: border patrols see an attack coming, so it is no surprise/);
  { const N = game({ vals: { ...VALS, 'warn.left': [0] } }); await N.see(FOE1); N.press('div', { id: 'D1' }); N.press('part', { p: 'as' }); assert.match(N.txt(FOE1), /If nobody sees it coming: \+20%.*At worst it is seen/); }
  assert.match(open('df'), /At best its Home Guard alone: \d+ Bolt-action rifle and \d+ Landship, worth \d+ in all\. At worst one division with everything Brask may have, worth \d+ against this attack: it is a Standing Army, so all its forces together are under 250\. Which divisions it has, and where, nobody can tell you yet/);
  assert.match(open('dg'), /Lowland: no help to the defender\. At worst a division got there first and dug in: \+30%/); assert.match(open('ds'), /Nothing that you know of/); assert.match(open('du'), /At worst it has a Staff HQ at its best: \+5%\. Nobody can tell you whether it has/, 'it has a base (#808)'); assert.match(open('au'), /Nothing yet: a Staff HQ at a base adds to it\. Air wings and fleets come later/); assert.match(open('av'), /Forces, with the situation/);
  P.press('part', { p: 'av' }); assert.equal(P.CSN.part, '', 'pressed again, it closes');
  P.press('div', { id: 'D1' }); assert.doesNotMatch(P.html(FOE1), /csn-t/);
  /* a Hyperpower: no limit is known, and the table says so */
  const Q = game({ title: 'hyper' }); await Q.see(FOE1); Q.press('div', { id: 'D1' }); Q.press('part', { p: 'df' });
  assert.match(Q.txt(FOE1), /\d+ or more/); assert.match(Q.txt(FOE1), /it is a Hyperpower, so there is no limit to it that everyone knows/); assert.doesNotMatch(Q.html(FOE1), /NaN|undefined|null|Infinity/);
  /* a file its agents brought home (#853): what the worst end goes by, while it says more than the title */
  const known = { i: 'gx', t: T0 - 2 * MIN, dv: [1, 3], st: [30, 120], md: ['landship'] }, says = async o => { const X = game({ ...o, vals: { ...VALS, 'spy.fresh': 10 } }); await X.see(FOE1); X.press('div', { id: 'D1' }); X.press('part', { p: 'df' }); return X.txt(FOE1); };
  assert.match(await says({ spied: known }), /At worst one division with everything Brask may have, worth \d+ against this attack: by your agents’ file, brought home 7 min ago, its divisions together are worth 120 at most/);
  assert.match(await says({ spied: known, title: 'hyper' }), /worth 120 at most/); assert.match(await says({ spied: { ...known, st: [900, 2000] } }), /it is a Standing Army, so all its forces together are under 250/);
  /* a classified army, and land it took in war */
  const C = game({ foeRec: { vl: { c: ['mil'] } } }); await C.see(FOE1); C.press('div', { id: 'D1' }); C.press('part', { p: 'df' }); assert.match(C.txt(FOE1), /Its army is classified.*At best nobody that you know of: its army is classified/); assert.doesNotMatch(C.html(FOE1), /NaN|undefined|null/);
  const W = game({ foeRec: { conq: [{ c: FOE1, t: T0, d: 'nC' }] } }); await W.see(FOE1); W.press('div', { id: 'D1' }); W.press('part', { p: 'df' }); assert.match(W.txt(FOE1), /It took this hex in war.*At best nobody: Brask took this hex in war/);
});

test('a hex with a military base: winning besieges it, its own defence is in the odds and among the ground’s parts; a division with no base stays off the list (#832)', async () => {
  const vals = { ...VALS, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5] }, P = game({ base: 5, vals }), N0 = game({ vals });
  assert.match(await P.see(FOE1), /Its military base stands here: winning besieges it, and the land waits until the siege is over\./); assert.doesNotMatch(await N0.see(FOE1), /military base stands here/);
  const odds = X => [...X.CSN.q.values()][0].r.d.D2.p; assert.ok(odds(P)[1] < odds(N0)[1], JSON.stringify([odds(P), odds(N0)]));
  P.press('div', { id: 'D1' }); P.press('part', { p: 'dg' }); assert.match(P.txt(FOE1), /It has a military base on this hex: \+10% for whoever defends it\. At worst a division got there first and dug in: \+30%/); assert.match(P.txt(FOE1), /Ground none \+10% to \+40%/);
  assert.doesNotMatch(P.html(FOE1), /NaN|undefined|null/);
  const divs = DIVS(); divs.D1.b = ''; assert.deepEqual(J(game({ divs }).m.choices(P.T, FOE1, 'nB').rows.map(x => x.id)), ['D2']);
});

test('the order: the route and the enemy hexes are sent, the army record follows, and a refusal is said', async () => {
  const P = game(); await P.see(FOE1); P.press('div', { id: 'D1' }); assert.match(P.html(FOE1), /data-csn="send" data-k="send" data-id="D1">Send the 1st /);
  P.press('send', { id: 'D1' }); P.press('send', { id: 'D1' }); assert.match(P.html(FOE1), /Sending…/); await P.settle();
  assert.deepEqual(P.sent.filter(q => q.op === 'caMarch'), [{ op: 'caMarch', rv: 4, d: 'D1', h: [1, 2, 3, 4, 5].map(at), g: 'ooooe', e: { [FOE1]: 'nB' } }], 'once, however often it is pressed');
  assert.deepEqual([P.CDV.army.rv, P.CDV.army.div.D1.mr, P.CDV.army.div.D1.rd.p, P.due], [5, 'm9', 2, 1]); assert.match(P.toasts[0], /^The 1st .* is on its way to attack\. It is there at \d\d:\d\d\.$/);
  assert.match(P.txt(FOE1), /1 division is on the way somewhere/); assert.equal(row1(P.html(FOE1), 'D1'), '', 'it is off the list');
  const F = game(); await F.see(FOE1); F.press('div', { id: 'D2' }); F.fail = 'That nation is too small to attack.'; F.press('send', { id: 'D2' }); await F.settle();
  assert.match(F.txt(FOE1), /That nation is too small to attack\./); assert.equal(F.CDV.army.rv, 4); assert.equal(F.CSN.busy, '');
});

test('when it may not attack: the odds are shown, the order waits, and why', async () => {
  const see = async (o, re, more) => { const P = game(o); await P.see(FOE1); P.press('div', { id: 'D1' }); const h = P.html(FOE1); assert.match(text(h), re); assert.match(h, /data-csn="send"[^>]* disabled>/); assert.match(row1(h, 'D1'), /%/, 'with its odds'); if (more) more(P, h); };
  await see({ war: { war: false } }, /You are not at war with Brask: a division cannot set out before that\. Attack without a casus belli…/, P => { P.press('war', { id: 'nB' }); assert.equal(P.cund, 'nB'); });
  await see({ war: { war: false, truceUntil: T0 + 9e6 } }, /You have a truce with Brask until/); await see({ war: { war: true, direct: false } }, /only beside an ally/); await see({ war: { war: true, direct: true, iOffered: true } }, /You have offered Brask peace/);
  await see({ safe: T0 + 9e6 }, /cannot be attacked until .* days of grace/); await see({ cap: 'Your army must hold its gains.' }, /Your army must hold its gains\./);
  const tired = DIVS(); tired.D1.rd = { gr: 1, p: 0, t: T0 }; await see({ divs: tired }, /It has no readiness point to spend: the next one comes in \d+ min/, (P, h) => { assert.match(row1(h, 'D2'), /Best choice/); });
  const rf = DIVS(); rf.D1.s[0].rf = { id: 'cfA1b2C3d4E5_0', to: 2, u: { 1: 60 }, n: 0, s: T0, ms: 9e6, p: {}, at: T0, cv: 1, due: 'x' }; await see({ divs: rf }, /A battalion of it is in refit/);
});

test('asked once for the same question, again after a minute; an error can be tried again', async () => {
  const P = game(); for (let i = 0; i < 4; i++) P.html(FOE1); await P.see(FOE1); assert.equal(P.sent.length, 1);
  P.now += 50000; await P.see(FOE1); assert.equal(P.sent.length, 1); P.now += 20000; P.html(FOE1); assert.match(P.txt(FOE1), /\d+ to \d+%/, 'the last answer stands meanwhile'); await P.settle(); assert.equal(P.sent.length, 2);
  P.CDV.army = { ...P.CDV.army, rv: 5 }; await P.see(FOE1); assert.equal(P.sent.length, 3, 'the army changed');
  const F = game({ fail: 'Too many requests.' }); assert.match(await F.see(FOE1), /Too many requests\. Try again .*No odds/); F.now += 5 * MIN; await F.see(FOE1); assert.equal(F.sent.length, 1, 'never again by itself');
  F.fail = null; F.press('again'); assert.match(await F.see(FOE1), /\d+ to \d+%/); assert.equal(F.sent.length, 2);
});

test('a move: onto own land or a held hex, once opened, with its time and no odds', async () => {
  const P = game(), c = at(4); assert.match(P.txt(c), /Send a division here…/); assert.doesNotMatch(P.txt(c), /1st/);
  P.press('mv'); const t = P.txt(c); assert.match(t, /Move a division .* 1st .* Send 3 hexes, there in \d+ min .* in supply here/); assert.match(t, /A move costs no readiness/); await P.settle(); assert.equal(P.sent.length, 0, 'nothing asked');
  P.press('send', { id: 'D1' }); await P.settle(); assert.deepEqual(P.sent, [{ op: 'caMarch', rv: 4, d: 'D1', h: [1, 2, 3, 4].map(at), g: 'oooo', e: {} }]); assert.match(P.toasts[0], /is on its way\. It is there/);
  const B = game(); B.html(BASE); B.press('mv'); assert.match(B.txt(BASE), /No other division of yours can come here now/, 'the hex they stand on');
  P.html(at(3)); assert.equal(P.CSN.mv, false, 'another hex: closed again');
});

test('in a pause of the region’s wars (#846) no division is sent anywhere, and the panel says why', async () => {
  const M1 = game({ pause: true }); assert.match(text(M1.html(at(3))), /Move a division The wars are paused\./); assert.doesNotMatch(M1.html(at(3)), /data-csn="(?:mv|send)"/);
  const A = game({ pause: true }); A.html(FOE1); assert.match(text(A.html(FOE1)), /The wars are paused\./); A.press('div', { id: 'D1' }); assert.match(A.html(FOE1), /data-csn="send"[^>]* disabled/);
});
test('in a ceasefire (#845) no other division comes to a hex held on the other side’s land, and no way leads through that land', async () => {
  const d = DIVS(); d.D1.mr = 'm1'; const held = { id: 'm1', reg: REG, div: 'D1', b: 'B1', h: [at(4), FOE1], g: 'oe', at: [T0, T0 + MIN], dep: T0, end: T0 + MIN, st: 'in', hd: true, k: 'at' };
  const see = truce => { const P = game({ divs: d, marches: [held], truce }); P.html(FOE1); P.press('mv'); return P.html(FOE1); };
  const on = see(T0 + 9e6); assert.match(text(on), /Move a division A ceasefire holds\. No other division can come here until then\./); assert.doesNotMatch(on, /data-csn="send"/);
  assert.doesNotMatch(text(see(0)), /ceasefire/, 'none: the form as ever');
  /* land of its own behind theirs: in the war the way there leads through it */
  const behind = truce => { const P = game({ own: [0, 1, 2, 3, 4, 6], theirs: [5, 7], truce }); P.html(at(6)); P.press('mv'); return P.html(at(6)); };
  assert.match(behind(0), /data-csn="send"/); assert.doesNotMatch(behind(T0 + 9e6), /data-csn="send"/);
});

/* ── friendly land, and going around the rest (#925) ── */
/* its own land is the base's hex and the far end of the row, Zatra's what lies between them */
const Z3 = [2, 3].map(at), ring = (c, n) => { let s = new Set([c]); for (let i = 0; i < n; i++) for (const x of [...s]) for (const y of K.marchNbrs(x, M.cols, M.rows)) s.add(y); return s; };

test('through friendly land: the way there, who the friend is, and its hexes named in the order', async () => {
  const P = game({ zatra: Z3, friend: true }), r = P.m.choices(P.T, FOE1, 'nB').rows[0]; assert.equal(r.w.g, 'offoe'); assert.deepEqual(J(r.via), ['nZ']);
  const t = await P.see(FOE1); assert.match(t, /It passes through the land of Zatra, as a friend\./); assert.doesNotMatch(t, /Go to war with/);
  P.press('div', { id: 'D1' }); P.press('send', { id: 'D1' }); await P.settle(); const q = P.sent.find(x => x.op === 'caMarch'); assert.deepEqual([q.g, q.f, q.e], ['offoe', Object.fromEntries(Z3.map(c => [c, 'nZ'])), { [FOE1]: 'nB' }]);
  const v = K.marchRules({ h: q.h, g: q.g, e: q.e, f: q.f, uid: 'nA' }); assert.deepEqual([v.k, v.hosts], ['at', ['nZ']]); assert.equal(K.marchCheck({ h: q.h, g: q.g, from: BASE, cols: M.cols, rows: M.rows, land: M.land, shallow: M.shallow, made: new Set(), tunnels: new Set(), cfg: K.marchCfg(k => VALS[k]) }), '');
  /* a friend at war with it is none; its land is no way, and no place to end */
  const W = game({ zatra: Z3, friend: true }); W.zwar = { war: true, direct: false }; assert.equal(W.m.choices(W.T, FOE1, 'nB').rows.length, 0);
  assert.equal(game({ zatra: Z3, friend: true, hid: true }).m.choices(P.T, FOE1, 'nB').rows.length > 0, true); const Hd = game({ zatra: Z3, friend: true, hid: true }); assert.equal(Hd.m.choices(Hd.T, FOE1, 'nB').rows.length, 0, 'nor one the moderators hid');
});

test('closed land with no way round: whose it is, and the question whether to go to war with it too', async () => {
  const P = game({ zatra: Z3 }), Z = P.m.choices(P.T, FOE1, 'nB'); assert.equal(Z.rows.length, 0); assert.deepEqual(J(Z.asks.map(a => [a.over, a.more])), [[['nZ'], null]]);
  const h = P.html(FOE1); assert.match(text(h), /only over your own land, friendly land, land of a nation you are at war with, and a little shallow sea/); assert.match(text(h), /The way there crosses Zatra, and there is no way round\. Its land is closed to your army: you share no alliance, and you are not at war\. Go to war with Zatra too\?/);
  assert.match(h, /<button type="button" class="btn ghost small" data-csn="too" data-k="too-nZ" data-id="nZ">Go to war with Zatra too\?<\/button>/); P.press('too', { id: 'nZ' }); assert.deepEqual(P.too, ['nZ']); assert.equal(P.sent.length, 0, 'and nothing else is done');
  /* asked only where a war can be declared, and never of a nation that is hidden */
  for (const o of [{ can: false }, { hid: true }]) { const Q = game({ zatra: Z3, ...o }); assert.equal(Q.m.choices(Q.T, FOE1, 'nB').asks.length, 0); assert.doesNotMatch(Q.txt(FOE1), /Zatra/, JSON.stringify(o)); }
  for (const w of [{ war: false, truceUntil: T0 + 9e9 }, { war: true, direct: false }]) { const Q = game({ zatra: Z3 }); Q.zwar = w; assert.doesNotMatch(Q.txt(FOE1), /Go to war with Zatra/, JSON.stringify(w)); }
  /* the war box is read only of a nation in the way, and only once; while it is being fetched nothing is asked, or kept */
  assert.ok(P.boxes.every(id => id === 'nZ')); const S0 = game({ zatra: [at(3) - M.cols * 3] }); S0.m.choices(S0.T, FOE1, 'nB'); assert.deepEqual(S0.boxes, []);
  const L = game({ zatra: Z3, can: null }), plan = () => L.m.choices(L.T, FOE1, 'nB'); assert.equal(plan().asks.length, 0);
  L.can = true; const first = plan(); assert.equal(first.asks.length, 1); assert.equal(plan(), first, 'kept while the box says the same');
  /* the server's word that it is too small to attack comes a moment later: the question goes */
  L.can = false; assert.equal(plan().asks.length, 0);
  /* a move: the same question */
  const V = game({ zatra: Z3 }); V.html(at(4)); V.press('mv'); assert.match(V.txt(at(4)), /No other division of yours can come here now\. The way there crosses Zatra, and there is no way round/);
});

test('closed land gone around: the shortest way that is open, how much longer it takes, and nothing said when that is little', async () => {
  /* its own land all round the wall, two hexes high: Zatra's wall stands across the row */
  const near = [...ring(at(3), 4)].filter(c => T[c] > 1), col = at(3) % M.cols, r0 = Math.floor(at(3) / M.cols), high = n => near.filter(c => c % M.cols === col && Math.abs(Math.floor(c / M.cols) - r0) <= n);
  const theirs = [5, 6, 7], mine = z => near.filter(c => !z.includes(c) && !theirs.map(at).includes(c)), P = game({ zatra: high(2), put: mine(high(2)), theirs }), r = P.m.choices(P.T, FOE1, 'nB').rows[0];
  assert.ok(r && !r.w.g.includes('f') && r.w.h.every(c => P.T.owner[c] !== 2), 'never over Zatra’s land'); assert.ok(r.w.h.length > 5); assert.deepEqual(J(r.ask.over), ['nZ']); assert.ok(r.ask.more > 0);
  const t = await P.see(FOE1); assert.match(t, /It goes round the land of Zatra, which takes \d+ min longer\./); assert.match(t, /The straight way there crosses Zatra\. Going round takes \d+ min longer\. Its land is closed to your army: .* Go to war with Zatra too\?/); assert.equal((t.match(/Go to war with/g) || []).length, 1, 'asked once, however many divisions go round');
  P.press('div', { id: 'D1' }); P.press('send', { id: 'D1' }); await P.settle(); assert.ok(!('f' in P.sent.find(x => x.op === 'caMarch')), 'no friendly land, none named');
  /* beside the way, it is not spoken of */
  const Q = game({ zatra: [at(3) - M.cols * 2], put: mine([at(3) - M.cols * 2]), theirs }); assert.equal(Q.m.choices(Q.T, FOE1, 'nB').asks.length, 0); assert.doesNotMatch(await Q.see(FOE1), /Zatra/);
});

test('closed land can be asked for passage too (#927): the closed hexes of the straight way, the nation marched against, or what stands between the two', async () => {
  const P = game({ zatra: Z3 }); P.may = { nZ: { k: 'ask' } }; const h = P.html(FOE1), btn = k => new RegExp(`data-csn="${k}" data-k="${k}-nZ" data-id="nZ">`);
  assert.match(text(h), /you are not at war\. Ask Zatra for passage… Go to war with Zatra too\?/); assert.match(h, btn('pass')); P.press('pass', { id: 'nZ' });
  assert.equal(P.room[0][0], 'nZ'); assert.deepEqual(J(P.room[0][1].hx), Z3); assert.equal(P.room[0][1].tg, 'nB'); assert.ok(P.room[0][1].ms > 0); assert.equal(P.sent.length, 0, 'nothing is sent from here');
  /* where no war can be declared on it, asking is the one way */
  const N0 = game({ zatra: Z3, can: false }); N0.may = { nZ: { k: 'ask' } }; assert.match(N0.txt(FOE1), /Ask Zatra for passage…$/); assert.doesNotMatch(N0.txt(FOE1), /Go to war with Zatra/);
  const tr = game({ zatra: Z3, can: false }); tr.zwar = { war: false, truceUntil: T0 + 9e9 }; tr.may = { nZ: { k: 'ask' } }; assert.match(tr.txt(FOE1), /Ask Zatra for passage…/);
  /* what stands between the two */
  for (const [m, re, b] of [[{ k: 'wait', t: T0 + 90 * MIN }, /You asked Zatra for passage\. It can answer until 23:43\. Your request/, true], [{ k: 'mine', t: T0 }, /Zatra asks you for passage\. Answer that first\. Answer it/, true], [{ k: 'on', t: T0 + 90 * MIN, s: 'u' }, /Zatra lets you over other hexes of its land until 23:43\./, true], [{ k: 'no', t: T0 + 90 * MIN }, /Zatra refused you passage\. You can ask it again at 23:43\./, false], [{ k: 'day', t: T0 + 90 * MIN }, /You can ask for passage again at 23:43\./, false]]) {
    const Q = game({ zatra: Z3 }); Q.may = { nZ: m }; const q = Q.html(FOE1); assert.match(text(q), re); assert.doesNotMatch(q, btn('pass')); assert.equal(btn('room').test(q), b, m.k);
  }
  P.press('room', { id: 'nZ' }); assert.equal(P.room[1][0], 'nZ');
  /* a move is against nobody */
  const V = game({ zatra: Z3 }); V.may = { nZ: { k: 'ask' } }; V.html(at(4)); V.press('mv'); V.html(at(4)); V.press('pass', { id: 'nZ' }); assert.equal(V.room[0][1].tg, '');
});

test('land it was let over: those hexes alone, named as friendly ones, and only for a division that is off them in time (#927)', async () => {
  const P = game({ zatra: Z3 }); P.lets.set('nZ', { hx: new Set(Z3), x: P.now + 9e7 }); const r = P.m.choices(P.T, FOE1, 'nB').rows[0]; assert.equal(r.w.g, 'offoe'); assert.deepEqual(J([r.via, r.let, r.late]), [[], ['nZ'], []]);
  const t = await P.see(FOE1); assert.match(t, /It passes through land open to you: Zatra until \d\d:\d\d\./); assert.doesNotMatch(t, /as a friend|Go to war with Zatra|for passage/);
  P.press('div', { id: 'D1' }); P.press('send', { id: 'D1' }); await P.settle(); const q = P.sent.find(x => x.op === 'caMarch'); assert.deepEqual([q.g, q.f], ['offoe', Object.fromEntries(Z3.map(c => [c, 'nZ']))]);
  /* one hex short, it is a wall again; so it is once the two are at war, or the time is up */
  const S1 = game({ zatra: Z3 }); S1.lets.set('nZ', { hx: new Set(Z3.slice(0, 1)), x: S1.now + 9e7 }); S1.may = { nZ: { k: 'on', t: T0, s: 'u' } }; assert.equal(S1.m.choices(S1.T, FOE1, 'nB').rows.length, 0); assert.match(S1.txt(FOE1), /Zatra lets you over other hexes/);
  const W = game({ zatra: Z3 }); W.lets.set('nZ', { hx: new Set(Z3), x: W.now + 9e7 }); W.zwar = { war: true, direct: false }; assert.equal(W.m.choices(W.T, FOE1, 'nB').rows.length, 0);
  const late = game({ zatra: Z3 }); late.lets.set('nZ', { hx: new Set(Z3), x: late.now + 5 * MIN }); const Z = late.m.choices(late.T, FOE1, 'nB'); assert.deepEqual(J([Z.rows.length, Z.late]), [0, ['nZ']]); assert.match(late.txt(FOE1), /None of your divisions can be off the land of Zatra before your passage there is over, so that way is closed to them\./);
  /* too late for that land, it goes round where it can, and the row says why */
  const near = [...ring(at(3), 4)].filter(c => T[c] > 1), wall = near.filter(c => c % M.cols === at(3) % M.cols && Math.abs(Math.floor(c / M.cols) - Math.floor(at(3) / M.cols)) <= 2), mine = near.filter(c => !wall.includes(c) && ![5, 6, 7].map(at).includes(c));
  const R = game({ zatra: wall, put: mine }); R.lets.set('nZ', { hx: new Set(wall), x: R.now + 5 * MIN }); const g = R.m.choices(R.T, FOE1, 'nB').rows[0]; assert.ok(!g.w.g.includes('f')); assert.deepEqual(J([g.let, g.late]), [[], ['nZ']]); assert.match(await R.see(FOE1), /It would not be off the land of Zatra before your passage there is over, so it takes another way\./);
  const I = game({ zatra: wall, put: mine }); I.lets.set('nZ', { hx: new Set(wall), x: I.now + 9e7 }); assert.ok(I.m.choices(I.T, FOE1, 'nB').rows[0].w.g.includes('f'), 'with time enough it goes straight on');
});

test('a computer nation’s land as any nation’s once its army is there (#810)', async () => {
  const P = game({ npc: true }), h = P.html(FOE1); assert.match(text(h), /Attack with a division/); assert.match(h, /data-csn="open"|data-csn="send"|class="csn-list"/);
  const no = game({ npc: true, war: { war: false } }).html(FOE1); assert.match(text(no), /You are not at war with Brask/); assert.doesNotMatch(no, /Attack without a casus belli/, 'one is declared on as today, in the box below');
  assert.match(game({ war: { war: false } }).html(FOE1), /Attack without a casus belli/);
  const bare = game({ npc: true }); bare.CAB.sum.clear(); assert.equal(bare.html(FOE1), '', 'none before'); assert.match(await game({ npc: true, base: 5 }).see(FOE1), /Its military base stands here: winning besieges it/);
  assert.match(read('game/parts/js/2026-12-18-ca-bases.js'), /CAB\.sum=new Map\([^\n]*bases:Array\.isArray\(x\.bases\)\?x\.bases:\[\]/, 'the region’s summaries keep the bases the panel names');
});

test('nothing for a computer nation with no army, an ally, free land, or where Citadel Ares 1 is off; and the part keeps to its hooks', () => {
  assert.equal(game({ ally: true }).html(FOE1), ''); assert.equal(game({ theirs: [6] }).html(FOE1), '');
  const src = read('game/parts/js/2026-12-26-ca-send.js'), code = src.replace(/\/\*[\s\S]*?\*\//g, '');
  const P = { panel: [], on: null, ca1: true, acts: true, asked: [] }, box = { LZ_API: {}, MAP_PANEL: { unshift: f => P.panel.push(f) }, document: { addEventListener: (_, f) => { P.on = f; } }, window: {}, Map, Set, Object, Number, Array, S: { nation: { loc: 1 }, uid: 'nA', mode: 'world', mapInspect: FOE1 }, CDV: { army: { div: { D1: {} } } }, MAP: { N, T }, caHere: () => P.ca1, cabActs: () => P.acts, cellOf: x => x, territory: () => game().T, lzMod: k => { P.asked.push(k); return k === 'casend' ? { panel: (_, c) => 'P' + c, on: () => { P.did = true; } } : {}; } };
  vm.runInNewContext(src, box); const draw = () => P.panel[0]({});
  assert.equal(draw(), 'P' + FOE1); assert.deepEqual([...new Set(P.asked)].sort(), ['cadivcore', 'cadivs', 'camarchcore', 'careadycore', 'casend']);
  for (const [k, v] of [['ca1', false], ['acts', false]]) { const was = P[k]; P[k] = v; P.asked = []; assert.equal(draw(), ''); assert.deepEqual(P.asked, [], 'nothing is even fetched: ' + k); P.on({ target: { closest: () => ({ dataset: { csn: 'send' } }) }, preventDefault() {} }); assert.equal(P.did, undefined); P[k] = was; }
  box.S.mapInspect = null; box.S.mapClaim = { c: FOE1 }; assert.equal(draw(), '', 'a claim the page proposes is no hex the player chose'); box.S.mapInspect = FOE1; box.S.mpMode = 'plan'; assert.equal(draw(), ''); box.S.mpMode = ''; box.CDV.army = { div: {} }; assert.equal(draw(), '', 'no division yet');
  assert.doesNotMatch(code, /setInterval|onSnapshot|commit\(/); assert.doesNotMatch(read('game/lazy/casend.js').replace(/\/\*[\s\S]*?\*\//g, ''), /onSnapshot|S\.db|commit\(|battle\.spread/);
});
