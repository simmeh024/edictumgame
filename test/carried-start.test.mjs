// A change an earlier visit left unsaved is never dropped unseen by a read that comes before the first read's answer.
// A page that starts with such a copy (this browser's, marked _dirty) holds changes that are not among its own actions
// (ownActs), so rebaseActs cannot replay them. Until 11 Dec 2026 the page marked them as carried only once its first
// read had failed; a read before that answer (syncOwnNation, from the region's listener or the page coming into focus)
// found no actions to replay and loaded the other device's save over the change, with no copy and no word (sync-e2e 20,
// CI 11 Dec 2026, after the first read became three server reads: Operation Initium Maxima, idea 9). start() now marks
// such a copy as carried from the start, and the first read clears the mark when it replaces the copy itself.
// Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const piece = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i + from.length); assert.ok(i > 0 && j > i, from); return src.slice(i, j); };
/* up to the founding form's draft (made later for a returning player since 12 Dec 2026, draftLater) */
const START = piece('  S.nation=OBS?obsNation():PV?null:loadLocal();', '\n  const draft0=');
const SYNC = piece('async function syncOwnNation(', '\n/* A save was refused and the server holds no record');
const REBASE = piece('function rebaseActs(remote){', '\n  const m=clone(remote)');

const saveRev = n => n && Number.isSafeInteger(n._rev) ? n._rev : 0;
const savedAfter = (a, b) => !!a && (!b || saveRev(a) > saveRev(b) || (saveRev(a) === 0 && saveRev(b) === 0 && a.updatedAt > b.updatedAt));

/* the page at start, its copy from this browser's storage (stored), and the server's record (record); listed: the list of
   its unsaved changes came along (actsTake; save-rebase.test.mjs has the list itself) */
function page(stored, record, listed = false) {
  const kept = [], toasts = [];
  const c = vm.createContext({
    OBS: false, PV: false, tabPassive: false, Date, JSON,
    S: { nation: null, uid: 'p', mode: 'world', db: { doc: () => ({ get: async () => ({ exists: !!record, data: () => record }) }) } },
    obsNation: () => null, loadLocal: () => stored && JSON.parse(JSON.stringify(stored)),
    ownSyncBusy: false, remoteBusy: false, remoteDirty: false, conflictPending: false, ownLatest: null, commitNo: 0, carried: false, conflictCopy: 0,
    ownActs: [], ownActsBroken: 0, sentLog: [], goneFounded: 0, saveChecked: false, saveFailed: false, remoteLast: 0, REG: { id: 'meridian' },
    saveRev, savedAfter, mapAhead: () => false, mapStaleStop() {}, normalize: n => ({ ...n }), ownGone: async () => {},
    keepUnsaved: n => { kept.push(n.motto); return 1; }, unsavedDrop() {}, toast: t => toasts.push(t), render() {}, publishSync() {}, saveLocal() {},
    commit() {}, saveSoon() {}, actsTake: n => !!n && listed, regBlocked: () => false, replayReady: () => true,
    useSavedNation: n => { c.S.nation = n; }
  });
  /* rebaseActs as far as a page with no actions of its own goes: carried, then nothing to replay */
  vm.runInContext(REBASE + '\n  throw new Error("this test replays no actions");\n}\n' + SYNC + '\nfunction startNation(){\n' + START + '\n}', c);
  return { c, kept, toasts };
}

const older = { _rev: 34, _dirty: true, motto: 'Kept through a failed first read', updatedAt: 100 };
const newer = { _rev: 35, motto: 'Desktop saved while the phone was away', updatedAt: 200, reg: 'meridian' };

test('a copy left unsaved by an earlier visit is carried from the start', () => {
  const P = page(older, newer);
  P.c.startNation();
  assert.equal(P.c.carried, true);
  const listed = page(older, newer, true);
  listed.c.startNation();
  assert.equal(listed.c.carried, false, 'with its list beside it (since 26 Dec 2026) the change is replayed, not carried');
  const clean = page({ ...older, _dirty: false }, newer);
  clean.c.startNation();
  assert.equal(clean.c.carried, false, 'a copy every change of which a save carried');
  const none = page(null, newer);
  none.c.startNation();
  assert.equal(none.c.carried, false, 'no copy at all');
});

test('a read before the first read\'s answer keeps the change as a copy and tells the player', async () => {
  const P = page(older, newer);
  P.c.startNation();
  await P.c.syncOwnNation(true); /* the page came into focus, or the region's listener heard the newer save */
  assert.deepEqual(P.kept, ['Kept through a failed first read'], 'the change is kept as a copy, not dropped');
  assert.match(P.toasts.join(' '), /repeat your unsaved changes/);
  assert.equal(P.c.S.nation.motto, 'Desktop saved while the phone was away', 'and the newer save is loaded');
  assert.equal(P.c.carried, false, 'the copy is settled');
});

test('the first read clears the mark when it replaces the copy with a newer save itself', () => {
  /* game/parts/js/0440-quiet-tabs.js: a copy set aside by the first read leaves nothing carried in the page */
  assert.match(src, /S\.nation=remote;saveLocal\(remote\);carried=false;\}/);
});
