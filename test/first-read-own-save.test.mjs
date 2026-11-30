// The page's first read of its own record (game/edictum.html, connect) and this page's own save. On CI (PR #649, 30 Nov
// 2026, the save-answer-lost suite) the first read came 18 s late, after the founding's first save had landed with its
// answer lost: the read took that record for another device's, set the settled nation aside in the account menu and
// loaded the record from before it settled. A record that is this page's own save (sentLog), or one read while a save of
// this page is still on its way (remoteBusy), is now left to the save path, as when the read comes first.
//   node --test test/first-read-own-save.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const i = src.indexOf('async function connect(){'), body = src.slice(i, src.indexOf('\n}\n', i));
const own = body.match(/\n    const ownRead=([^\n]+);\n/), take = body.match(/\n    if\((remote&&!ownRead&&[^\n]+)\)\{\n      if\(S\.nation&&S\.nation\._dirty\)\{keepUnsaved/);
const saveRev = n => n && Number.isSafeInteger(n._rev) ? n._rev : 0;
const savedAfter = eval(src.match(/\nconst savedAfter=([^\n]+);\n/)[1]);
const decide = new Function('remote', 'S', 'remoteBusy', 'sentLog', 'savedAfter', 'saveRev', `const ownRead=${own && own[1]};return !!(${take && take[1]});`);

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
