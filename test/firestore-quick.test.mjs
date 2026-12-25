// Two small things that make the game wait on Firestore less (24 December 2026):
//  - the browser remembers a function's answer to its permission check (functions/callable.js);
//  - the packed nation texts are not indexed (firestore.indexes.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';

process.env.GCLOUD_PROJECT ||= 'demo-edictum';
const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
const { onCall, keepPreflight, PREFLIGHT_KEEP } = await import('../functions/callable.js');
/* the copy of Firebase's library the functions import (its other build, for require, has an HttpsError of its own) */
const { HttpsError, onCall: plainOnCall } = await import('../functions/node_modules/firebase-functions/lib/esm/v2/providers/https.mjs');
const express = createRequire(new URL('functions/index.js', root))('express');

const SITE = 'https://edictumgame.com';
/* fn, served as Cloud Run serves it: the body parsed, then the function */
async function served(fn, ask) {
  const app = express(); app.use(express.json()); app.use((req, res) => fn(req, res));
  const srv = http.createServer(app); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  try { return await ask('http://127.0.0.1:' + srv.address().port + '/'); }
  finally { srv.closeAllConnections(); await new Promise(ok => srv.close(ok)); }
}
const preflight = url => fetch(url, { method: 'OPTIONS', headers: { origin: SITE, 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,content-type' } });
const post = (url, data) => fetch(url, { method: 'POST', headers: { origin: SITE, 'content-type': 'application/json' }, body: JSON.stringify({ data }) });

test('the preflight says how long it may be kept, and allows what it allowed before', async () => {
  const handler = () => ({ ok: 1 });
  const seen = async fn => served(fn, async url => { const r = await preflight(url); return { status: r.status, h: Object.fromEntries([...r.headers].filter(([k]) => k.startsWith('access-control') || k === 'vary')) }; });
  const before = await seen(plainOnCall({ region: 'europe-west1' }, handler)), now = await seen(onCall({ region: 'europe-west1' }, handler));
  assert.equal(before.h['access-control-max-age'], undefined, 'Firebase says nothing of it: once it does, functions/callable.js can go');
  assert.equal(now.h['access-control-max-age'], String(PREFLIGHT_KEEP));
  delete now.h['access-control-max-age'];
  assert.deepEqual(now, before);
  assert.equal(now.status, 204);
  assert.equal(now.h['access-control-allow-origin'], SITE);
});

test('a call answers as before, errors too, and carries no max-age', async () => {
  const fn = onCall({ region: 'europe-west1' }, req => { if (req.data.no) throw new HttpsError('failed-precondition', 'No.', { code: 'no' }); return { twice: req.data.n * 2 }; });
  await served(fn, async url => {
    const ok = await post(url, { n: 21 });
    assert.equal(ok.status, 200); assert.deepEqual(await ok.json(), { result: { twice: 42 } });
    assert.equal(ok.headers.get('access-control-max-age'), null);
    assert.equal(ok.headers.get('access-control-allow-origin'), SITE);
    const no = await post(url, { no: 1 });
    assert.equal(no.status, 400); assert.deepEqual((await no.json()).error.details, { code: 'no' });
  });
});

test('Firebase sees the same function: its endpoint, its trigger and run', async () => {
  const opts = { region: 'europe-west1', minInstances: 1, maxInstances: 3, memory: '256MiB' }, handler = req => req.data;
  const plain = plainOnCall(opts, handler), ours = onCall(opts, handler);
  assert.deepEqual(ours.__endpoint, plain.__endpoint);
  assert.deepEqual(ours.__trigger, plain.__trigger);
  assert.equal(await ours.run({ data: 7 }), 7);
  assert.equal(typeof ours.stream, 'function');
  const bare = () => 1; bare.run = 5; assert.equal(keepPreflight(bare).run, 5);
});

test('every callable of the game is made with it', () => {
  const made = [];
  for (const f of readdirSync(new URL('functions/', root)).filter(f => f.endsWith('.js') && f !== 'callable.js')) {
    const src = read('functions/' + f);
    assert.doesNotMatch(src, /import\s*\{[^}]*\bonCall\b[^}]*\}\s*from\s*'firebase-functions/, f + ' takes onCall from ./callable.js');
    for (const m of src.matchAll(/^export const (\w+) = onCall\(/gm)) made.push(m[1]);
  }
  assert.deepEqual(made.sort(), ['accounts', 'adminConsole', 'civic', 'referee']);
});

test('the packed nation texts are not indexed, and nothing looks a nation up by them', () => {
  const over = JSON.parse(read('firestore.indexes.json')).fieldOverrides;
  for (const [c, f] of [['nations', 'j'], ['nations', 'z'], ['nationx', 'j'], ['nationp', 'j']]) {
    const own = over.filter(o => o.collectionGroup === c && o.fieldPath === f);
    assert.equal(own.length, 1, c + '.' + f + ': named once');
    assert.deepEqual(own[0].indexes, [], c + '.' + f + ': not indexed');
  }
  /* what the game does look nations up by stays indexed */
  for (const f of ['reg', 'name', 'cl']) assert.ok(!over.some(o => o.collectionGroup === 'nations' && o.fieldPath === f), 'nations.' + f + ' keeps its index');
  const files = [...readdirSync(new URL('functions/', root)).filter(f => f.endsWith('.js')).map(f => 'functions/' + f), 'src/shim.js',
    ...readdirSync(new URL('game/parts/js/', root)).filter(f => f.endsWith('.js')).map(f => 'game/parts/js/' + f)];
  for (const f of files) assert.doesNotMatch(read(f), /\.(?:where|orderBy)\(\s*['"`][jz]['"`]/, f + ' asks for a nation by its packed text');
});
