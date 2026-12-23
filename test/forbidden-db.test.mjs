// The Forbidden Reach's own database and its wall (docs/forbidden-reach.md, part 0, PR 3): firestore.forbidden.rules is
// what tools/forbidden-rules.mjs makes of firestore.rules (every allow behind frIn(), region() naming the Forbidden Reach
// alone, nothing else changed); firebase.json keeps the emulators on the real rules alone, and firebase.forbidden.json
// deploys the second database's without ever letting the Firebase CLI create it; Deploy and Preview check the database
// is there before they deploy anything (scripts/forbidden-db.mjs). The rules themselves are tried on the emulator in
// test/forbidden-db-rules.test.mjs, and the role's copy in test/forbidden-role.test.mjs.
//   node --test test/forbidden-db.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wall, allows, current, HEADER, FR_IN, REGION, ADMIN, OUT } from '../tools/forbidden-rules.mjs';
import { verdict, howTo, DB, LOCATION } from '../scripts/forbidden-db.mjs';
import { FR_DB, FR_REGION } from '../functions/forbidden.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const real = read('firestore.rules'), walled = read(OUT);

test('firestore.forbidden.rules is what firestore.rules makes, and firestore.rules is left as it is', () => {
  assert.equal(walled, current(), 'firestore.forbidden.rules is current: run node tools/forbidden-rules.mjs');
  assert.doesNotMatch(real, /frIn\(/, 'the real rules have no wall');
  assert.ok(walled.startsWith(HEADER), 'it says it is generated, and from what');
  assert.equal(OUT, 'firestore.forbidden.rules');
  assert.equal(FR_DB, 'forbidden'); assert.equal(FR_REGION, 'forbidden'); assert.equal(DB, FR_DB);
});

test('every allow is behind the wall, and nothing else changes but region() and isAdmin()', () => {
  const R = allows(real), W = allows(walled);
  assert.ok(R.length > 250, R.length + ' allow statements');
  assert.equal(W.length, R.length, 'the same allow statements');
  for (let i = 0; i < R.length; i++) {
    assert.equal(W[i].methods, R[i].methods);
    assert.equal(W[i].cond, 'frIn() && (' + R[i].cond + ')', 'behind the wall: allow ' + R[i].methods + ' at ' + R[i].at);
  }
  /* take the wall away again, and the real rules come back, but for region() */
  let back = walled.slice(HEADER.length);
  for (const a of allows(back).reverse()) back = back.slice(0, a.from) + a.cond.slice('frIn() && ('.length, -1) + back.slice(a.end);
  back = back.replace(REGION + FR_IN, '');
  /* and isAdmin(), which behind the wall counts an admin's own test account as an admin as well (PR 6) */
  const a0 = real.indexOf('    function isAdmin() {\n'), a1 = real.indexOf('\n    }\n', a0) + '\n    }\n'.length;
  assert.ok(back.includes(ADMIN), 'the wall writes its own isAdmin()');
  back = back.replace(ADMIN, real.slice(a0, a1));
  const r0 = real.indexOf('    function region(r) {\n'), r1 = real.indexOf('\n    }\n', r0) + '\n    }\n'.length;
  assert.equal(back, real.slice(0, r0) + real.slice(r1), 'nothing else is changed');
  /* region(): the Forbidden Reach alone; the real rules name the 39 real regions and not it */
  assert.match(walled, /function region\(r\) \{\s*return r in \['forbidden'\];\s*\}/);
  const list = real.match(/function region\(r\) \{\s*return r in \[([\s\S]*?)\];/)[1].split(',').map(x => x.trim().replace(/'/g, ''));
  assert.deepEqual(list.sort(), DATA.regions.map(R => R.id).sort());
  assert.ok(!list.includes('forbidden'));
  /* the wall: an admin, or a test account whose holder's copy of the role is in this database */
  assert.equal((walled.match(/function frIn\(\)/g) || []).length, 1);
  assert.match(FR_IN, /request\.auth\.token\.get\('admin', false\) == true/);
  assert.match(FR_IN, /exists\(\/databases\/\$\(database\)\/documents\/frRole\/\$\(request\.auth\.token\.frt\)\)/);
  /* and the Reach's own admin tools: an admin's own test account (the claim fra), in this database alone (PR 6) */
  assert.equal((walled.match(/function isAdmin\(\)/g) || []).length, 1);
  assert.match(ADMIN, /request\.auth\.token\.get\('fra', 0\) == 1/);
  assert.doesNotMatch(real.slice(a0, a1), /fra/, 'the real rules know nothing of it');
  assert.doesNotMatch(real, /'fra'/, 'nor anywhere else in them');
  assert.ok(walled.length < 250000, 'well inside the rules’ size limit: ' + walled.length);
});

test('the wall stands in front of strings and comments as it should', () => {
  const src = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // allow read: if true;  (a comment, not a rule)
    function isAdmin() {
      return signedIn() && request.auth.token.get('admin', false) == true;
    }
    function region(r) {
      return r in ['a', 'b'];
    }
    match /x/{id} {
      allow read: if request.resource.data.u.matches('^data:image/jpeg;base64,[a-z]+$') // a ; in a string
        && true;
      allow create, update: if region(request.resource.data.reg); /* allow write: if true; */
    }
  }
}
`;
  const out = wall(src);
  assert.match(out, /allow read: if frIn\(\) && \(request\.resource\.data\.u\.matches\('\^data:image\/jpeg;base64,\[a-z\]\+\$'\) \/\/ a ; in a string\n        && true\);/);
  assert.match(out, /allow create, update: if frIn\(\) && \(region\(request\.resource\.data\.reg\)\);/);
  assert.match(out, /\/\/ allow read: if true;  \(a comment, not a rule\)/, 'a comment stays a comment');
  assert.match(out, /\/\* allow write: if true; \*\//);
  assert.equal(allows(out).length, 2);
  assert.throws(() => wall(src.replace('      allow read: if request', '      allow get;\n      allow read: if request')), /without a condition/, 'a rule without a condition stops the build');
  assert.throws(() => wall(src.replace('function region(r)', 'function regions(r)')), /region\(r\) is missing/);
});

test('the emulators keep the real rules; the second database is deployed apart, and never created by the CLI', () => {
  const fb = JSON.parse(read('firebase.json')), fr = JSON.parse(read('firebase.forbidden.json'));
  /* firebase-tools 15 starts the Firestore emulator with no rules at all when firebase.json names two databases */
  assert.ok(!Array.isArray(fb.firestore) && fb.firestore.rules === 'firestore.rules', 'firebase.json: (default) alone');
  assert.ok(Array.isArray(fr.firestore) && fr.firestore.length === 2);
  assert.deepEqual(fr.firestore[0], { database: '(default)' }, '(default) first: the CLI creates only a missing first database');
  assert.equal(fr.firestore[1].database, 'forbidden');
  assert.equal(fr.firestore[1].rules, 'firestore.forbidden.rules');
  assert.equal(fr.firestore[1].indexes, 'firestore.indexes.json', 'the same indexes as the real game');
  assert.deepEqual(fr.firestore[1].predeploy, ['node tools/forbidden-rules.mjs --check'], 'a stale file is never deployed');
  assert.ok(!('location' in fr.firestore[1]) && !('location' in fr.firestore[0]));
});

test('Deploy and Preview check the database before they deploy anything, then deploy its rules', () => {
  for (const [f, sfx] of [['.github/workflows/deploy.yml', ''], ['.github/workflows/preview.yml', ' on staging']]) {
    const y = read(f), chk = y.indexOf('- name: Check the Forbidden Reach database' + sfx), first = y.indexOf('- name: Deploy the referee');
    assert.ok(chk > 0 && first > chk, f + ': the check comes before the first deploy');
    assert.match(y.slice(chk, first), /node scripts\/forbidden-db\.mjs --project "\$PROJECT_ID"/);
    assert.match(y, /npx firebase deploy --only firestore:rules,firestore:indexes --project "\$PROJECT_ID" --non-interactive\n\s+# and the Forbidden Reach's database[\s\S]*?npx firebase deploy --config firebase\.forbidden\.json --only firestore:forbidden --project "\$PROJECT_ID" --non-interactive/, f);
    assert.doesNotMatch(y, /databases create|firestore:databases:create/, f + ': nothing creates a database');
  }
  assert.match(read('scripts/ci-server.mjs'), /cmd: 'node tools\/forbidden-rules\.mjs --check'/, 'and every pull request checks that they are current (preview.yml runs ci-server.mjs)');
});

test('the check: only a database that is there lets the deploy go on, and a missing one says what to create', () => {
  const ok = verdict('edictum-staging', 200, { name: 'projects/edictum-staging/databases/forbidden', locationId: 'eur3', type: 'FIRESTORE_NATIVE' });
  assert.equal(ok.ok, true); assert.match(ok.message, /has the Firestore database forbidden \(eur3\)/); assert.doesNotMatch(ok.message, /note/);
  const odd = verdict('p', 200, { locationId: 'nam5', type: 'DATASTORE_MODE' });
  assert.equal(odd.ok, true); assert.match(odd.message, /note: it is in nam5, not eur3, it is DATASTORE_MODE, not Firestore Native/);
  const missing = verdict('edictum-b30de', 404, { error: { status: 'NOT_FOUND' } });
  assert.equal(missing.ok, false); assert.equal(missing.title, 'The Forbidden Reach database is missing');
  assert.match(missing.message, /^Nothing was deployed: project edictum-b30de has no Firestore database named forbidden/);
  assert.ok(missing.message.includes(howTo('edictum-b30de')));
  assert.match(howTo('x'), /database ID forbidden, location eur3/); assert.match(howTo('x'), /gcloud firestore databases create --database=forbidden --location=eur3 --type=firestore-native --project=x/);
  for (const s of [401, 403]) { const v = verdict('p', s, null); assert.equal(v.ok, false); assert.match(v.message, /datastore\.databases\.getMetadata/); }
  for (const s of [0, 500, 503, 429]) { const v = verdict('p', s, null, 'boom'); assert.equal(v.ok, false); assert.match(v.message, /^Nothing was deployed/); assert.match(v.message, /Re-run this workflow/); }
  assert.equal(LOCATION, 'eur3');
});
