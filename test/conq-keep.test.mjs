// Captured hexes are checked once, by the server, and kept without their signatures (functions/conq-keep.js;
// docs/nation-size.md). A nation at war filled its record with them: 25 Dec 2026, Tela tyhate two days from the limit.
// Run with: node --test test/conq-keep.test.mjs. The save itself: test/server-save.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import { conqSave, conqSettle, conqWaits, CQ_FROM, CQ_AT, CQ_BV, CQ_STEP } from '../functions/conq-keep.js';
import { sealText, sealText2, sealSign, sealConquest } from '../functions/referee-key.js';
import { ppText } from '../functions/people-rules.js';
import { SAVE_NOW } from '../functions/civic.js';
import { gameSource } from '../game/source.mjs';

const { privateKey: key, publicKey: pub } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const src = gameSource(), T = CQ_FROM + 864e5, ME = 'me', FOE = 'foe', isNpc = id => id === 'npc-1', J = v => JSON.parse(JSON.stringify(v));
/* a battle won, as the referee answers it (functions/index.js) */
const won = (c, t = T, { w = '', d = FOE, pp = 0, uid = ME } = {}) => ({ c, t, ...(w ? { w } : {}), d, s: sealSign(key, sealText(uid, c, t, w)), s2: sealSign(key, sealText2(uid, c, t, w, d)), ...(pp ? { pp, s3: sealSign(key, ppText(uid, c, t, d, pp)) } : {}) });
const settle = (conq, before = {}, more = {}) => { const n = { conq: J(conq), ...more }, r = conqSettle(n, before, ME, pub, isNpc); return { ...r, n, conq: n.conq }; };

test('a battle won is checked and kept without its signatures: own war, an ally\'s, its people, and a march', () => {
  const march = sealConquest(key, { uid: ME, c: 9, t: T, d: FOE });
  const { conq, checked, bad } = settle([won(5), won(6, T, { w: 'ally' }), won(7, T, { pp: 1.25 }), march]);
  assert.deepEqual(conq, [{ c: 5, t: T, d: FOE, ok: 1 }, { c: 6, t: T, w: 'ally', d: FOE, ok: 1 }, { c: 7, t: T, d: FOE, pp: 1.25, ok: 1 }, { c: 9, t: T, d: FOE, ok: 1 }]);
  assert.deepEqual([checked, bad], [4, 0]);
  assert.ok(JSON.stringify(conq[0]).length < 60 && JSON.stringify(won(5)).length > 220);
});

test('nothing typed into a record gets the mark: no signature, another\'s, another hex, time, ally or defender, or the mark itself', () => {
  const a = won(5), forged = [{ c: 5, t: T, d: FOE }, { c: 5, t: T, d: FOE, ok: 1 }, { ...won(5, T, { uid: 'other' }) }, { ...a, c: 6 }, { ...a, t: T + 1 }, { ...a, w: 'ally' }, { ...a, d: 'third' }, { ...a, s2: 'x' }, { ...a, s2: a.s }, { ...a, c: 6, ok: 1 }];
  for (const e of forged) {
    const { conq, checked } = settle([e]), { ok, ...rest } = e;
    assert.deepEqual(conq, [rest], 'kept as it came, for pages to leave out and staff to see'); assert.equal(checked, 0);
  }
  /* a counterattack is a computer nation's only if there is such a nation: the page drops any other name (normalizeBase) */
  assert.deepEqual(settle([{ c: 5, t: T, n: 'npc-1' }]).conq, [{ c: 5, t: T, n: 'npc-1' }]);
  assert.equal(settle([{ c: 5, t: T, n: 'nobody', d: FOE, ok: 1 }]).conq[0].ok, undefined);
  assert.equal(settle([{ c: 5, t: T, n: 'npc-1', ok: 1 }]).conq[0].ok, undefined);
});

