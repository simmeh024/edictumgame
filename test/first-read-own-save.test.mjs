// The page's first read of its own record (game/edictum.html, connect) and this page's own save. On CI (PR #649, 30 Nov
// 2026, the save-answer-lost suite) the first read came 18 s late, after the founding's first save had landed with its
// answer lost: the read took that record for another device's, set the settled nation aside in the account menu and
// loaded the record from before it settled. A record that is this page's own save (sentLog), or one read while a save of
// this page is still on its way (remoteBusy), is now left to the save path, as when the read comes first.
//   node --test test/first-read-own-save.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const i = src.indexOf('async function connect(){'), body = src.slice(i, src.indexOf('\n}\n', i));
const own = body.match(/\n    const ownRead=([^\n]+);\n/), old = body.match(/\n    const oldDirty=([^\n]+);\n/), oldB = body.match(/\n    const oldBuild=([^\n]+);\n/), rep = body.match(/\n    const replay=([^\n]+);\n/), take = body.match(/\n    if\((remote&&!ownRead&&[^\n]+)\)\{\n      if\(S\.nation&&S\.nation\._dirty\)\{const kept=keepUnsaved/);
const saveRev = n => n && Number.isSafeInteger(n._rev) ? n._rev : 0;
const savedAfter = eval(src.match(/\nconst savedAfter=([^\n]+);\n/)[1]);
const buildOf = eval(src.match(/\nconst buildOf=([^\n]+);\n/)[1]);
const decide = (remote, S, remoteBusy, sentLog, savedAfter, saveRev, localOld = false, rawMe = remote, carried = true, ownActsBroken = 0, what = 'take') => new Function('remote', 'S', 'remoteBusy', 'sentLog', 'savedAfter', 'saveRev', 'localOld', 'buildOf', 'rawMe', 'carried', 'ownActsBroken',
  `const ownRead=${own && own[1]};const oldBuild=${oldB && oldB[1]};const oldDirty=${old && old[1]};const replay=${rep && rep[1]};return ${what === 'replay' ? 'replay' : `!!(${take && take[1]})`};`)(remote, S, remoteBusy, sentLog, savedAfter, saveRev, localOld, buildOf, rawMe, carried, ownActsBroken);

test('the first read works out whether the record is this page’s own save before taking it', () => {
  assert.ok(i > 0 && own && take, 'connect: ownRead, then the record taken only when it is not');
  assert.ok(own[1].includes('remoteBusy') && own[1].includes('sentLog.some(x=>x.t===remote.updatedAt)'));
});

test('a record left by this page’s own save is not taken over the nation settled since, nor set aside', () => {
  const t1 = Date.UTC(2026, 10, 30, 14, 27), remote = { _rev: 1, updatedAt: t1, loc: null };
  const page = { _rev: 0, updatedAt: t1 + 9000, _dirty: true, loc: { c: 1, r: 2 } }, S = { nation: page };
  assert.equal(decide(remote, S, true, [{ t: t1, c: 1 }], savedAfter, saveRev), false, 'the save still on its way (its answer lost)');
  assert.equal(decide(remote, S, false, [{ t: t1, c: 1 }], savedAfter, saveRev), false, 'the save given up on, yet landed');
  assert.equal(decide(remote, S, true, [], savedAfter, saveRev), false, 'any save of this page on its way: the save path settles it');
});

test('another device’s newer save is still taken, and a page with no nation takes the record', () => {
  const remote = { _rev: 3, updatedAt: Date.UTC(2026, 10, 30, 15), loc: { c: 4, r: 5 } };
  assert.equal(decide(remote, { nation: { _rev: 1, updatedAt: Date.UTC(2026, 10, 30, 12), _dirty: true } }, false, [{ t: 1, c: 1 }], savedAfter, saveRev), true);
  assert.equal(decide(remote, { nation: null }, false, [], savedAfter, saveRev), true);
  assert.equal(decide(null, { nation: { _rev: 0 } }, false, [], savedAfter, saveRev), false, 'no record: nothing to take');
});

/* 5 Dec 2026, Tela tyhate: a tab on the map before an update claimed land of nations missing from its map. The server now
   refuses such a page's saves (newer_map) and it reloads for the new build; what it left unsaved in this browser's copy
   (localOld: a copy of an older map) must not go out from the new build either. It is set aside, as when another
   device's save overtook it, even though no other device saved since. */
test('an older map\'s unsaved copy is set aside for the record, not sent', () => {
  assert.ok(old && take[1].includes('oldDirty'), 'connect: oldDirty, and the record taken for it');
  const t1 = Date.UTC(2026, 11, 4, 16, 40), remote = { _rev: 5920, updatedAt: t1, loc: { c: 4, r: 5 } };
  const page = () => ({ _rev: 5920, updatedAt: t1 + 6000, _dirty: true, loc: { c: 4, r: 5 } });
  assert.equal(decide(remote, { nation: page() }, false, [], savedAfter, saveRev, false), false, 'this map\'s unsaved copy still goes out (no other device saved)');
  assert.equal(decide(remote, { nation: page() }, false, [], savedAfter, saveRev, true), true, 'an older map\'s does not: the record is taken');
  assert.equal(decide(remote, { nation: { ...page(), _dirty: false } }, false, [], savedAfter, saveRev, true), false, 'nothing unsaved and the record no newer: kept, as ever');
  assert.equal(decide(remote, { nation: page() }, false, [{ t: t1, c: 1 }], savedAfter, saveRev, true), false, 'this page\'s own save: left to the save path');
  assert.equal(decide(null, { nation: page() }, false, [], savedAfter, saveRev, true), false, 'no record on the server: the copy is all there is');
});

/* 24 Dec 2026, Nilfgaard: the same for a page of an older build on the same map (docs/old-pages.md). Its copy carries a
   lower SAVE_BV than the record, or none: it lacks what that page did not know, unsaved changes or not. */
test('an older build\'s copy is never sent over a newer build\'s save', () => {
  assert.ok(oldB && take[1].includes('oldBuild'), 'connect: oldBuild, and the record taken for it');
  const t1 = Date.UTC(2026, 11, 24, 22, 26), remote = { _rev: 9476, updatedAt: t1, bv: 2 };
  const page = more => ({ _rev: 9476, updatedAt: t1 + 6000, _dirty: true, ...more });
  const at = (nation, raw = remote, sent = []) => decide(raw, { nation }, false, sent, savedAfter, saveRev);
  assert.equal(at(page({ bv: 2 })), false, 'this build\'s unsaved copy still goes out');
  assert.equal(at(page({ bv: 1 })), true, 'an older build\'s does not');
  assert.equal(at(page()), true, 'nor one from before the number');
  assert.equal(at(page({ bv: 2, _fk: ['bv'] })), true, 'nor one that only carries the number it read, as a field it does not know');
  assert.equal(at(page({ bv: 1, _dirty: false })), true, 'with nothing unsaved the record is taken as well');
  assert.equal(at(page(), { _rev: 9476, updatedAt: t1 }), false, 'a record no newer build saved: the copy goes out, as ever');
  assert.equal(at(page({ bv: 1 }), remote, [{ t: t1, c: 1 }]), false, 'this page\'s own save: left to the save path');
});

/* 26 Dec 2026: what this browser holds unsaved is replayed onto a newer save when its list came along (actsTake: carried
   false), instead of being set aside for the player to repeat */
test('unsaved changes whose list was kept are replayed onto another device’s newer save, not set aside', () => {
  assert.ok(rep, 'connect: replay');
  const t1 = Date.UTC(2026, 11, 26, 9), remote = { _rev: 7, updatedAt: t1 }, page = more => ({ mode: 'world', nation: { _rev: 6, updatedAt: t1 - 6e5, _dirty: true, ...more } });
  const at = (what, S, { busy = false, sent = [], old = false, raw = remote, carried = false, broken = 0 } = {}) => decide(raw, S, busy, sent, savedAfter, saveRev, old, raw, carried, broken, what);
  assert.equal(at('replay', page()), true); assert.equal(at('take', page()), false, 'and the record is not simply taken');
  assert.equal(at('replay', page(), { carried: true }), false, 'without the list: set aside, as before'); assert.equal(at('take', page(), { carried: true }), true);
  assert.equal(at('replay', page(), { broken: -1 }), false, 'nor with a change in it that could not be read'); assert.equal(at('take', page(), { broken: -1 }), true);
  assert.equal(at('replay', page(), { broken: -1, sent: [{ t: t1, c: -1 }] }), true, 'unless the record is this browser’s own save, which holds that change');
  assert.equal(at('replay', page(), { old: true }), false, 'an older map’s changes are never replayed'); assert.equal(at('take', page(), { old: true }), true);
  assert.equal(at('replay', page({ _dirty: false })), false); assert.equal(at('take', page({ _dirty: false })), true, 'nothing unsaved: the record is taken');
  assert.equal(at('replay', page(), { busy: true }), false, 'a save on its way settles it by itself');
  assert.equal(at('replay', page({ _rev: 7, updatedAt: t1 + 5 })), false, 'nothing newer on the server: the changes simply go');
  assert.equal(at('replay', { ...page(), mode: 'readonly' }), false);
});
