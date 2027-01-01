// The go-live switch (docs/forbidden-reach.md › 15; part 0, PR 15; #777), without the emulators:
//   - no part is ready and none has a go-live step, so this pull request turns nothing on;
//   - the go-live ops are the admin portal's, after the console's admin check, and not ops of the update (not gated);
//   - the rules: what the parts chosen and the time may be, the queue, and what a press's digest covers;
//   - the clock runs the presses that fall due, and a failure there stops neither of its other clocks;
//   - the portal's section: the parts still dark, the dry run's verdict, one press button only when it can go live, a
//     time typed in the portal's own zone, and the presses with a cancel for one that waits;
//   - turning a part back (#778): its 48 hours from going live, what its confirmation must match, the code that never
//     deletes, and the section's live parts, with Turn back… disabled once the server says the 48 hours are over;
//   - the rollback export (#779): made before any switch goes on and nothing goes live without it, deleted by the clock
//     after 48 hours, closed to every client; what a restore's confirmation must match; a restore never founds or brings
//     back a deleted nation; and the section's exports, with Restore… only once the part is turned back, a dry run, and
//     RESTORE typed before it goes.
// What a press does to the databases (the dry run writes nothing, a press runs once, a time fires once, a cancellation
// and a failure) is in test/ca-golive-admin.test.mjs, on the emulators.
//   node --test test/ca-golive.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as SV from '../functions/ca-gate.js';
import * as C from '../functions/ca-golive.js';
import * as X from '../functions/ca-export.js';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = gameSource(), KEYS = Object.keys(SV.CA_PARTS);
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, 'the game has ' + a); return src.slice(i, j); };

test('no part is ready, and only ca1 has a step (Muster Day, #807): this turns nothing on', () => {
  assert.deepEqual(Object.keys(C.CA_GOLIVE), KEYS, 'one entry a part, in the gate’s order');
  for (const k of KEYS) {
    assert.equal(C.CA_GOLIVE[k].ready, false, k + ' is not ready');
    assert.deepEqual(C.CA_GOLIVE[k].steps.map(s => s.id), k === 'ca1' ? ['muster', 'buildings', 'npcs', 'pause'] : [], k + '’s steps');
    assert.deepEqual([...C.CA_GOLIVE[k].back], [], k + ' has no turn-back step yet');
    assert.ok(Object.isFrozen(C.CA_GOLIVE[k]) && Object.isFrozen(C.CA_GOLIVE[k].steps) && Object.isFrozen(C.CA_GOLIVE[k].back));
  }
  assert.ok(Object.isFrozen(C.CA_GOLIVE));
});

