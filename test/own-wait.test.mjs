// Staging playthrough (2026-11-16): a returning account with no copy of its nation in this browser saw the founding
// form until connect's first read brought the nation in. The page now says it is opening the nation instead.
// Run with: node --test test/own-wait.test.mjs
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
test('the founding form waits for a returning account’s first read, 10 seconds at most', () => {
  /* both keys carry this tab's own suffix (LS_SUF, part 0 PR 6): in the Forbidden Reach the copy to wait for is the
     test nation's, never the player's own, which that tab must not read or write at all */
  assert.match(src, /var OWN_WAIT=\{on:\(\(\)=>\{try\{const u=localStorage\.getItem\('edictum\.uid'\+LS_SUF\);return !!u&&u!=='-'&&!localStorage\.getItem\('statehood\.nation\.v1'\+LS_SUF\)/);
  assert.match(src, /if\(OWN_WAIT\.on\)setTimeout\(ownWaitEnd,10000\);/);
  assert.match(src, /const quit=\(\)=>\{ownWaitEnd\(\);/, 'a tab that cannot connect shows the form');
  assert.match(src, /queueRemote\(\);\}\}\n  ownWaitEnd\(\);\n  publishSync\(\);/, 'ends after the own read, read or failed');
  assert.match(src, /OWN_WAIT&&OWN_WAIT\.on&&!OBS\?ownWaitView\(\):foundView\(\)/);
});
