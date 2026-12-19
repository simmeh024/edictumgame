// The bundle-size check (scripts/bundle-size.mjs, .github/workflows/size.yml): a pull request that grows a watched file or
// the start-up total by more than the budget in brotli fails, unless it carries the label size-ok (--allow).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compare, startup, startupFiles, measure, logical, regionMap, report, STARTUP, TOTAL } from '../scripts/bundle-size.mjs';

/* a measurement from {name: brotli bytes}; raw is three times brotli and gzip half as much again */
const m = sizes => ({ files: Object.fromEntries(Object.entries(sizes).map(([n, br]) => [n, { raw: br * 3, gz: Math.round(br * 1.5), br }])) });
const BASE = { firebase: 180e3, 'maps.js': 60e3, 'content.js': 900e3, 'game.js': 2730e3, 'shim.js': 40e3, 'app.css': 150e3, 'index.html': 5e3,
  'fr.js': 50e3, 'anthem.js': 30e3, 'perf.js': 12e3, 'fonts/cinzel-latin-wght-normal.woff2': 20e3 };
const row = (c, name) => c.rows.find(r => r.name === name);

test('a watched file that grows over the budget fails, and so does the start-up total it is part of', () => {
  const c = compare(m(BASE), m({ ...BASE, 'game.js': BASE['game.js'] + 25e3 }), { budgetKb: 20 });
  assert.equal(c.pass, false);
  assert.deepEqual(c.over, [TOTAL, 'game.js']);
  assert.equal(row(c, 'game.js').dBr, 25e3);
  assert.equal(row(c, 'game.js').dRaw, 75e3);
  assert.match(report(c), /Over budget \(20 KB brotli\): start-up total \+25\.0 KB, game\.js \+25\.0 KB\. If the growth is wanted, add the label `size-ok`/);
  assert.match(report(c), /\| game\.js \| 2\.73 MB \| 2\.75 MB \| \*\*\+25\.0 KB \(\+0\.9%\), over budget\*\* \| \+75\.0 KB \|/);
});

test('growth within the budget passes; so does exactly the budget', () => {
  const c = compare(m(BASE), m({ ...BASE, 'game.js': BASE['game.js'] + 12e3, 'app.css': BASE['app.css'] + 8e3 }), { budgetKb: 20 });
  assert.equal(c.pass, true); assert.deepEqual(c.over, []);
  assert.equal(row(c, TOTAL).dBr, 20e3, 'the total grew by exactly the budget, which is still within it');
  assert.match(report(c), /^Within budget/m);
  assert.equal(compare(m(BASE), m({ ...BASE, 'game.js': BASE['game.js'] + 12e3 }), { budgetKb: 10 }).pass, false, 'a smaller budget');
});

test('--allow (the label size-ok) passes growth over the budget, still naming it', () => {
  const c = compare(m(BASE), m({ ...BASE, 'content.js': BASE['content.js'] + 100e3 }), { budgetKb: 20, allow: true });
  assert.equal(c.pass, true);
  assert.deepEqual(c.over, [TOTAL, 'content.js']);
  assert.match(report(c), /Allowed: the pull request has the label `size-ok`/);
});

test('shrinking always passes, however much', () => {
  const c = compare(m(BASE), m({ ...BASE, 'game.js': 1e6, 'content.js': 1e5 }), { budgetKb: 0 });
  assert.equal(c.pass, true); assert.deepEqual(c.over, []);
  assert.equal(row(c, 'game.js').dBr, 1e6 - BASE['game.js']);
  assert.match(report(c), /\| game\.js \| 2\.73 MB \| 1\.00 MB \| −1730\.0 KB \(−63\.4%\) \|/);
});

test('files that are not watched never fail the check, however much they grow', () => {
  const c = compare(m(BASE), m({ ...BASE, 'anthem.js': 500e3, 'fr.js': 300e3, 'perf.js': 100e3 }), { budgetKb: 20 });
  assert.equal(c.pass, true);
  assert.equal(row(c, 'anthem.js').status, 'changed');
  assert.equal(row(c, TOTAL).dBr, 0, 'none of them loads before play');
});

