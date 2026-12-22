// A settled colony stays (VIT-LPG31, 22 December 2026: "My Lunar Colony disappeared"). Two ways it could go:
// a tab on an older build dropped a colony with a building it did not know and saved the nation without it (now an
// unknown building or field is kept as it is, and the server puts back a settled colony a save leaves out,
// functions/space-keep.js); and the save hook took a grown colony for a lander that had lost a race when an older
// colony's record came back beside it (now only a fresh lander can lose its site). These run the real code against small
// stand-ins; the server's save itself is in test/server-save.test.mjs. Run with: node --test test/colony-kept.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';
import { spaceKeep, settledColony, spaceText } from '../functions/space-keep.js';

const html = gameSource(), shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const DAY = 864e5, MIN = 60000, J = v => JSON.parse(JSON.stringify(v));
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'section ' + a); return html.slice(i, j); };
const line = start => { const l = html.split('\n').find(x => x.startsWith(start)); assert.ok(l, start); return l; };
function fnOf(s, name) {
  const at = s.indexOf('function ' + name + '('); assert.ok(at >= 0, name);
  let i = s.indexOf('{', at), d = 0; for (; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}' && --d === 0) break; }
  return s.slice(at, i + 1);
}

/* the space engine, the save hook and the taking up again, as the game has them */
function engine() {
  const calls = { version: 0, local: 0, toast: [] };
  const ctx = vm.createContext({ Math, Object, Date, Map, Set, Int32Array, Float64Array, Array, JSON, String, Number, parseInt, isFinite, performance, Infinity,
    NORM_HOOKS: [], COMMIT_HOOKS: [], HEX_W: 10, HEX_R: 6, DAY, REG: { id: 'r1' }, myId: () => 'me', regMs: ms => ms, regNow: (t = Date.now()) => t,
    nationColor: () => '#123456', safeColor: (c, d) => c || d, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), bMaterialCost: o => o, list: a => a.join(', '),
    fmt1: String, resName: r => r, RES: ['iron', 'oil', 'goods'], stockLimit: (n, r, v) => v, applyEffects() {}, COL_STAT_NM: {}, clone: J, spWhere: () => 'in Mare Test',
    window: { __edictum: { checkVersion() { calls.version++; } } }, saveLocal() { calls.local++; }, render() {}, toast(x) { calls.toast.push(x); },
    S: { mode: 'local', worldAll: {}, nation: null } });
  vm.runInContext([cut('const SP_CH=32', '/* ── terraforming'), line('function logistic('), line('const SP_E0='),
    cut('/* ───────── every save: lost races', '/* ───────── what the colonies send home'),
    'this.X={SPB,SP,SP_BLDS,SP_CODES,SP_GAP,spWorld,spReplay,spRecs,spEncK,spDecK,spEncB,spDecB,spDecCr,spT,spNoLand,spDist,spNorm,spColony,spState,spSettled,spTakeBack,hook:COMMIT_HOOKS[0]};'].join('\n'), ctx);
  return { ctx, calls, ...ctx.X };
}
const E = engine(), B = E.SPB.moon;
let Z = -1;
for (let q = 100; q < 500 && Z < 0; q++) { const c = 200 * B.COLS + q; if ([...Array(61).keys()].every(d => !E.spNoLand(B, E.spT(B, c + d)))) Z = c; }
const now = Date.now(), T = now - 6 * DAY;
/* New Eden: landed six days ago, fifteen tiles to the east of its landing, buildings on some of them */
const eden = (more = {}) => ({ t: T, c: Z, k: E.spEncK(B, Z, [{ m: 60, cells: Array.from({ length: 15 }, (_, i) => Z + 1 + i) }]), b: E.spEncB([{ k: 'hd', c: Z + 1, sm: 100, dm: 900 }, { k: 'sa', c: Z + 2, sm: 200, dm: 900 }]),
  p: 0.4, pa: now - 3600e3, e: 16, ml: [0, 0, 0], nm: 'New Eden', ...more });
const lander = (t, c, more = {}) => ({ t, c, k: '', b: '', p: 1, pa: t, e: 3, ...more });
const other = (id, moon) => ({ id, name: id, reg: 'r2', col: '#aa0000', fl: [], pt: '', sp: { moon } });
/* the nation loaded with this space field, the others' records beside it, then saved: [the nation as saved, the notes] */
function save(sp, others = [], X = E) {
  const n = { name: 'Edenia', reg: 'r1', stock: { iron: 0, oil: 0, goods: 0 }, sp: X.spNorm(sp) };
  X.SP.extra = others;X.ctx.S.nation = n;
  const m = J(n), notes = Array.from(X.hook(m, n, now));
  return [m, notes];
}

