// "Keep this copy instead" (account menu, game useUnsaved): a copy a player's page kept while its saves did not land goes
// back over the region's record. On 26 Dec 2026 it could not, for a player whose saves the server had refused for hours:
// the page was view-only by then and said no at once, and the copy's people, who had gone on growing, were more than the
// server takes over the older save (functions/civic.js, serverSave: "out of bounds").
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heldPop, countsFrom, LATE_MS } from '../functions/civic.js';
import { gameSource } from '../game/source.mjs';

const DAY = 864e5, HOUR = 36e5, MIN = 6e4, src = gameSource();
const piece = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i + from.length); assert.ok(i > 0 && j > i, from); return src.slice(i, j); };
const KEPT = piece('const UNSAVED_KEEP=', 'function useSavedNation('), USE = piece('function copyLanded()', 'if(window.__edictum)window.__edictum.reviseOwn=');
/* whether the server would take pop as it is over a save of had, counted from at: heldPop leaves alone what it takes, and holds the rest */
const takes = (pop, had, at, now) => heldPop(pop, had, at, now) === pop && !(pop > had * Math.pow(1.35, (now - at) / DAY) + 3 * (now - at) / DAY + 1e-4);

const NOW = Date.UTC(2026, 11, 26, 16), clone = o => JSON.parse(JSON.stringify(o));
/* a page of a player whose copy is in the menu. cloud: the record as read; grows: the copy's people a day */
function page({ mode = 'world', saveError = '', banned = null, cloud, here, copies, grows = 6.6, clock = 1, room = 1e9 }) {
  const store = new Map(), queued = [], reads = [];
  if (copies) store.set('edictum.unsaved.p', JSON.stringify({ at: copies[0].at, nation: copies[0].nation, ...(copies.length > 1 ? { prev: copies.slice(1) } : {}) }));
  class Clock extends Date { static now() { return NOW; } }
  const c = vm.createContext({
    Date: Clock, Math, JSON, Number, Infinity, DAY, window: { __edictum: {} }, OBS: false, PV: null, tabPassive: false, clone,
    localStorage: { getItem: k => store.get(k) ?? null, removeItem: k => store.delete(k), setItem(k, v) { if (v.length > room) throw new Error('QuotaExceededError'); store.set(k, v); } },
    S: { uid: 'p', mode, banned, nation: here, db: { doc: () => ({ get: async () => { reads.push(1); if (c.onRead) c.onRead(reads.length); return { exists: !!cloud, data: () => clone(cloud) }; } }) } },
    remoteBusy: false, remoteLast: 0, sleep: async () => { c.remoteBusy = false; }, mapAhead: () => false, mapStaleStop() {}, buildOf: d => d && d.bv || 0,
    normalize: d => { const n = clone(d); for (const k of ['_pop', '_ts', '_pf']) delete n[k]; return n; }, saveRev: n => n && n._rev || 0,
    regNow: t => t * clock, popNow: (n, t) => n.pop + grows * (t - n.popAt) / DAY, saveLocal() {}, render() {}, publishSync() {}, queueRemote: p => queued.push(p),
    ownActs: [1], ownActsBroken: 1, conflictPending: true, carried: false, ownLatest: null, copyUsed: 0, saveStreak: 3, saveFailed: !!saveError, saveError
  });
  vm.runInContext(KEPT + USE, c);
  const kept = () => { const o = JSON.parse(store.get('edictum.unsaved.p') || 'null'); return o ? [o, ...(o.prev || [])].map(x => x.nation.motto) : []; };
  return { c, S: c.S, kept, queued, reads, use: () => c.window.__edictum.useUnsaved() };
}
/* the nation of 26 Dec: 24.1975 million on the server, saved 26 minutes ago; a copy of 13 hours ago with 21.88 million */
const cloud = () => ({ _rev: 7, _pop: 24.1975, _ts: NOW - 26 * MIN, pop: 24.1975, popAt: NOW - 26 * MIN, founded: 1, bv: 2, motto: 'The older save' });
const copy = () => ({ at: NOW - 13.5 * HOUR, nation: { _rev: 3, _dirty: true, pop: 21.8791, popAt: NOW - 13.5 * HOUR, founded: 1, bv: 2, motto: 'The copy' } });
const older = () => ({ at: 5, nation: { motto: 'An older copy' } });

test('the copy as it stands is more than the server takes over the older save; put back, it starts with as many people as it takes', async () => {
  const P = page({ cloud: cloud(), here: { _rev: 7, motto: 'The older save' }, copies: [copy()] }), was = 21.8791 + 6.6 * 13.5 / 24;
  assert.equal(takes(was, 24.1975, NOW - 26 * MIN, NOW), false, 'more than it takes');
  const r = await P.use();
  assert.equal(P.S.nation.motto, 'The copy');
  assert.equal(P.S.nation._rev, 7, 'the next revision of the record there is');
  assert.equal(P.S.nation.popAt, NOW);
  assert.ok(takes(P.S.nation.pop, 24.1975, NOW - 26 * MIN, NOW), String(P.S.nation.pop));
  assert.ok(P.S.nation.pop > 24.1975 + 0.15, 'no less than it has to be');
  assert.equal(r.pop, P.S.nation.pop, 'and the player is told');
  assert.equal(P.queued.length, 1);
});

