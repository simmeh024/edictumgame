// A save made from a revision that was set anew while it was on its way is neither sent again nor taken for another
// device's. Switching a guest to an account drops the guest's region copy first; when the sign-in fails and putting the
// copy back fails too, the shim tells the game to save on from revision 0 (src/shim.js doSwitch, game reviseOwn). A save
// the switch had held until then still carried the old revision: sent again after a passing failure, the server took it
// for another device's save (no record there to match it), and the game for a nation dissolved elsewhere (signin-e2e 14,
// CI 11 Dec 2026, once the nation's first read came back sooner: Operation Initium Maxima, idea 9).
// Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const piece = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i + from.length); assert.ok(i > 0 && j > i, from); return src.slice(i, j); };
const WRITE = piece('async function writeRemote(', '\nfunction handleWriteError(');

/* writeRemote, with a server whose answers the test gives one by one */
function page() {
  const sent = [], answers = [];
  const c = vm.createContext({
    OBS: false, PV: false, tabPassive: false, Date, Math, String, Number,
    S: { nation: { _rev: 4, name: 'Pellmont', updatedAt: 1 }, uid: 'p', db: { doc: () => ({ set: d => new Promise((ok, no) => { sent.push(d._rev); answers.push({ ok, no }); }) }) } },
    apwSet() {}, popFresh: n => n, clone: o => JSON.parse(JSON.stringify(o)), commitNo: 0, sentLog: [], ownActs: [], ownActsBroken: 0, carried: false,
    remoteDirty: false, saveRev: n => n && Number.isSafeInteger(n._rev) ? n._rev : 0, saveWithin: p => p, SAVE_LIMIT: 4000,
    saveChecked: false, saveFailed: false, saveError: '', saveStreak: 0, saveBusy: false, publishSync() {}, regionControls() {}, nameClash() {},
    sleep: () => Promise.resolve(), keepUnsaved: () => 1, conflictCopy: 0, conflictPending: false, saveConflicts: 0, handleWriteError() {}, saveLocal() {}, actsKeep() {}, copyLanded() {},
    ownRevSet: 0, SAVE_BV: 1
  });
  vm.runInContext(WRITE, c);
  const err = code => Object.assign(new Error(code), { code });
  const tick = () => new Promise(r => setTimeout(r, 0));
  /* what reviseOwn does to the revision (the rest of it is the save queue's) */
  const revise = rev => { c.ownRevSet++; c.S.nation._rev = rev; };
  return { c, sent, answer: async (i, e, v) => { await tick(); e ? answers[i].no(err(e)) : answers[i].ok(v); await tick(); }, revise, tick };
}

test('the revision set anew while the save was on its way: its refusal as another device\'s save is not a conflict', async () => {
  const P = page(), going = P.c.writeRemote();
  P.revise(0);
  await P.answer(0, 'save_conflict');
  await going;
  assert.deepEqual(P.sent, [4]);
  assert.equal(P.c.conflictPending, false, 'never taken for another device\'s save');
  assert.equal(P.c.remoteDirty, true, 'the nation goes again, from the new revision');
  assert.equal(P.c.saveFailed, false);
  assert.equal(P.c.S.nation._rev, 0);
});

test('nor is it sent again after a passing failure', async () => {
  const P = page(), going = P.c.writeRemote();
  P.revise(0);
  await P.answer(0, 'unavailable');
  await going;
  assert.deepEqual(P.sent, [4], 'the copy made from revision 4 is not sent twice');
  assert.equal(P.c.remoteDirty, true);
  assert.equal(P.c.conflictPending, false);
});

test('set anew between the passing failure and the second try: the second answer is not acted on either', async () => {
  const P = page(), going = P.c.writeRemote();
  await P.answer(0, 'unavailable');
  P.revise(0);
  await P.answer(1, 'save_conflict');
  await going;
  assert.equal(P.c.conflictPending, false);
  assert.equal(P.c.remoteDirty, true);
});

test('with the revision left alone, a refusal as another device\'s save is a conflict, as before', async () => {
  const P = page(), going = P.c.writeRemote();
  await P.answer(0, 'save_conflict');
  await going;
  assert.equal(P.c.conflictPending, true);
  assert.equal(P.c.saveConflicts, 1);
});

test('and a save that lands takes up its revision, as before', async () => {
  const P = page(), going = P.c.writeRemote();
  await P.answer(0, null, { rev: 5 });
  await going;
  assert.equal(P.c.S.nation._rev, 5);
  assert.equal(P.c.saveFailed, false);
});

test('the second try after a failure carries the population of its own moment, not of the first (a computer asleep in between)', async () => {
  const P = page(), at = [], took = [];
  let clock = 5000;
  P.c.Date = { now: () => clock };
  P.c.popFresh = (n, now) => { n.popAt = now; at.push(now); return n; };
  const set = P.c.S.db.doc().set; P.c.S.db.doc = () => ({ set: d => { took.push(d.popAt); return set(d); } });
  const going = P.c.writeRemote();
  clock += 11 * 3600000;
  await P.answer(0, 'unavailable');
  await P.answer(1, null, { rev: 5 });
  await going;
  assert.deepEqual(took, [5000, 5000 + 11 * 3600000]);
  assert.equal(P.c.S.nation._rev, 5);
  assert.equal(P.c.S.nation.popAt, undefined, 'the nation in the page is left as it is');
});

test('reviseOwn counts each revision it sets', () => {
  const line = src.slice(src.indexOf('window.__edictum.reviseOwn=rev=>'), src.indexOf('\n', src.indexOf('window.__edictum.reviseOwn=rev=>')));
  assert.match(line, /return;ownRevSet\+\+;S\.nation\._rev=rev;/);
});