test('new and removed files are listed; a new watched file counts as growth', () => {
  const head = { ...BASE, 'atlas.js': 70e3 }; delete head['fr.js'];
  const c = compare(m(BASE), m(head), { budgetKb: 20 });
  assert.equal(row(c, 'atlas.js').status, 'new'); assert.equal(row(c, 'atlas.js').base, null); assert.equal(row(c, 'atlas.js').dBr, 70e3);
  assert.equal(row(c, 'fr.js').status, 'removed'); assert.equal(row(c, 'fr.js').head, null); assert.equal(row(c, 'fr.js').dBr, -50e3);
  assert.equal(c.pass, true, 'neither is watched');
  const text = report(c);
  assert.match(text, /\| atlas\.js \(new\) \| – \| 70\.0 KB \| \+70\.0 KB \|/);
  assert.match(text, /\| fr\.js \(removed\) \| 50\.0 KB \| – \| −50\.0 KB \(−100\.0%\) \|/);
  assert.match(text, /3 other files unchanged\./, 'the unchanged anthem.js, perf.js and font are folded away, the start-up rows are not');
  assert.ok(!/cinzel/.test(text));
  const noMaps = { ...BASE }; delete noMaps['maps.js'];
  const g = compare(m(noMaps), m(BASE), { budgetKb: 20 });
  assert.equal(row(g, 'maps.js').status, 'new');
  assert.deepEqual(g.over, [TOTAL, 'maps.js'], 'a new 60 KB start-up file is 60 KB more to load');
});

test('the start-up total adds up exactly the files loaded before play', () => {
  assert.deepEqual(STARTUP, ['firebase', 'maps.js', 'texts.js', 'game.js', 'shim.js', 'app.css', 'index.html']);
  /* BASE is a build from before 19 December 2026 (content.js, no texts.js): its content.js loaded before play */
  assert.deepEqual(startupFiles(m(BASE)), ['firebase', 'maps.js', 'content.js', 'game.js', 'shim.js', 'app.css', 'index.html']);
  const t = startup(m(BASE));
  const want = startupFiles(m(BASE)).reduce((s, n) => s + BASE[n], 0);
  assert.equal(t.br, want);
  assert.equal(t.raw, want * 3);
  assert.equal(row(compare(m(BASE), m(BASE)), TOTAL).head.br, want);
  assert.ok(compare(m(BASE), m(BASE)).rows.every(r => r.dBr === 0 && r.status === 'same'));
  assert.equal(compare(m(BASE), m(BASE)).rows[0].name, TOTAL, 'the total leads the table');
});