test('a copy the server takes keeps all its people, and nothing is said of them', async () => {
  const P = page({ cloud: { ...cloud(), _pop: 24.1975, _ts: NOW - 12 * HOUR }, here: { motto: 'The older save' }, copies: [copy()], grows: 1 });
  const r = await P.use();
  assert.equal(r.pop, 0);
  assert.equal(P.S.nation.pop, 21.8791 + 13.5 / 24);
});

test('the most the page allows is what the server does: from the save\'s time, from the time its people count from, three days back at most', () => {
  const P = page({ cloud: cloud(), here: {}, copies: [copy()] }), room = r => P.c.popRoom(r, NOW);
  for (const [ts, pf] of [[NOW - HOUR, 0], [NOW - 40 * HOUR, 0], [NOW - HOUR, NOW - 12 * HOUR], [NOW - HOUR, NOW - 9 * DAY], [NOW - HOUR, NOW]]) {
    const at = countsFrom(pf, ts), most = room({ _pop: 16.7816, _ts: ts, ...(pf ? { _pf: pf } : {}) });
    assert.ok(takes(most, 16.7816, at, NOW) && !takes(most + 0.001, 16.7816, at, NOW), JSON.stringify({ ts, pf, most }));
  }
  assert.equal(LATE_MS, 3 * DAY);
  assert.equal(room(null), Infinity); assert.equal(room({ _pop: 5 }), Infinity, 'a record without a time');
  /* a region whose own time runs four times as fast (the Forbidden Reach): the server counts in it too */
  const F = page({ cloud: cloud(), here: {}, copies: [copy()], clock: 4 });
  assert.ok(Math.abs(F.c.popRoom({ _pop: 10, _ts: NOW - 6 * HOUR }, NOW) - (13.5 + 3)) < 1e-9);
});

test('a page only its refused saves had made view-only plays on with the copy', async () => {
  for (const code of ['not_granted', 'invalid_argument']) {
    const P = page({ mode: 'readonly', saveError: code, cloud: cloud(), here: { motto: 'Refused' }, copies: [copy()] });
    assert.ok(await P.use(), code);
    assert.equal(P.S.mode, 'world'); assert.equal(P.c.saveStreak, 0); assert.equal(P.c.saveFailed, false); assert.equal(P.c.saveError, '');
  }
});

test('a page that may not save stays as it is: a ban, a sign-in without the right, a right taken back, an observing tab', async () => {
  for (const o of [{ banned: {}, saveError: 'not_granted' }, { saveError: '' }, { saveError: 'revoked' }]) {
    const P = page({ mode: 'readonly', cloud: cloud(), here: { motto: 'Here' }, copies: [copy()], ...o });
    assert.equal(await P.use(), false, JSON.stringify(o)); assert.equal(P.S.mode, 'readonly'); assert.equal(P.S.nation.motto, 'Here'); assert.deepEqual(P.kept(), ['The copy']);
  }
  const P = page({ cloud: cloud(), here: { motto: 'Here' }, copies: [copy()] }); P.c.OBS = true;
  assert.equal(await P.use(), false);
});

test('the copy stays in the menu until its save has landed, and the version it replaced after that', async () => {
  const P = page({ cloud: cloud(), here: { motto: 'The older save' }, copies: [copy(), older()] });
  await P.use();
  assert.deepEqual(P.kept(), ['The copy', 'The older save', 'An older copy']);
  P.c.copyLanded();
  assert.deepEqual(P.kept(), ['The older save', 'An older copy']);
  P.c.copyLanded();
  assert.deepEqual(P.kept(), ['The older save', 'An older copy'], 'a later save takes no other copy away');
  assert.equal(P.c.carried, true, 'another device\'s save meanwhile sets it aside again, and says so (rebaseActs)');
});

test('three copies at most; with the browser\'s storage full, the copy itself stays', async () => {
  const P = page({ cloud: cloud(), here: { motto: 'The older save' }, copies: [copy(), older(), older()] });
  await P.use();
  assert.deepEqual(P.kept(), ['The copy', 'The older save', 'An older copy']);
  const F = page({ cloud: cloud(), here: { motto: 'The older save' }, copies: [copy()], room: 10 });
  await F.use();
  assert.deepEqual(F.kept(), ['The copy']); assert.equal(F.S.nation.motto, 'The copy');
});

test('a save on its way, or sent while the record is read, is waited for and the record read again', async () => {
  const P = page({ cloud: cloud(), here: { motto: 'The older save' }, copies: [copy()] });
  P.c.remoteBusy = true;
  P.c.onRead = i => { assert.equal(P.c.remoteBusy, false); if (i === 1) { P.c.remoteBusy = true; P.c.remoteLast = 50; } };
  assert.ok(await P.use());
  assert.equal(P.reads.length, 2);
});

test('a copy of an older build, or of another founding, is still not put back', async () => {
  for (const x of [{ bv: 1 }, { founded: 9 }]) {
    const k = copy(); Object.assign(k.nation, x);
    const P = page({ cloud: cloud(), here: { motto: 'Here' }, copies: [k] });
    assert.equal(await P.use(), false); assert.equal(P.S.nation.motto, 'Here'); assert.deepEqual(P.kept(), ['The copy']);
  }
});

test('every save that lands says so to the copy put back, and a nation loaded instead of it forgets it', () => {
  assert.match(piece('const landed=result=>{', 'const send=async'), /carried=false;copyLanded\(\);/);
  assert.match(piece('function useSavedNation(n){', '\n}'), /copyUsed=0;/);
  assert.match(readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), /typeof d\.pf === 'number' && d\.pf > 0 \? \{ _pf: d\.pf \}/, 'the record as read says the moment its people count from');
});