test('people move only with a signature of their own; those of a computer nation need none', () => {
  const a = won(5, T, { pp: 1.25 });
  assert.deepEqual(settle([{ ...a, pp: 30 }]).conq, [{ c: 5, t: T, d: FOE, ok: 1 }], 'the hex stands, the figure nobody signed does not');
  const { s3, ...bare } = a; assert.equal(settle([bare]).conq[0].pp, undefined);
  assert.deepEqual(settle([{ ...won(5, T, { d: 'npc-1' }), pp: 2 }]).conq, [{ c: 5, t: T, d: 'npc-1', pp: 2, ok: 1 }]);
});

test('what the saved record has as checked stands, sent with its signatures, without them, or changed', () => {
  const had = { conq: [{ c: 5, t: T, d: FOE, pp: 1.25, ok: 1 }] }, a = won(5, T, { pp: 1.25 });
  for (const e of [had.conq[0], a, { c: 5, t: T, d: FOE }, { c: 5, t: T, d: FOE, pp: 99, ok: 1 }]) {
    const n = { conq: [J(e)] }, r = conqSettle(n, had, ME, null, isNpc);
    assert.deepEqual(n.conq, had.conq, 'even with no key at hand'); assert.equal(r.kept, 1);
  }
  assert.equal(settle([{ c: 6, t: T, d: FOE, ok: 1 }], had).conq[0].ok, undefined, 'moved to another hex it is another entry');
  assert.equal(settle([{ c: 5, t: T, d: FOE, ok: 1 }], { conq: [{ c: 5, t: T, d: FOE }] }).conq[0].ok, undefined, 'one the record never had as checked');
  assert.deepEqual(settle([], had).conq, [], 'land given up goes');
  assert.deepEqual(settle([had.conq[0], won(6)], had).conq.map(e => [e.c, e.ok]), [[5, 1], [6, 1]]);
});

test('raids are kept the same way; entries from before the frontier and other fields are left alone', () => {
  const n = { raid: [won(5)], conq: [won(6, CQ_FROM - 1), null, 7], claims: [{ c: 1, t: 1 }] }, was = J(n);
  conqSettle(n, {}, ME, pub, isNpc);
  assert.deepEqual(n.raid, [{ c: 5, t: T, d: FOE, ok: 1 }]); assert.deepEqual(n.conq, was.conq); assert.deepEqual(n.claims, was.claims);
  assert.doesNotThrow(() => conqSettle({}, null, ME, pub)); assert.doesNotThrow(() => conqSettle({ conq: 'x', raid: {} }, { conq: 5 }, ME, pub));
});

test('a long war is checked in steps, and a save without the key keeps the signatures for the next', () => {
  const all = Array.from({ length: CQ_STEP + 20 }, (_, i) => won(i)), first = settle(all);
  assert.equal(first.checked, CQ_STEP); assert.equal(first.conq.filter(e => typeof e.s2 === 'string').length, 20);
  const second = settle(first.conq, first.n); assert.deepEqual([second.kept, second.checked], [CQ_STEP, 20]); assert.ok(second.conq.every(e => e.ok === 1 && !e.s2));
  const none = { conq: [won(5)] }; conqSettle(none, {}, ME, null, isNpc); assert.deepEqual(none.conq, [won(5)].map(e => ({ ...e, s: none.conq[0].s, s2: none.conq[0].s2 })));
});

test('signatures go from 1 January on, and only from a page that knows the mark', () => {
  const n = { conq: [won(5)] };
  assert.equal(CQ_AT, Date.UTC(2027, 0, 1));
  assert.equal(conqWaits(n, CQ_AT - 1, CQ_BV), false); assert.equal(conqWaits(n, CQ_AT, CQ_BV), true); assert.equal(conqWaits(n, CQ_AT, CQ_BV - 1), false);
  assert.equal(conqWaits({ conq: [{ c: 5, t: T, d: FOE, ok: 1 }] }, CQ_AT, CQ_BV), false, 'nothing left to check: the key is not read');
  assert.ok(SAVE_NOW >= CQ_BV, 'this build\'s pages know it');
});

