// Every save declares the nation's army (nations/{uid}.army), which the referee holds an attack to. A nation as loaded has
// no apw (normalize drops it), so a save sent before the page's first commit declared an army of 0: changes an earlier
// visit had left unsent, a tab put away. The referee then held every attack to 0%, whatever the page showed, and each one
// cost a readiness point (VIT-T9J6H, 25 Dec 2026). Run with: npm run test:fx
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { armyKept, headlineOk } from '../functions/civic.js';

const src = gameSource();
const piece = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i + from.length); assert.ok(i > 0 && j > i, from); return src.slice(i, j); };
const SAVE = piece('function apwSet(', '\nfunction handleWriteError(');

/* writeRemote on a nation as loaded, with a server that takes every save */
function page(nation, armyPower) {
  const sent = [];
  const c = vm.createContext({
    OBS: false, PV: false, tabPassive: false, Date, Math, String, Number, armyPower,
    S: { nation, uid: 'p', db: { doc: () => ({ set: d => { sent.push(d); return Promise.resolve({ rev: d._rev + 1 }); } }) } },
    popFresh: n => n, clone: o => JSON.parse(JSON.stringify(o)), commitNo: 0, sentLog: [], ownActs: [], ownActsBroken: 0, carried: true,
    remoteDirty: false, saveRev: n => n._rev, saveWithin: p => p, SAVE_LIMIT: 4000, saveChecked: false, saveFailed: false, saveError: '',
    saveStreak: 0, saveBusy: false, publishSync() {}, saveLocal() {}, actsKeep() {}, copyLanded() {}, rgcLanded() {}, ownRevSet: 0, SAVE_BV: 1
  });
  vm.runInContext(SAVE, c);
  return { c, sent };
}

test('a nation sent before the page’s first commit declares its army', async () => {
  const n = { _rev: 4, _dirty: true, name: 'Oliveta', updatedAt: 1 };
  const P = page(n, x => { assert.equal(x, n, 'worked out for the nation itself, whose economy is known, not for the copy sent'); return 12.34567; });
  await P.c.writeRemote();
  assert.equal(P.sent.length, 1);
  assert.equal(P.sent[0].apw, 12.346);
  assert.equal(P.c.S.nation._rev, 5, 'and the save lands as before');
});

test('the army commit worked out is sent as it is; one that cannot be worked out stops no save', async () => {
  const kept = page({ _rev: 1, apw: 7.5 }, () => { throw new Error('not asked'); });
  await kept.c.writeRemote();
  assert.equal(kept.sent[0].apw, 7.5);
  for (const bad of [() => { throw new Error('no map yet'); }, () => NaN, () => 0]) {
    const P = page({ _rev: 1 }, bad);
    await P.c.writeRemote();
    assert.equal(P.sent.length, 1);
    assert.equal('apw' in P.sent[0], false, 'left out: the server keeps the army on record');
  }
  /* a NaN from commit is worked out again */
  const nan = page({ _rev: 1, apw: NaN }, () => 3);
  await nan.c.writeRemote();
  assert.equal(nan.sent[0].apw, 3);
});

test('loading still drops apw, and nothing else sends the nation', () => {
  assert.match(src, /FWD_NEVER=new Set\(\[[^\]]*'apw'\]\)/);
  assert.equal(src.split("ref.set(popFresh(sent,Date.now()))").length, 2, 'one place sends the nation');
});

test('the server keeps the army on record when a save declares none, within the population’s bound', () => {
  assert.equal(armyKept(0, 41.2, 12), 41.2);
  assert.equal(armyKept(5, 41.2, 12), 5, 'a declared army stands');
  assert.equal(armyKept(0, undefined, 12), 0, 'a new nation has none on record');
  assert.equal(armyKept(0, 0, 12), 0);
  const cut = armyKept(0, 1000, 1);
  assert.ok(cut < 1000 && headlineOk(1, cut, 0), 'a population that shrank: ' + cut);
  assert.equal(armyKept(-1, 1000, -5) >= 0, false, 'nonsense stays refused');
});

test('told that no army is on record, the game saves and asks once more, and says what happened otherwise', () => {
  const attack = piece('async function attack(){', '\nfunction declareWar(');
  assert.match(attack, /res\.why==='army'&&S\.nation\)\{saveSoon\(\);await flushNow\(\);if\(S\.nation\)res=await ask\(\);\}\s+S\.attacking=false;/);
  assert.match(attack, /why==='army'\?'[^']*no readiness was spent/);
  assert.match(readFileSync(new URL('../functions/index.js', import.meta.url), 'utf8'), /if \(def > 0 && !\(army\(me\) > 0\)\) return \{ ok: false, why: 'army' \};/);
});