test('the go-live ops are the admin portal’s: after the admin check, and never gated', () => {
  for (const op of C.CA_GO_OPS) for (const k of KEYS) assert.ok(!SV.CA_OPS[k].includes(op), op + ' is not an op of the update');
  assert.deepEqual([...C.CA_GO_OPS], ['caGoDry', 'caGoPress', 'caGoList', 'caGoCancel', 'caBackDry', 'caBack', 'caRestoreDry', 'caRestore']);
  const gl = read('functions/ca-golive.js');
  assert.match(gl, /if \(data\.op === 'caBackDry'\) return caBackDry\(db, data\);/);
  assert.match(gl, /return data\.op === 'caBack' \? caBack\(db, actor, name, data\) : caGoPress\(db, actor, name, data\);/);
  assert.match(gl, /if \(data\.op === 'caRestoreDry'\) return caRestoreDry\(db, data\);/);
  assert.match(gl, /if \(data\.op === 'caRestore'\) return caRestore\(db, actor, name, data\);/);
  const admin = read('functions/admin.js');
  assert.match(admin, /import \{ caGoAdmin, CA_GO_OPS \} from '\.\/ca-golive\.js';/);
  const at = admin.indexOf('if (CA_GO_OPS.includes(d.op)) return caGoAdmin(actor, d);');
  assert.ok(at > 0, 'dispatched');
  assert.ok(at > admin.indexOf("throw new HttpsError('permission-denied', 'Only Edictum admins can use the console.');"), 'after the admin check');
  assert.ok(at > admin.indexOf("throw new HttpsError('permission-denied', 'The moderator preview is read-only.');"), 'and out of the moderator preview');
  /* always the real world's database, whoever calls */
  assert.match(read('functions/ca-golive.js'), /export async function caGoAdmin\(actor, data\) \{\n {2}const db = defaultDb\(\);/);
  /* no client reads or writes the presses: no rule names them, in either database */
  for (const f of ['firestore.rules', 'firestore.forbidden.rules']) assert.doesNotMatch(read(f), /caGoLive|caExport|caxRows/, f);
});

test('the parts chosen: known, each once, in the gate’s order', () => {
  assert.deepEqual(C.caGoParts(['pa1', 'ca1']), ['ca1', 'pa1']);
  assert.deepEqual(C.caGoParts(KEYS.slice().reverse()), KEYS);
  for (const v of [undefined, null, [], 'ca1', ['ca9'], ['ca1', 'ca1'], [1], ['__proto__'], ['toString']])
    assert.throws(() => C.caGoParts(v), e => /ca_part/.test(e.details?.code), JSON.stringify(v));
});

test('the time: now, or a minute to thirty days ahead', () => {
  const now = Date.UTC(2027, 1, 20, 12);
  for (const v of [undefined, null, 0]) assert.equal(C.caGoWhen(v, now), 0);
  assert.equal(C.caGoWhen(now + 60e3, now), now + 60e3);
  assert.equal(C.caGoWhen(now + 30 * 864e5, now), now + 30 * 864e5);
  assert.equal(C.caGoWhen(now + 90061.7, now), now + 90061);
  for (const v of [now, now + 59e3, now - 1, now + 30 * 864e5 + 1, NaN, Infinity, 'soon', {}, -5])
    assert.throws(() => C.caGoWhen(v, now), e => e.details?.code === 'ca_when', String(v));
});

test('the queue: well-formed entries only, earliest first', () => {
  assert.deepEqual(C.caGoQueue(null), []);
  assert.deepEqual(C.caGoQueue({ q: 'x' }), []);
  assert.deepEqual(C.caGoQueue({ q: [{ id: 'b', at: 20, parts: ['ca2', 'nope'] }, null, { id: '', at: 1, parts: [] }, { id: 'a', at: 10, parts: ['ca1'] }, { id: 'c', at: 'x', parts: [] }] }),
    [{ id: 'a', at: 10, parts: ['ca1'] }, { id: 'b', at: 20, parts: ['ca2'] }]);
});

test('the digest covers what the admin read, not the nation counts', () => {
  const D = (o = {}) => ({ parts: ['ca1'], plan: [{ part: 'ca1', on: false, ready: true, pending: '', steps: [{ id: 's', ok: true }], ...o }], nations: { total: 5 } });
  const a = C.caGoDigest(D());
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.equal(C.caGoDigest({ ...D(), nations: { total: 999 } }), a, 'nations come and go every few minutes');
  for (const o of [{ on: true }, { ready: false }, { pending: 'g1' }, { steps: [{ id: 's', ok: false }] }, { steps: [] }, { part: 'ca2' }, { backBusy: 'b' + '1'.repeat(19) }, { lastBack: 'b' + '2'.repeat(19) }])
    assert.notEqual(C.caGoDigest(D(o)), a, JSON.stringify(o));
  assert.ok(C.CA_GO_SAME >= 5e3 && C.CA_GO_SAME <= 60e3, 'a double click is one press, a press made again later a new one');
  assert.ok(C.CA_GO_STALE >= 10 * 60e3);
});

test('the clock runs what falls due, and its failure stops no other clock', () => {
  const clock = read('functions/haalesh-exile-clock.js');
  assert.match(clock, /import \{caGoClock\} from '\.\/ca-golive\.js';/);
  assert.match(clock, /const live=caGoClock\(\{now:at\}\)\.catch\(err=>/, 'at the minute the scheduler meant, never throwing');
  assert.match(clock, /Promise\.all\(\[runExileTimer\(db,\{settle:settleAssemblyRegion\}\),runGreywaterTide\(db\),reach,live,syms\]\)/);
  /* the votes on regions' symbols (docs/region-symbols.md) ride on it too, and their failure stops nothing either */
  assert.match(clock, /syms=symTick\([^\n]*\)\.catch\(err=>/);
  /* the queue and the rollback exports still kept (#779) are read each minute, in one trip, and they are the real world's */
  assert.match(read('functions/ca-golive.js'), /export async function caGoClock\(\{ db = defaultDb\(\), now = Date\.now\(\), plans = CA_GOLIVE \} = \{\}\) \{\n {2}const \[nx, xl\] = await db\.getAll\(db\.doc\(CA_GO_NEXT\), db\.doc\(CA_X_LIVE\)\);/);
});

test('the builder’s guide is written', () => {
  const s = read('functions/ca-golive.js'), d = read('docs/forbidden-reach.md');
  assert.match(s, /How a part registers its go-live/);
  assert.match(d, /### How a part registers its go-live/);
  assert.match(d, /ready: true/);
  /* and what turning it back does (#778) */
  assert.match(s, /add what turning it back must do to `back`/);
  assert.match(d, /turn-back steps/);
  assert.match(d, /#778, turning a switch back within 48 hours \(built\)/);
  /* and the rollback export (#779) */
  assert.match(d, /#779, the rollback export \(built\)/);
  /* and the Reach afterwards (#780) */
  assert.match(s, /The Forbidden Reach stays open after a part goes live \(PR 18, #780; functions\/fr-reset\.js\)/);
  assert.match(d, /#780, the Reach stays open \(built\)/);
});

/* ── turning a part back (#778) ── */
test('turning back: 48 hours from going live, and the last turn-back read from the switches', () => {
  assert.equal(C.CA_BACK_WINDOW, 48 * 3600e3);
  assert.equal(C.caBackPart('pa1'), 'pa1');
  for (const v of [undefined, '', 'ca9', ['ca1'], '__proto__', 'toString'])
    assert.throws(() => C.caBackPart(v), e => /ca_part/.test(e.details?.code), JSON.stringify(v));
  const t = Date.UTC(2027, 1, 28, 18), id = 'b' + '0'.repeat(19);
  assert.deepEqual(C.caBackFacts({ parts: { ca1: true }, since: { ca1: t }, back: { ca1: id } }, 'ca1'), { since: t, until: t + 48 * 3600e3, last: id });
  assert.deepEqual(C.caBackFacts({ since: { ca1: 'soon' }, back: { ca1: 'g' + '0'.repeat(19) } }, 'ca1'), { since: 0, until: 0, last: '' },
    'a time that is no number is none, and a press is not a turn-back');
  assert.deepEqual(C.caBackFacts(null, 'ca1'), { since: 0, until: 0, last: '' });
  assert.deepEqual(C.caBackFacts({ since: { ca2: t }, back: { ca2: id } }, 'ca1'), { since: 0, until: 0, last: '' }, 'each part its own');
});

test('the turn-back’s digest covers what the admin read, not the nation counts or the minutes left', () => {
  const D = (o = {}) => ({ part: 'ca1', on: true, since: 5, mode: 'back', last: null, pending: '', steps: [{ id: 's', ok: true }], nations: { total: 5 }, left: 100, at: 1, ...o });
  const a = C.caBackDigest(D());
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.equal(C.caBackDigest(D({ nations: { total: 999 }, left: 3, at: 9 })), a);
  for (const o of [{ part: 'ca2' }, { on: false }, { since: 6 }, { mode: 'again' }, { last: { id: 'b1', state: 'failed' } }, { pending: 'g1' }, { steps: [{ id: 's', ok: false }] }, { steps: [] }])
    assert.notEqual(C.caBackDigest(D(o)), a, JSON.stringify(o));
});

test('turning back deletes nothing, and turns the switch off before its steps run', () => {
  const s = read('functions/ca-golive.js');
  const i = s.indexOf('/* ───────── Turning a switch back (part 0, PR 15b'), j = s.indexOf('/* the presses, newest first', i);
  assert.ok(i > 0 && j > i);
  const back = s.slice(i, j);
  assert.doesNotMatch(back, /(?<!FieldValue)\.delete\(\)|recursiveDelete|listDocuments|\.remove\(/, 'nothing is deleted: the gate sets it aside');
  /* off, recorded and logged in one transaction; the steps after it */
  const tx = back.indexOf("tx.set(swRef, { parts: { [part]: false }, off: { [part]: now }, back: { [part]: id }, t: now }, { merge: true });");
  assert.ok(tx > 0 && back.indexOf('tx.create(ref, rec);') > tx && back.indexOf("action: 'ca_part_off'") > tx);
  assert.ok(back.indexOf('return { id, ...(await caBackRun(db, actor, id, rec, { now, plans })) };') > tx, 'its steps after the switch is off');
  /* and it is refused after the 48 hours inside that transaction too, not only in the dry run */
  assert.match(back, /if \(now > f\.until\) throw refuse\(`\$\{part\}’s 48 hours ended at \$\{utc\(f\.until\)\}\. It can no longer be turned back here\.`, 'ca_back_late'\);/);
});

/* ── the rollback export (#779) ── */
test('the rollback export: a nation’s five documents, kept 48 hours, restored only with RESTORE typed', () => {
  assert.equal(X.CA_X_KEEP, 48 * 3600e3);
  assert.deepEqual([...X.CA_X_DOCS], ['nations', 'nationx', 'nationp', 'space', 'summaries'], 'the record first, then what a save writes beside it (functions/civic.js serverSave)');
  assert.ok(Object.isFrozen(X.CA_X_DOCS));
  assert.equal(X.CA_X_WORD, 'RESTORE');
  assert.equal(X.caRowId('u1', 'nationx'), 'u1~nationx');
  const id = 'g' + 'a'.repeat(19);
  assert.equal(X.caExportId(id), id);
  for (const v of [undefined, '', 'b' + 'a'.repeat(19), 'g' + 'a'.repeat(18), '_live', 'g' + 'A'.repeat(19)]) assert.throws(() => X.caExportId(v), e => e.details.code === 'ca_export', String(v));
  /* the clock deletes each in the minute its 48 hours are over, to the millisecond */
  const live = { x: { [id]: 5000, ['g' + 'b'.repeat(19)]: 9000, junk: 1, ['g' + 'c'.repeat(19)]: 'soon' } };
  assert.deepEqual(X.caExportsDue(live, 4999), []);
  assert.deepEqual(X.caExportsDue(live, 5000), [id]);
  assert.deepEqual(X.caExportsDue(live, 9000), [id, 'g' + 'b'.repeat(19)]);
  assert.deepEqual(X.caExportsDue(null, 9000), []);
});

test('what a restore’s confirmation would do, and what it must match', () => {
  const now = 10 * 3600e3, ready = { state: 'ready' };
  assert.equal(X.caRestoreMode(ready, now), 'restore');
  assert.equal(X.caRestoreMode({ state: 'making' }, now), '');
  assert.equal(X.caRestoreMode({ state: 'failed' }, now), '');
  assert.equal(X.caRestoreMode({ ...ready, restore: { state: 'done' } }, now), '');
  assert.equal(X.caRestoreMode({ ...ready, restore: { state: 'failed' } }, now), 'again');
  assert.equal(X.caRestoreMode({ ...ready, restore: { state: 'running', runAt: now - C.CA_GO_STALE } }, now), '', 'running: wait');
  assert.equal(X.caRestoreMode({ ...ready, restore: { state: 'running', runAt: now - C.CA_GO_STALE - 1 } }, now), 'again', 'stopped half-way');
  const d = { id: 'g' + 'a'.repeat(19), mode: 'restore', state: 'ready', restore: null, parts: ['ca1'], on: { ca1: false }, pending: [''], backBusy: [''], done: 0,
    at: 1, left: 9, back: 300, gone: 2, fresh: 5, paid: 3, n: 302 };
  const base = X.caRestoreDigest(d);
  /* the counts move as players play and pay: not in it */
  assert.equal(X.caRestoreDigest({ ...d, at: 2, left: 1, back: 299, gone: 3, fresh: 9, paid: 4 }), base);
  for (const o of [{ mode: 'again' }, { on: { ca1: true } }, { pending: ['g' + 'b'.repeat(19)] }, { backBusy: ['b' + 'c'.repeat(19)] }, { done: 4 }, { restore: { state: 'failed', tries: 1 } }, { id: 'g' + 'd'.repeat(19) }])
    assert.notEqual(X.caRestoreDigest({ ...d, ...o }), base, JSON.stringify(o));
});

test('the export is made before any switch goes on, and nothing goes live without it', () => {
  const s = read('functions/ca-golive.js');
  const run = s.slice(s.indexOf('export async function caGoRun('), s.indexOf('/* the clock (functions/haalesh-exile-clock.js)'));
  const xi = run.indexOf('try { x = await xport(db, id, p, { now }); }'), on = run.indexOf('await db.doc(CA_DOC).set({ parts: { [part]: true }');
  assert.ok(xi > 0 && on > xi, 'the export first, then the switches');
  assert.ok(run.indexOf('for (const s of P.steps)') > xi, 'and before the go-live steps, which may change the nations');
  assert.match(run, /catch \(e\) \{ error = `The rollback export failed \(\$\{text\(String\(e && e\.message \|\| e\), 300\)\}\), so nothing went live\.`;/);
  assert.match(run, /for \(const part of error \? \[\] : caGoParts\(p\.parts\)\) \{/, 'a failed export: no part goes live');
  assert.match(run, /if \(todo\.length && todo\.every\(k => plans\[k\] && plans\[k\]\.ready === true\)\)/, 'none when there is nothing to put live');
  /* the clock: the queue and the exports still kept, in one trip, and each export due deleted */
  const clock = s.slice(s.indexOf('export async function caGoClock('), s.indexOf('/* a press set for a time, cancelled'));
  assert.match(clock, /const \[nx, xl\] = await db\.getAll\(db\.doc\(CA_GO_NEXT\), db\.doc\(CA_X_LIVE\)\);/);
  assert.match(clock, /for \(const id of caExportsDue\(xl\.exists \? xl\.data\(\) : null, now\)\)/);
  /* the export's code never writes the switches */
  const x = read('functions/ca-export.js');
  assert.doesNotMatch(x, /\.(set|update|create)\(db\.doc\(CA_DOC\)|doc\(CA_DOC\)\)?\.(set|update)/, 'the restore leaves the switches alone: a part is turned back first');
  /* a TTL as the backstop, and the copies' contents not indexed */
  const ix = JSON.parse(read('firestore.indexes.json')).fieldOverrides;
  for (const [g, f] of [['caExport', 'exp'], ['caxRows', 'exp']]) assert.ok(ix.some(o => o.collectionGroup === g && o.fieldPath === f && o.ttl === true), g + '.' + f + ' TTL');
  assert.ok(ix.some(o => o.collectionGroup === 'caxRows' && o.fieldPath === 'd' && Array.isArray(o.indexes) && !o.indexes.length));
});

test('a restore puts back each nation in a transaction of its own, never founds one, and leaves a deleted one deleted', () => {
  const x = read('functions/ca-export.js');
  const one = x.slice(x.indexOf('async function restoreOne('), x.indexOf('/* the confirmation:'));
  const gone = one.indexOf("if (!cur5[0].exists) { tx.update(kept[0].ref, { r: t, gone: true }); return 'gone'; }");
  assert.ok(gone > 0 && one.indexOf('tx.set(') > gone, 'a nation deleted since is not written back');
  assert.match(one, /rev: \(Number\(cur\.rev\) \|\| 0\) \+ 1, ts: FieldValue\.serverTimestamp\(\)/, 'one revision past the one it holds now');
  assert.match(one, /if \(kept\[0\]\.get\('r'\)\) return 'done';/, 'run again, a nation already put back is left alone');
  /* the purchases since, from the billing records, which it never writes */
  assert.match(x, /const \{ shopResettle \} = await import\('\.\/shop\.js'\);/);
  assert.deepEqual(x.match(/doc\('(shop|finery)[A-Za-z]*\//g), ["doc('shopTx/"], 'one billing record named, and only read');
  assert.match(x, /db\.getAll\(\.\.\.txns\.slice\(i, i \+ 100\)\.map\(t => db\.doc\('shopTx\/' \+ t\)\), \{ fieldMask: \['uid', 'payer'\] \}\)/);
  assert.match(read('functions/shop.js'), /export async function shopResettle\(uid\) \{\n {2}return settle\(await settings\(false\), uid\);\n\}/);
  /* the 48 hours checked again inside the confirmation's own transaction */
  assert.match(x, /if \(now > \(\+X\.until \|\| 0\)\) throw refuse\(`Its 48 hours ended \$\{utc\(\+X\.until \|\| 0\)\}: it can no longer be restored\.`, 'ca_restore_late'\);/);
  assert.match(x, /if \(text\(data && data\.word, 20\) !== CA_X_WORD\) throw bad/);
});

/* ── the portal's section ── */
const PART = cut('/* ───────── The go-live switch (docs/forbidden-reach.md › 15', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cag=");
function page(o = {}) {
  const live = { ...Object.fromEntries(KEYS.map(k => [k, false])), ...(o.on || {}) }, calls = [], timers = [], heard = {};
  const c = vm.createContext({
    CA_PARTS: SV.CA_PARTS, caHas: (x, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(x, k), caLive: () => live,
    S: { isOwner: o.owner !== false, view: 'admin-forbidden' }, ADMTZ: { z: o.zone ?? 'America/Mexico_City' },
    admTzName: z => z || 'device', admTzDevice: () => 'Europe/Amsterdam',
    esc: s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]),
    adminTime: t => 'T' + t, fmt0: n => String(n), regName: r => r.toUpperCase(), render() {}, toast() {},
    adminRequest: async d => { calls.push(d); return o.answer ? o.answer(d) : {}; }, setTimeout: f => timers.push(f),
    document: { addEventListener: (k, f) => { heard[k] = f; }, getElementById: () => null },
    window: {}, caAdmSection: () => '<section>switches</section>', go: () => {}, Date, Intl, Math, Number, Object, Array, Set, Map, String, JSON
  });
  vm.runInContext(PART.replace(/^const /gm, 'var ') + '\nthis.X={CAG,cagSection,cagZoneMs,cagZoneInput,cagOffset,cagDryView,cagPressRow,cagLiveView,cagBackView,cagExportsView,cagRestoreView};', c);
  return { c, X: c.X, calls, timers, heard };
}
const dryOf = (o = {}) => ({ at: 1, parts: ['ca1'], ok: true, problems: [], digest: 'abc', server: { build: 'b1' },
  nations: { total: 12, npcs: 150, regions: { meridian: 7, greywater: 5 } },
  plan: [{ part: 'ca1', label: SV.CA_PARTS.ca1, on: false, ready: true, pending: '', steps: [] }], ...o });

test('the section: the parts still dark, and a dry run only for parts chosen', () => {
  const { c, X, timers } = page();
  let h = X.cagSection();
  assert.match(h, /<h2 class="h2" id="cag-h">Put a part live<\/h2>/);
  assert.match(h, /Fetching the presses/);
  assert.equal(timers.length, 1, 'the presses are fetched');
  assert.equal((h.match(/data-cag="pick"/g) || []).length, KEYS.length, 'every part is dark');
  assert.match(h, /data-act="cag-dry" disabled/, 'nothing chosen, nothing to run');
  assert.doesNotMatch(h, /data-ca="/, 'the admin’s section is not itself a marker');
  X.CAG.list = { at: 5, presses: [] };
  X.CAG.sel = ['ca1'];
  h = X.cagSection();
  assert.match(h, /No part has been pressed yet/);
  assert.match(h, /<button type="button" class="btn ghost" data-act="cag-dry">Dry run · 1 part<\/button>/);
  assert.match(h, /value="ca1" checked/);
  assert.doesNotMatch(h, /data-act="cag-press"/, 'no press before a dry run');
  /* a part already on is not offered; a part with a press waiting cannot be chosen again */
  const p2 = page({ on: { ca2: true } });
  p2.X.CAG.list = { at: 5, presses: [{ id: 'g' + '1'.repeat(19), parts: ['ca3'], state: 'scheduled', at: 99, t: 1 }] };
  h = p2.X.cagSection();
  assert.doesNotMatch(h, /value="ca2"/);
  assert.match(h, /value="ca3" disabled> <code>ca3<\/code>[^<]*<span class="hint">· waiting: goes live T99/);
  /* the whole of it is the admin’s */
  assert.equal(page({ owner: false }).X.cagSection(), '');
  void c;
});

test('the dry run: a part not ready cannot be pressed, a ready one has one button', () => {
  const { X } = page();
  X.CAG.list = { at: 5, presses: [] };
  X.CAG.dry = dryOf({ ok: false, problems: ['ca1 is not ready: its go-live pull request has not marked it ready yet.'], plan: [{ part: 'ca1', label: 'x', on: false, ready: false, pending: '', steps: [] }] });
  let h = X.cagSection();
  assert.match(h, /Nothing was changed/);
  assert.match(h, /<b>12<\/b> nations in the 2 real regions, and 150 computer nations/);
  assert.match(h, /MERIDIAN: 7/);
  assert.match(h, /Server build <code>b1<\/code>/);
  assert.match(h, /class="cag-no">Not ready/);
  assert.match(h, /These parts cannot go live/);
  assert.doesNotMatch(h, /data-act="cag-press"|data-cag="when"/, 'no press, no time');
  X.CAG.dry = dryOf({ plan: [{ part: 'ca1', label: 'x', on: false, ready: true, pending: '', steps: [{ id: 'm', label: 'Muster Day', ok: true, lines: ['331 nations would be mustered'] }] }] });
  h = X.cagSection();
  assert.match(h, /class="cag-ok"><b>Muster Day<\/b>: 331 nations would be mustered/);
  assert.match(h, /Then its switch turns on/);
  assert.equal((h.match(/data-act="cag-press"/g) || []).length, 1, 'one press');
  assert.match(h, /id="cag-press" data-act="cag-press">Put ca1 live now</);
  /* at a time: the button names it, in the portal's zone and in UTC, and waits for one */
  X.CAG.when = 'at'; X.CAG.at = '';
  h = X.cagSection();
  assert.match(h, /type="datetime-local" id="cag-at"/);
  assert.match(h, /Time, America\/Mexico_City/);
  assert.match(h, /data-act="cag-press" disabled>Choose a time for ca1</);
  X.CAG.at = '2027-02-28T12:00';
  h = X.cagSection();
  const t = Date.UTC(2027, 1, 28, 18);
  assert.match(h, new RegExp(`data-act="cag-press">Set ca1 to go live at T${t} \\(2027-02-28 18:00 UTC\\)<`));
  assert.match(h, /id="cag-at-utc" aria-live="polite">2027-02-28 18:00 UTC</);
});

test('a time is typed in the portal’s own zone, whatever the device’s clock', () => {
  const { X } = page();
  assert.equal(X.cagZoneMs('2027-02-28T12:00', 'America/Mexico_City'), Date.UTC(2027, 1, 28, 18), 'noon in Mexico City is 18:00 UTC');
  assert.equal(X.cagZoneMs('2027-02-28T12:00', 'Europe/Amsterdam'), Date.UTC(2027, 1, 28, 11));
  assert.equal(X.cagZoneMs('2027-02-28T12:00', 'UTC'), Date.UTC(2027, 1, 28, 12));
  assert.equal(X.cagZoneMs('2027-03-28T03:30', 'Europe/Amsterdam'), Date.UTC(2027, 2, 28, 1, 30), 'the morning the clocks go forward');
  assert.equal(X.cagZoneMs('2027-07-04T09:15', 'Europe/Amsterdam'), Date.UTC(2027, 6, 4, 7, 15), 'summer time');
  assert.equal(X.cagZoneMs('2027-02-28T12:00', ''), new Date('2027-02-28T12:00').getTime(), 'no choice: the device’s clock');
  for (const v of ['', 'soon', '2027-02-28', '2027-02-28 12:00']) assert.ok(Number.isNaN(X.cagZoneMs(v, 'UTC')), v);
  for (const z of ['America/Mexico_City', 'Europe/Amsterdam', 'UTC', ''])
    assert.equal(X.cagZoneInput(X.cagZoneMs('2027-02-28T12:00', z), z), '2027-02-28T12:00', 'and back: ' + z);
});

test('the presses: a cancel for one that waits, and the words for each state', () => {
  const { X } = page(), id = 'g' + 'a'.repeat(19);
  let r = X.cagPressRow({ id, parts: ['ca1'], state: 'scheduled', at: Date.UTC(2027, 1, 28, 18), t: 1, byName: 'Zatra' });
  assert.match(r, /<b>Waiting<\/b>/);
  assert.match(r, /2027-02-28 18:00 UTC/);
  assert.match(r, /data-act="cag-ask" data-id="gaaaaaaaaaaaaaaaaaaa">Cancel…/);
  assert.match(r, /Zatra/);
  X.CAG.ask = id;
  r = X.cagPressRow({ id, parts: ['ca1'], state: 'scheduled', at: 9, t: 1 });
  assert.match(r, /data-act="cag-cancel" data-id="gaaaaaaaaaaaaaaaaaaa">Cancel this press</);
  X.CAG.ask = '';
  r = X.cagPressRow({ id, parts: ['ca1', 'pa1'], state: 'done', now: true, doneAt: 7, t: 1, results: [{ part: 'ca1', on: true }, { part: 'pa1', already: true }] });
  assert.match(r, /At once/);
  assert.match(r, /<b>Live<\/b> T7/);
  assert.match(r, /turned on: ca1/);
  assert.match(r, /already on: pa1/);
  assert.doesNotMatch(r, /data-act=/, 'nothing to undo in the presses: a part is turned back under Live in the real regions');
  assert.match(X.cagPressRow({ id, parts: ['ca1'], state: 'failed', error: 'ca1: a go-live step failed', t: 1 }), /<b>Failed<\/b><br><span class="err">ca1: a go-live step failed/);
  assert.match(X.cagPressRow({ id, parts: ['ca1'], state: 'cancelled', cancelledAt: 3, t: 1 }), /<b>Cancelled<\/b> T3/);
  /* stale by the server's clock (caGoList), never the page's */
  assert.match(X.cagPressRow({ id, parts: ['ca1'], state: 'running', runAt: 5, stale: true, t: 1 }), /Stopped\? Mark it…/);
  assert.doesNotMatch(X.cagPressRow({ id, parts: ['ca1'], state: 'running', runAt: 5, stale: false, t: 1 }), /data-act=/);
  assert.doesNotMatch(PART, /Date\.now\(\)\s*-|-\s*Date\.now\(\)|[<>]=?\s*Date\.now\(\)|Date\.now\(\)\s*[<>]/, 'no timer of its own on the page');
});

test('live in the real regions: Turn back… for 48 hours, and the server says when they are over', () => {
  const { X } = page({ on: { ca1: true, pa1: true } });
  X.CAG.list = { at: 5, presses: [], live: [], again: [] };
  let h = X.cagSection();
  assert.match(h, /<h3 class="h3" id="cag-live-h">Live in the real regions<\/h3>/);
  assert.match(h, /id="cag-none-live">No part is live in the real regions/);
  const since = Date.UTC(2027, 1, 28, 18), until = since + 48 * 3600e3;
  X.CAG.list = { at: 5, presses: [], again: [], live: [
    { part: 'ca1', since, until, open: true, left: (25 * 60 + 7) * 60e3 },
    { part: 'pa1', since: since - 50 * 3600e3, until: since - 2 * 3600e3, open: false, left: 0 }] };
  h = X.cagSection();
  assert.match(h, /data-cag-live="ca1"><td><code>ca1<\/code> Citadel Ares R1/);
  assert.match(h, new RegExp(`T${until} \\(2027-03-02 18:00 UTC\\)<br><span class="hint">25 h 7 min left`));
  assert.match(h, /data-act="cag-bk-dry" data-id="ca1">Turn back…<\/button>/, 'within its 48 hours the button works');
  assert.match(h, /data-act="cag-bk-dry" data-id="pa1" disabled>Turn back…<\/button><br><span class="hint">Its 48 hours are over\./, 'after them it is disabled');
  /* a turn-back whose own steps did not finish: run again, or wait while they run */
  X.CAG.list = { at: 5, presses: [], live: [], again: [{ part: 'ca2', id: 'b' + '2'.repeat(19), state: 'failed', can: true }, { part: 'ca3', id: 'b' + '3'.repeat(19), state: 'running', can: false }] };
  h = X.cagSection();
  assert.match(h, /<code>ca2<\/code> was turned back, and its own turn-back steps failed\.\s*<button type="button" class="btn ghost small" data-act="cag-bk-dry" data-id="ca2">Run them again…/);
  assert.match(h, /<code>ca3<\/code> was turned back, and its own turn-back steps are running now\.\s*<button[^>]*data-id="ca3" disabled>/);
  /* a turn-back in the presses: what it did, and nothing to cancel */
  const id = 'b' + '6'.repeat(19);
  let r = X.cagPressRow({ id, kind: 'back', parts: ['ca1'], state: 'done', doneAt: 8, t: 1, tries: 2, now: true });
  assert.match(r, /<td>Turned back<\/td><td><b>Turned back<\/b> T8<br><span class="hint">its steps run 2 times/);
  assert.doesNotMatch(r, /data-act=/);
  assert.match(X.cagPressRow({ id, kind: 'back', parts: ['ca1'], state: 'failed', error: 'ca1: a turn-back step failed', t: 1 }), /<b>Turned back, a step failed<\/b><br><span class="err">ca1: a turn-back step failed/);
  assert.doesNotMatch(X.cagPressRow({ id, kind: 'back', parts: ['ca1'], state: 'running', runAt: 5, stale: true, t: 1 }), /data-act=/, 'finished by running its steps again, not marked as stopped');
});

test('the turn-back’s dry run: one confirmation, offered only when it can go ahead', async () => {
  const since = 1000, until = since + 48 * 3600e3;
  const back = (o = {}) => ({ at: 7, part: 'ca1', label: SV.CA_PARTS.ca1, on: true, since, until, left: 3 * 3600e3, mode: 'back', last: null, pending: '', steps: [],
    nations: { total: 12 }, server: { build: 'b1' }, problems: [], warnings: [], ok: true, digest: 'd1', ...o });
  const answers = [];
  const { X, heard, calls } = page({ on: { ca1: true }, answer: () => answers.shift() || {} });
  X.CAG.list = { at: 5, presses: [], again: [], live: [{ part: 'ca1', since, until, open: true, left: 3 * 3600e3 }] };
  const click = (act, id = '') => heard.click({ target: { closest: () => ({ dataset: { act, id } }) } });
  answers.push(back());
  await click('cag-bk-dry', 'ca1');
  assert.equal(JSON.stringify(calls.at(-1)), JSON.stringify({ op: 'caBackDry', part: 'ca1' }));
  let h = X.cagSection();
  assert.match(h, /Turn back <code>ca1<\/code> · dry run · T7/);
  assert.match(h, /Nothing was changed/);
  assert.match(h, /<b>12<\/b> nations in the real regions/);
  assert.match(h, /class="cag-ok">Live in the real regions since T1000/);
  assert.match(h, /Can be turned back until T172801000 \(1970-01-03 00:00 UTC\) \(3 h 0 min left\)/);
  assert.match(h, /No turn-back steps of its own/);
  assert.match(h, /Its switch goes off first: its pages, buttons and server requests close in every real region, and the old system returns\. Everyone’s progress is kept\. What the part saved is set aside, not deleted/);
  assert.match(h, /id="cag-bk-ask" data-act="cag-bk-ask">Turn ca1 back off now</);
  assert.doesNotMatch(h, /cag-bk-go/, 'asked once before it goes');
  await click('cag-bk-ask');
  h = X.cagSection();
  assert.match(h, /Turn ca1 back off in every real region now\?/);
  assert.match(h, /id="cag-bk-go" data-act="cag-bk-go">Yes, turn it back</);
  assert.match(h, /data-act="cag-bk-no">Keep it live</);
  answers.push({ id: 'b' + '4'.repeat(19), kind: 'back', state: 'done' }, { at: 9, presses: [], live: [], again: [] });
  await click('cag-bk-go');
  assert.equal(JSON.stringify(calls.slice(-2)), JSON.stringify([{ op: 'caBack', part: 'ca1', digest: 'd1' }, { op: 'caGoList' }]), 'the digest of the dry run read, then the list again');
  assert.equal(X.CAG.bk, null);
  /* too late: the reason, and no button */
  X.CAG.bk = { part: 'ca1', dry: back({ ok: false, left: 0, problems: ['ca1’s 48 hours ended at 1970-01-03 00:00 UTC. It can no longer be turned back here.'] }), ask: false, err: '' };
  h = X.cagSection();
  assert.match(h, /ca1 cannot be turned back:<\/p><ul><li>ca1’s 48 hours ended/);
  assert.doesNotMatch(h, /cag-bk-ask|cag-bk-go/);
  /* a step's report, and a warning that holds nothing up */
  X.CAG.bk = { part: 'ca1', dry: back({ steps: [{ id: 'slots', label: 'Keep the freed city slots', ok: false, lines: ['3 slots'] }],
    warnings: ['Keep the freed city slots: its dry run found a problem. The switch still goes off first, and the step can then be run again.'] }), ask: false, err: '' };
  h = X.cagSection();
  assert.match(h, /class="cag-no"><b>Keep the freed city slots<\/b>: 3 slots/);
  assert.match(h, /class="cag-warn" role="note"><ul><li>Keep the freed city slots: its dry run found a problem/);
  assert.match(h, /Turn ca1 back off now/);
  /* its steps again, for a part already off */
  X.CAG.bk = { part: 'ca1', dry: back({ on: false, mode: 'again', left: 0, last: { id: 'b' + '5'.repeat(19), state: 'failed', t: 3 } }), ask: false, err: '' };
  h = X.cagSection();
  assert.match(h, /Turned back T3 \(1970-01-01 00:00 UTC\): its switch is off\. Its turn-back steps failed, and run again\./);
  assert.match(h, /data-act="cag-bk-ask">Run ca1’s turn-back steps again</);
  assert.doesNotMatch(h, /Its switch goes off first/);
  /* a refusal keeps the panel open with the reason */
  X.CAG.bk = { part: 'ca1', dry: back(), ask: true, err: '' };
  answers.push(Promise.reject(Object.assign(new Error('Something changed since the dry run. Run it again and read it before you confirm.'), { code: 'ca_changed' })), { at: 9, presses: [], live: [], again: [] });
  await click('cag-bk-go');
  assert.equal(X.CAG.bk.dry, null, 'a dry run that no longer matches is put away');
  assert.match(X.CAG.bk.err, /changed since the dry run/);
});

const XID = 'g' + '7'.repeat(19);
const xOf = (o = {}) => ({ id: XID, parts: ['ca1'], at: Date.UTC(2027, 1, 28, 18), done: 0, until: Date.UTC(2027, 2, 2, 18), left: 20 * 3600e3, open: true, n: 331, docs: 1500,
  state: 'ready', stale: false, error: '', restore: null, mode: 'restore', live: [], can: true, ...o });
test('rollback exports: Restore… once the part is turned back, within its 48 hours', () => {
  const { X } = page();
  X.CAG.list = { at: 5, presses: [], live: [], again: [], exports: [] };
  let h = X.cagSection();
  assert.match(h, /<h3 class="h3" id="cag-x-h">Rollback exports<\/h3>/);
  assert.match(h, /Just before a part goes live, every nation is exported\. Restoring an export puts every nation back as it was then, undoing everything players did since; purchases are kept\. It is the emergency way back, once the part is turned back\. Each export is deleted 48 hours after it was made\./);
  assert.match(h, /id="cag-none-x">No rollback export is kept\./);
  assert.ok(h.indexOf('id="cag-live-h"') < h.indexOf('id="cag-x-h"') && h.indexOf('id="cag-x-h"') < h.indexOf('id="cag-log-h"'), 'below the parts live, above the presses');
  X.CAG.list.exports = [xOf()];
  h = X.cagSection();
  assert.match(h, new RegExp(`data-cag-x="${XID}"><td>T${Date.UTC(2027, 1, 28, 18)} \\(2027-02-28 18:00 UTC\\)</td><td><code>ca1</code></td><td class="num">331</td>`));
  assert.match(h, /2027-03-02 18:00 UTC\)<br><span class="hint">20 h 0 min left/);
  assert.match(h, new RegExp(`data-act="cag-rs-dry" data-id="${XID}">Restore…</button></td>`));
  /* still live: turned back first */
  h = X.cagExportsView({ exports: [xOf({ live: ['ca1'], can: false })] });
  assert.match(h, new RegExp(`data-id="${XID}" disabled>Restore…</button><br><span class="hint">Turn ca1 back first\\.`));
  h = X.cagExportsView({ exports: [xOf({ open: false, left: 0, can: false })] });
  assert.match(h, /disabled>Restore…<\/button><br><span class="hint">Its 48 hours are over\./);
  assert.doesNotMatch(h, /left<\/span>/);
  /* restored, being made, failed, stopped: the words and no button */
  h = X.cagExportsView({ exports: [xOf({ mode: '', can: false, restore: { state: 'done', doneAt: 9, byName: 'Lévice', put: 300 } })] });
  assert.match(h, /Restored T9 by Lévice: 300 nations put back\./);
  assert.doesNotMatch(h, /data-act=/);
  assert.match(X.cagExportsView({ exports: [xOf({ state: 'making', mode: '', can: false })] }), /Being made now\./);
  assert.match(X.cagExportsView({ exports: [xOf({ state: 'making', stale: true, mode: '', can: false })] }), /Stopped before it was finished: it cannot be restored\./);
  assert.match(X.cagExportsView({ exports: [xOf({ state: 'failed', error: 'quota', mode: '', can: false })] }), /Failed before it was finished: it cannot be restored\. \(quota\)/);
  assert.match(X.cagExportsView({ exports: [xOf({ mode: '', can: false, restore: { state: 'running' } })] }), /Being restored now\./);
  h = X.cagExportsView({ exports: [xOf({ mode: 'again', restore: { state: 'failed', put: 120 } })] });
  assert.match(h, /Its restore failed before it was finished\.<\/span><br><button[^>]*data-act="cag-rs-dry"[^>]*>Run the restore again…/);
});

test('the restore’s dry run, then RESTORE typed before it goes', async () => {
  const made = Date.UTC(2027, 1, 28, 18), until = made + 48 * 3600e3;
  const dry = (o = {}) => ({ at: 7, id: XID, parts: ['ca1'], on: { ca1: false }, made, until, left: 3 * 3600e3, state: 'ready', mode: 'restore', restore: null, n: 331, docs: 1500,
    back: 329, gone: 2, done: 0, fresh: 4, paid: 3, pending: [''], backBusy: [''], problems: [], ok: true, digest: 'r1', ...o });
  const answers = [];
  const { X, heard, calls } = page({ answer: () => answers.shift() || {} });
  X.CAG.list = { at: 5, presses: [], live: [], again: [], exports: [xOf()] };
  const click = (act, id = '') => heard.click({ target: { closest: () => ({ dataset: { act, id } }) } });
  answers.push(dry());
  await click('cag-rs-dry', XID);
  assert.equal(JSON.stringify(calls.at(-1)), JSON.stringify({ op: 'caRestoreDry', id: XID }));
  let h = X.cagSection();
  assert.match(h, new RegExp(`Restore the export of T${made} · dry run · T7`));
  assert.match(h, /Nothing was changed/);
  assert.match(h, /Made T\d+ \(2027-02-28 18:00 UTC\), just before <code>ca1<\/code> went live\./);
  assert.match(h, /Can be restored until T\d+ \(2027-03-02 18:00 UTC\) \(3 h 0 min left\)/);
  assert.match(h, /<b>329<\/b> nations would be put back as they were then\. Everything their players did since is undone, and every open page takes the restored nation as its newest save\./);
  assert.match(h, /2 nations were deleted since, and stay deleted\./);
  assert.match(h, /4 nations were founded since, and are kept as they are\./);
  assert.match(h, /3 accounts paid since: what they bought is kept, and worked out again from the billing records\./);
  assert.match(h, /class="cag-warn" role="note"><p>The emergency way back\. Turning a part back keeps everyone’s progress; a restore does not\./);
  assert.doesNotMatch(h, /put back already/);
  assert.match(h, /id="cag-rs-ask" data-act="cag-rs-ask">Restore…</);
  assert.doesNotMatch(h, /cag-rs-go/, 'asked before it goes');
  await click('cag-rs-ask');
  h = X.cagSection();
  assert.match(h, /<label for="cag-rs-word">Type <b>RESTORE<\/b> to put every nation back as it was T\d+ \(2027-02-28 18:00 UTC\)<\/label>/);
  assert.match(h, /id="cag-rs-go" data-act="cag-rs-go" disabled>Restore every nation</, 'not until the word is typed');
  /* a click on the disabled button (or a word not quite right) sends nothing */
  heard.input({ target: { id: 'cag-rs-word', value: 'restore' } });
  const before = calls.length;
  await click('cag-rs-go');
  assert.equal(calls.length, before, 'restore in small letters is not the word');
  heard.input({ target: { id: 'cag-rs-word', value: ' RESTORE ' } });
  assert.match(X.cagSection(), /id="cag-rs-go" data-act="cag-rs-go">Restore every nation</);
  answers.push({ id: XID, restore: { state: 'done', put: 329 } }, { at: 9, presses: [], live: [], again: [], exports: [] });
  await click('cag-rs-go');
  assert.equal(JSON.stringify(calls.slice(-2)), JSON.stringify([{ op: 'caRestore', id: XID, digest: 'r1', word: 'RESTORE' }, { op: 'caGoList' }]), 'the digest read, the word, then the list again');
  assert.equal(X.CAG.rs, null);
  /* what stands in the way: the reasons, no button */
  X.CAG.rs = { id: XID, dry: dry({ ok: false, on: { ca1: true }, problems: ['ca1 is still on in the real regions. Turn it back first (Live in the real regions › Turn back…).'] }), ask: false, err: '', word: '' };
  h = X.cagSection();
  assert.match(h, /This export cannot be restored:<\/p><ul><li>ca1 is still on in the real regions\. Turn it back first/);
  assert.doesNotMatch(h, /cag-rs-ask|cag-rs-go/);
  /* a restore that stopped: run again, what was put back already said */
  X.CAG.rs = { id: XID, dry: dry({ mode: 'again', done: 120, back: 209, restore: { state: 'failed' } }), ask: true, err: '', word: 'RESTORE' };
  h = X.cagSection();
  assert.match(h, /120 put back already by the restore that failed; they are not put back twice\./);
  assert.match(h, /data-act="cag-rs-go">Run the restore again</);
  /* a refusal keeps the panel open with the reason; a dry run that no longer matches is put away */
  answers.push(Promise.reject(Object.assign(new Error('Something changed since the dry run. Run it again and read it before you restore.'), { code: 'ca_changed' })), { at: 9, presses: [], live: [], again: [], exports: [] });
  await click('cag-rs-go');
  assert.equal(X.CAG.rs.dry, null);
  assert.match(X.CAG.rs.err, /changed since the dry run/);
  assert.equal(X.CAG.rs.word, '', 'typed again for the next confirmation');
});

test('the section sits below the switches, on the Forbidden Reach page alone', () => {
  assert.match(PART, /\ncaAdmSection=\(f=>function\(\)\{return f\.apply\(this,arguments\)\+cagSection\(\);\}\)\(caAdmSection\);/);
  const { X, c } = page();
  X.CAG.list = { at: 5, presses: [] };
  assert.match(c.caAdmSection(), /^<section>switches<\/section><section class="section cag"/);
  /* the gate's own list stays read only (test/ca-dark.test.mjs) */
  assert.doesNotMatch(cut('function caAdmSection(){', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ca="), /data-act=/);
});