test('a building this page does not know leaves the colony whole: its code, tile and times are kept, and it does nothing here', () => {
  const X = engine(), b = eden().b + ',zz' + (Z + 3).toString(36) + '.50.go', v = X.spNorm({ moon: eden({ b, cr: 'hd2,zy1' }) });
  assert.ok(v && v.moon, 'the colony is there');assert.equal(v.moon.b, b);assert.equal(v.moon.cr, 'hd2,zy1');assert.equal(v.moon.nm, 'New Eden');
  assert.equal(X.calls.version, 2, 'and the page asks whether a newer build is out, once for each kind');
  const col = X.spColony(B, v.moon, 0), zz = col.blds.find(x => x.k === 'zz');
  assert.equal(col.blds.length, 3);assert.equal(zz.c, Z + 3);assert.ok(X.SP_BLDS.moon.zz.n && X.SP_BLDS.moon.zz.nw);
  assert.equal(X.spEncB(col.blds), b, 'written back as it was');
  assert.deepEqual({ ...X.spState(col, now) }, { ...X.spState(X.spColony(B, eden(), 0), now) }, 'no room, growth or points from it');
  assert.ok(!X.SP_CODES.moon.includes('zz') && !Object.keys(X.SP_BLDS.moon).includes('zz'), 'no list of kinds counts it');
  /* what is no building at all still makes the field unreadable */
  assert.equal(X.spDecB(B, T, 'hd1.2'), null);assert.equal(X.spDecB(B, T, 'HD1.2.3'), null);assert.equal(X.spDecCr(B, 'zz4'), null);
  /* and a save keeps all of it */
  const [m] = save({ moon: eden({ b, cr: 'hd2,zy1' }) }, [], X);
  assert.equal(m.sp.moon.b, b);assert.equal(m.sp.moon.cr, 'hd2,zy1');assert.equal(m.sp.moon.k, eden().k);
});