test('a build folder is measured by its names without fingerprints, the SDK as one row, source maps left out', async () => {
  assert.equal(logical('game.9cddfe9146.js'), 'game.js');
  assert.equal(logical('fonts/bebas-neue-latin-400-normal.a7c90c8924.woff2'), 'fonts/bebas-neue-latin-400-normal.woff2');
  assert.equal(logical('anthems/diplomatic-boom-boom.b850b21115.mp3'), 'anthems/diplomatic-boom-boom.mp3');
  assert.equal(logical('push-sw.js'), 'push-sw.js');
  const dir = mkdtempSync(join(tmpdir(), 'bundle-size-'));
  try {
    const put = (p, s) => { mkdirSync(join(dir, p, '..'), { recursive: true }); writeFileSync(join(dir, p), s); };
    const code = 'function edictum(){return "the realm";}\n'.repeat(2000);
    put('index.html', '<!doctype html><title>Edictum</title>');
    put('assets/game.0123456789.js', code);
    put('assets/game.0123456789.js.map', '{}');
    put('assets/fonts/cinzel.abcdefabcd.woff2', Buffer.alloc(3000, 7));
    put('vendor/firebase/12.19.0/firebase-app-compat.js', code);
    put('vendor/firebase/12.19.0/firebase-auth-compat.js', code);
    put('vendor/firebase/12.19.0/firebase-auth-compat.js.map', '{}');
    const got = await measure(dir);
    assert.deepEqual(Object.keys(got.files), ['firebase', 'game.js', 'index.html', 'fonts/cinzel.woff2']);
    const g = got.files['game.js'];
    assert.equal(g.raw, Buffer.byteLength(code));
    assert.ok(g.br < g.gz && g.gz < g.raw / 10, 'repetitive text compresses, brotli best');
    assert.equal(got.files.firebase.raw, 2 * Buffer.byteLength(code), 'both SDK scripts, not their maps');
    assert.equal(got.files.firebase.br, 2 * g.br, 'each compressed on its own, as served');
    assert.deepEqual({ ...got.files['fonts/cinzel.woff2'], path: 0 }, { raw: 3000, gz: 3000, br: 3000, path: 0 }, 'a font is served as it is');
    put('assets/game.fedcba9876.js', code);
    await assert.rejects(measure(dir), /both game\.js/, 'an older build left in the folder is not quietly added up');
    await assert.rejects(measure(join(dir, 'assets')), /is not a build/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the bundled SDK is the firebase row, and the largest region map is maps.js (14 Dec 2026)', async () => {
  assert.ok(regionMap('maps-greywater.js') && regionMap('maps-south-reaches.js'));
  assert.ok(!regionMap('maps-reach.js') && !regionMap('maps.js') && !regionMap('game.js'), 'the Reach, which only a tab in it loads, is a row of its own');
  const dir = mkdtempSync(join(tmpdir(), 'bundle-size-'));
  try {
    const put = (p, s) => { mkdirSync(join(dir, p, '..'), { recursive: true }); writeFileSync(join(dir, p), s); };
    const text = n => Array.from({ length: n }, (_, i) => `x${(i * 7919) % 10007}`).join(',');
    put('index.html', '<!doctype html><title>Edictum</title>');
    put('assets/firebase.0123456789.js', text(3000));
    put('assets/maps-greywater.1111111111.js', text(400));
    put('assets/maps-cloudspine.2222222222.js', text(900));
    put('assets/maps-meridian.3333333333.js', text(200));
    put('assets/maps-reach.4444444444.js', text(5000));
    const got = await measure(dir);
    assert.deepEqual(Object.keys(got.files), ['firebase', 'maps.js', 'index.html', 'maps-reach.js']);
    assert.equal(got.files.firebase.path, 'assets/firebase.0123456789.js');
    assert.equal(got.files['maps.js'].path, 'assets/maps-cloudspine.2222222222.js', 'the largest region, the most one page loads');
    const total = startup(got).br;
    assert.equal(total, got.files.firebase.br + got.files['maps.js'].br + got.files['index.html'].br, 'one region and not the Reach');
    put('vendor/firebase/12.19.0/firebase-app-compat.js', 'x');
    await assert.rejects(measure(dir), /Firebase SDK twice/);
    rmSync(join(dir, 'vendor'), { recursive: true, force: true });
    put('assets/maps.5555555555.js', 'x');
    await assert.rejects(measure(dir), /one per region as well/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the workflow builds both sides without secrets and passes --allow only for the label size-ok', () => {
  const wf = readFileSync(new URL('../.github/workflows/size.yml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.match(wf, /\n {4}types: \[opened, synchronize, reopened, labeled, unlabeled\]\n/);
  assert.match(wf, /\npermissions:\n {2}contents: read\n/);
  assert.ok(!/secrets\./.test(wf), 'a size check needs no secrets, so forks get it too');
  assert.match(wf, /contains\(github\.event\.pull_request\.labels\.\*\.name, 'size-ok'\)/);
  assert.match(wf, /--budget-kb "\$BUDGET_KB"/);
  assert.match(wf, /vars\.SIZE_BUDGET_KB \|\| '20'/);
  const fx = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts['test:fx'];
  assert.ok(fx.split(' ').includes('test/bundle-size.test.mjs'), 'this test runs with test:fx');
});

/* ── the ceilings (scripts/load-budget.json, #784): the most a file may weigh after the pull request ── */
test('a file past its ceiling fails, however little it grew, and size-ok does not lift it', () => {
  const ceilings = { 'game.js': 2740, [TOTAL]: 99999 };
  const c = compare(m(BASE), m({ ...BASE, 'game.js': 2741e3 }), { ceilings });
  assert.deepEqual(c.over, [], 'well within the growth budget');
  assert.deepEqual(c.past, ['game.js']);
  assert.equal(c.pass, false);
  assert.equal(compare(m(BASE), m({ ...BASE, 'game.js': 2741e3 }), { ceilings, allow: true }).pass, false, 'the label size-ok does not lift a ceiling');
  const text = report(c);
  assert.match(text, /Past its ceiling: game\.js 2\.74 MB \(ceiling 2\.74 MB\)\. The label `size-ok` does not lift a ceiling/);
  assert.match(text, /\| game\.js \| 2\.73 MB \| 2\.74 MB \| \*\*\+11\.0 KB \(\+0\.4%\), past its ceiling of 2\.74 MB\*\* \|/);
  assert.equal(compare(m(BASE), m({ ...BASE, 'game.js': 2740e3 }), { ceilings }).pass, true, 'exactly the ceiling is still under it');
});

test('under the ceilings the report says how much room is left; a file already past one passes while it does not grow', () => {
  const ok = compare(m(BASE), m({ ...BASE, 'game.js': 2735e3 }), { ceilings: { 'game.js': 3000, [TOTAL]: 4800 } });
  assert.equal(ok.pass, true); assert.deepEqual(ok.past, []);
  assert.match(report(ok), /Under the ceilings: start-up total 4\.07 MB of 4\.80 MB, game\.js 2\.73 MB of 3\.00 MB\./);
  const tight = { ceilings: { 'game.js': 2000 } };
  assert.equal(compare(m(BASE), m(BASE), tight).pass, true, 'an unchanged file over its ceiling does not fail every pull request');
  assert.equal(compare(m(BASE), m({ ...BASE, 'game.js': 2700e3 }), tight).pass, true, 'nor one that shrinks');
  assert.equal(compare(m(BASE), m({ ...BASE, 'game.js': 2731e3 }), tight).pass, false, 'but it may not grow');
  assert.ok(!/ceiling/i.test(report(compare(m(BASE), m(BASE)))), 'without ceilings the report is as before');
});

test('the budget file sets the ceilings the workflow passes, for game.js and the start-up total', () => {
  const b = JSON.parse(readFileSync(new URL('../scripts/load-budget.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(b.ceilingsKb), ['game.js', TOTAL]);
  for (const v of Object.values(b.ceilingsKb)) assert.ok(Number.isFinite(v) && v > 0);
  const wf = readFileSync(new URL('../.github/workflows/size.yml', import.meta.url), 'utf8');
  assert.match(wf, /--ceilings scripts\/load-budget\.json \$allow/);
});

test('since 19 December 2026 the edicts’ text loads once the game runs: content.js leaves the start-up total, texts.js joins it', () => {
  const NEW = { ...BASE, 'texts.js': 14e3, 'content.js': 1090e3, 'story-ws.js': 197e3 };
  assert.deepEqual(startupFiles(m(NEW)), STARTUP);
  const want = STARTUP.reduce((s, n) => s + NEW[n], 0);
  assert.equal(startup(m(NEW)).br, want);
  /* a pull request that makes the change compares like for like: the base's content.js was start-up */
  const c = compare(m(BASE), m(NEW), { budgetKb: 20 });
  const was = startupFiles(m(BASE)).reduce((s, n) => s + BASE[n], 0);
  assert.equal(row(c, TOTAL).dBr, want - was);
  assert.ok(row(c, TOTAL).dBr < -800e3);
  assert.ok(row(c, 'content.js').watched, 'every player still downloads it soon after play starts');
});