test('a save whose transaction runs again checks what the page sent again, not what the first run left', async () => {
  const pem = key.export({ type: 'pkcs8', format: 'pem' }), db = { doc: () => ({ get: async () => ({ exists: true, get: () => pem }) }) };
  const n = { conq: [won(5), { c: 6, t: T, d: FOE, ok: 1 }], raid: [won(7)] }, want = { conq: [{ c: 5, t: T, d: FOE, ok: 1 }, { c: 6, t: T, d: FOE }], raid: [{ c: 7, t: T, d: FOE, ok: 1 }] };
  for (let run = 0; run < 3; run++) { const r = await conqSave(db, n, {}, ME, CQ_AT, CQ_BV, isNpc); assert.deepEqual(n, want, 'run ' + run); assert.equal(r.checked, 2); }
  /* and if another save landed meanwhile, with the hex checked */
  await conqSave(db, n, { conq: [{ c: 5, t: T, d: FOE, ok: 1 }] }, ME, CQ_AT, CQ_BV, isNpc); assert.deepEqual(n, want);
  const early = { conq: [won(5)] }; await conqSave(db, early, {}, ME, CQ_AT - 1, CQ_BV, isNpc); assert.equal(typeof early.conq[0].s2, 'string', 'before the day nothing is taken off');
  const down = { conq: [won(5)] }, err = console.error; console.error = () => {};
  try { await conqSave({ databaseId: 'down', doc: () => ({ get: async () => { throw new Error('down'); } }) }, down, {}, ME, CQ_AT, CQ_BV, isNpc); } finally { console.error = err; }
  assert.ok(down.conq[0].ok === 1 || typeof down.conq[0].s2 === 'string', 'a key that cannot be read loses nothing');
});

test('a page counts what the server checked, without a signature, and nothing else without one', () => {
  const line = a => { const i = src.indexOf('\n' + a); assert.ok(i >= 0, a); return src.slice(i + 1, src.indexOf('\n', i + 1)); }, fn = a => { const i = src.indexOf('\n' + a); assert.ok(i >= 0, a); return src.slice(i + 1, src.indexOf('\n}\n', i) + 2); };
  const c = vm.createContext({ S: { db: {} }, window: {}, setTimeout() {}, num0: v => +v || 0, REG: {}, REG_BY_ID: {} });
  vm.runInContext([line('const REF_EPOCH='), line('const SEAL2_AT='), line('const refV2='), line('const refText='), line('const refK='), 'function refSoon(){}', fn('function sealed('), line('const PPSV='), line('const ppSealK='), 'function ppCheck(){}', fn('function ppSealed('), 'this.sealed=sealed;this.ppSealed=ppSealed;this.REF=REF;'].join('\n'), c);
  const ok = { c: 5, t: T, d: FOE, pp: 1, ok: 1 };
  assert.equal(c.sealed(ME, ok, {}), true); assert.equal(c.ppSealed(ME, ok), true); assert.equal(c.REF.want.size, 0, 'nothing to check');
  assert.equal(c.sealed(ME, { c: 5, t: T, d: FOE }, {}), false); assert.equal(c.sealed(ME, { c: 5, t: T, d: FOE, ok: true }, {}), false); assert.equal(c.ppSealed(ME, { c: 5, t: T, d: FOE, pp: 1 }), false);
  assert.equal(c.sealed(ME, won(5), {}), true, 'one with its signature counts until its check fails, as before'); assert.equal(c.REF.want.size, 1);
  assert.match(src, /const un=n\.conq\.filter\(e=>e&&!e\.n&&e\.ok!==1&&/, 'nor is it on the staff\'s list');
  assert.equal((src.match(/if\(e\.ok===1\)o\.ok=1;return o;/g) || []).length, 2, 'loading keeps the mark: conquests and raids');
});

test('the map\'s numbers have not changed since the first captured hex without a signature', () => {
  const now = JSON.parse(fs.readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8')).mapVer;
  assert.equal(now, 6, 'MAP_VER changed: a page renumbers its captured hexes, and the server would no longer find them in the saved record, so they would stop counting. Renumber before[conq] and before[raid] the same way in functions/conq-keep.js first (docs/nation-size.md), then change this number.');
});