test('nobody builds, unpacks or calls off a kind this page does not know', () => {
  assert.match(fnOf(html, 'spBuildProblem'), /if\(!D\|\|D\.nw\)return 'Unknown building\.'/);
  assert.match(fnOf(html, 'spFitProblem'), /if\(D\.nw\)return /);
  assert.match(fnOf(html, 'spCancelJob'), /if\(SP_BLDS\[B\.id\]\[j\.k\]\.nw\)\{/);
});

test('a field of a newer build stays on the colony; an outpost\'s mark, odd names and too much text do not', () => {
  const v = E.spNorm({ moon: eden({ zq: { a: [1, 2] }, op: 1, __x: 1, waytoolongname: 1, big: 'x'.repeat(5000) }) }).moon;
  assert.deepEqual(J(v.zq), { a: [1, 2] });
  for (const k of ['op', '__x', 'waytoolongname', 'big']) assert.equal(k in v, false, k);
  assert.equal(E.spNorm({ moon: eden({ mv: { t: 1 }, u: 'zz' }) }).moon.mv, undefined, 'a field this build knows is still checked');
});

test('an older colony that comes back beside a settled one takes nothing from it', () => {
  const [m, notes] = save({ moon: eden() }, [other('sleeper', lander(T - 20 * DAY, Z - 3))]);
  assert.ok(m.sp && m.sp.moon, 'New Eden is there');assert.equal(m.sp.moon.c, Z);assert.equal(m.sp.moon.k, eden().k);assert.deepEqual(notes, []);
  assert.equal(m.stock.iron, 0, 'no lander\'s cargo came back');
  const W = E.spWorld(B);assert.equal(W.byId.me.ok, true);assert.equal(W.byId.me.dv, undefined);assert.equal(W.byId.me.held.length, 16);assert.equal(W.byId.sleeper.ok, true);
});

test('where the landing tile itself is another\'s, the colony goes on from the first tile it claimed that is free', () => {
  const old = lander(T - 20 * DAY, Z - 1, { k: E.spEncK(B, Z - 1, [{ m: 10, cells: [Z, Z + 1] }]) });
  const [m, notes] = save({ moon: eden() }, [other('sleeper', old)]);
  assert.equal(m.sp.moon.c, Z + 2);assert.equal(notes.length, 1);assert.match(notes[0], /goes on from its land in Mare Test/);
  const K = E.spDecK(B, m.sp.moon.c, m.sp.moon.k);assert.ok(!K.cells.includes(Z + 2), 'its new middle is no claim of its own');
  assert.equal(m.sp.moon.b, eden().b, 'the buildings stay');
  /* the save after: the tiles the sleeper holds go, their points come back, and nothing moves again */
  const [m2] = save(m.sp, [other('sleeper', old)]);
  assert.equal(m2.sp.moon.c, Z + 2);assert.deepEqual(Array.from(E.spDecK(B, m2.sp.moon.c, m2.sp.moon.k).cells), Array.from({ length: 13 }, (_, i) => Z + 3 + i));
  const [m3, notes3] = save(m2.sp, [other('sleeper', old)]);
  assert.equal(m3.sp.moon.k, m2.sp.moon.k);assert.deepEqual(notes3, []);
});

test('the save that sends a colony off keeps the site it was sent to, whatever became of its old tile', () => {
  const X = engine(), old = lander(T - 20 * DAY, Z - 1, { k: X.spEncK(B, Z - 1, [{ m: 10, cells: [Z, Z + 1] }]) }), n = { name: 'Edenia', reg: 'r1', stock: {}, sp: X.spNorm({ moon: eden() }) };
  X.SP.extra = [other('sleeper', old)];X.ctx.S.nation = n;assert.equal(X.spWorld(B).byId.me.dv, Z + 2);
  const m = J(n);Object.assign(m.sp.moon, { c: Z + 50, k: '', b: '', cr: 'hd1,sa1', mv: { t: now, a: now + 9e6, f: Z, s: now, n: 1, x: 50 } });
  assert.deepEqual(Array.from(X.hook(m, n, now)), []);assert.equal(m.sp.moon.c, Z + 50);
});

test('a fresh lander still loses a race for its site, and gets its cargo back', () => {
  const [m, notes] = save({ moon: lander(now - 60e3, Z) }, [other('first', lander(now - 120e3, Z + 3))]);
  assert.equal(m.sp, undefined);assert.equal(notes.length, 1);assert.match(notes[0], /Your lander has been recovered/);assert.ok(m.stock.iron > 0);
  assert.equal(E.spSettled(lander(now, Z)), false);assert.equal(E.spSettled({ ...eden(), k: '' }), true);assert.equal(E.spSettled({ ...eden(), op: 1 }), false);
});

test('a rival\'s claims that arrive later give the same map as reading every record anew', () => {
  const X = engine(), a = lander(T, Z), late = lander(T + DAY, Z + 3), k = X.spEncK(B, Z + 3, [{ m: 5, cells: [Z + 4, Z + 5] }]);
  X.SP.extra = [other('a', a), other('b', late)];assert.equal(X.spWorld(B).byId.b.ok, false, 'a fresh lander too near');
  X.SP.extra = [other('a', a), other('b', { ...late, k })];const W = X.spWorld(B);
  assert.equal(W.byId.b.ok, true, 'settled: it stays');assert.deepEqual(Array.from(W.own), Array.from(X.spReplay(B, X.spRecs()).own));
});

test('the server puts back a settled colony that a save leaves out, and only that', () => {
  const was = { founded: 5, sp: { moon: eden() } }, keep = (n, b = was) => [spaceKeep(n, b, now), n];
  let [k, n] = keep({ founded: 5 });assert.deepEqual(k, ['moon']);assert.deepEqual(n.sp.moon, was.sp.moon);
  /* the old page let its player land again: the colony that was there stays, the second landing does not */
  [k, n] = keep({ founded: 5, sp: { moon: lander(now, Z + 40), mars: lander(now, 7) } });assert.deepEqual(k, ['moon']);assert.equal(n.sp.moon.t, T);assert.equal(n.sp.mars.c, 7);
  [k, n] = keep({ founded: 5, sp: { op: { t: now, c: 4, b: '' } } });assert.deepEqual(k, ['moon']);assert.equal(n.sp.op, undefined, 'never an outpost beside a colony');
  /* what a page may do: play on, lose a fresh lander, be another nation */
  assert.deepEqual(keep({ founded: 5, sp: { moon: eden({ k: '', b: '', cr: 'hd1', c: Z + 50, mv: { t: now, a: now + 9e5, f: Z } }) } })[0], [], 'a move');
  assert.deepEqual(keep({ founded: 5 }, { founded: 5, sp: { moon: lander(now, Z) } })[0], []);
  assert.deepEqual(keep({ founded: 6 })[0], []);assert.deepEqual(keep({ founded: 5 }, {})[0], []);
  /* a colony no page could read is not held: its player could never land again */
  for (const bad of [{ b: 'hd1' }, { k: '<' }, { c: -1 }, { t: 5 }, { k: 7 }]) assert.equal(settledColony(eden(bad)), false, JSON.stringify(bad));
  assert.ok(settledColony(eden({ b: 'zz1.2.3' })), 'a kind of building only a newer page knows');
});

test('a page that knows no moves or levels keeps them; calling off an upgrade that has not begun, and moving, still work', () => {
  const mv = { t: now - DAY, a: now - DAY + 9e5, f: Z + 9, s: now - DAY, n: 1, x: 9 }, u = m => (Z + 1).toString(36) + '.' + m.toString(36) + '.go';
  const was = { founded: 5, sp: { moon: eden({ mv, cr: 'hd2', u: u(2000) }) } }, n = { founded: 5, sp: { moon: eden() } };
  assert.deepEqual(spaceKeep(n, was, now), ['moon.mv', 'moon.cr', 'moon.u']);assert.deepEqual(n.sp.moon.mv, mv);assert.equal(n.sp.moon.cr, 'hd2');assert.equal(n.sp.moon.u, u(2000));
  const later = Math.ceil((now - T) / MIN) + 60;
  assert.deepEqual(spaceKeep({ founded: 5, sp: { moon: eden() } }, { founded: 5, sp: { moon: eden({ u: u(later) }) } }, now), [], 'called off');
  assert.deepEqual(spaceKeep({ founded: 5, sp: { moon: eden({ mv: { ...mv, t: now }, k: '', b: '', cr: 'hd2' }) } }, was, now), [], 'moved again: the levels are in the crates');
  assert.deepEqual(spaceKeep({ founded: 5, sp: { moon: eden({ mv }) } }, { founded: 5, sp: { moon: eden({ mv, cr: 'hd2' }) } }, now), [], 'the crates unpacked');
});

test('the page takes up again what the server kept', () => {
  const X = engine();X.ctx.S.nation = { name: 'Edenia', reg: 'r1', _rev: 9, sp: { op: { t: now, c: 4, b: '' } } };
  assert.deepEqual(Array.from(X.spTakeBack({ moon: eden() })), ['the Moon']);
  const n = X.ctx.S.nation;assert.equal(n.sp.moon.nm, 'New Eden');assert.equal(n.sp.op, undefined);assert.equal(n._rev, 9);assert.equal(X.calls.local, 1);assert.match(X.calls.toast[0], /Your colony on the Moon is back/);
  /* only what is missing: the page's own newer changes stay, and a second answer changes nothing */
  n.sp.moon.nm = 'Eden';assert.deepEqual(Array.from(X.spTakeBack({ moon: eden({ cr: 'hd2' }) })), []);
  assert.equal(X.ctx.S.nation.sp.moon.nm, 'Eden');assert.equal(X.ctx.S.nation.sp.moon.cr, 'hd2');assert.equal(X.calls.local, 2);
  X.spTakeBack({ moon: eden({ cr: 'hd2' }) });assert.equal(X.calls.local, 2);
  X.ctx.S.nation = null;assert.deepEqual(Array.from(X.spTakeBack({ moon: eden() })), []);
  assert.match(html, /addEventListener\('edictum:saved',e=>\{const v=e&&e\.detail&&e\.detail\.sp;if\(v\)try\{spTakeBack\(v\);/);
  assert.equal((shim.match(/, sp: isObj\((?:done|approved)\.sp\) \? (?:done|approved)\.sp : null \}/g) || []).length, 2, 'both ways of saving pass it on');
});

test('the server makes the space record as the page does', () => {
  const page = new Function('isObj', 'str', fnOf(shim, 'spaceText') + '\nreturn spaceText;')(v => !!v && typeof v === 'object' && !Array.isArray(v), (v, m) => (typeof v === 'string' ? v.slice(0, m) : ''));
  for (const n of [{}, { sp: { moon: eden() } }, { belt: { a: 1 }, mapc: '#12', flag: { c: ['a', 'b', 'c', 'd'] }, pretitle: 'p'.repeat(60) }, { sp: { tf: 1 }, flag: { c: 'x' }, mapc: 5 }])
    assert.equal(spaceText(n), page(n) || '');
  const civic = readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8'), i = civic.indexOf('async function settleSave(');
  assert.ok(civic.indexOf('spaceKeep(n, before, Date.now())', i) < civic.indexOf('const result = { j: JSON.stringify(n)', i), 'before the record it permits is made');
});
