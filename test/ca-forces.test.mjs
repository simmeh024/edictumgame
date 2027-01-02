// Forces are private (functions/ca-forces.js, docs/ca-forces.md; #790; ideas 433 and 95). This checks that:
//   - the Military Power titles are the six of the design, the same for everyone, and the config's thresholds pick one;
//   - the one writer (viewOf) makes the public summary from the view's fields alone: bases as everyone sees them and the
//     title, and nothing else of what the server hands it (divisions, strengths, designs, marches);
//   - every write is refused outside the Forbidden Reach while ca1 is off, and a private document only in its kinds;
//   - the rules let only the nation read its forces, anyone read its summary, and no client write either; and both go
//     with a nation that is gone or reset.
// The rules on the emulator: test/ca-forces-rules.test.mjs; the store: test/ca-forces-store.test.mjs (test:admin).
//   node --test test/ca-forces.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../functions/ca-forces.js';
import { caPartsOf, CA_OPS, CA_FIELDS } from '../functions/ca-gate.js';
import CFG from '../functions/ca-config.json' with { type: 'json' };
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = v => JSON.parse(JSON.stringify(v));
const code = e => e && e.details && e.details.code;
const AT = [100, 1000, 10000, 100000, 1000000];
/* everything the server might know of a nation's forces: the summary may take only the bases and the title */
const FULL = {
  power: 5000,
  bases: [{ id: 'b1', hex: 412, lv: 3, air: true, sea: false, divisions: ['d1', 'd2'], garrison: 40, readiness: 'III', name: 'Fort Secret' },
    { id: 'b2', hex: 98, lv: 1, sea: true, stores: { oil: 900 } }],
  divisions: [{ id: 'd1', slots: [['t1', 40, 3]], strength: 812, base: 'b1' }],
  army: { d1: { slots: [['t1', 40, 3]] } }, designs: [{ id: 't1', tier: 2, sections: [3, 2, 1, 4, 0] }],
  marches: [{ id: 'm1', to: 77, at: 1e12 }], strength: 812, readiness: 'III', experience: 4, homeGuard: 120, units: { t1: 40 },
};

test('the Military Power titles: Militia to Hyperpower, the same for everyone; the config’s thresholds pick one', () => {
  assert.deepEqual(F.CA_TITLES.map(t => t.n), ['Militia', 'Standing Army', 'Regional Power', 'Great Power', 'Superpower', 'Hyperpower']);
  assert.ok(Object.isFrozen(F.CA_TITLES) && F.CA_TITLES.every(Object.isFrozen));
  assert.deepEqual([0, 99, 100, 999, 1000, 9999, 10000, 99999, 100000, 999999, 1e6, 1e9].map(p => F.titleOf(p, AT)),
    ['militia', 'militia', 'standing', 'standing', 'regional', 'regional', 'great', 'great', 'super', 'super', 'hyper', 'hyper']);
  for (const [p, at] of [[NaN, AT], [-1, AT], [undefined, AT], ['500', AT], [500, null], [500, undefined], [500, [1, 2, 3]], [500, [1, 2, 3, 4, NaN]]])
    assert.equal(F.titleOf(p, at), '', 'no title: ' + JSON.stringify([p, at]));
  assert.equal(F.titleName('great'), 'Great Power'); assert.equal(F.titleName('zz'), '');
  /* the thresholds are a number of the config: five, rising (their defaults since #839) */
  const e = CFG.entries[F.TITLE_CFG];
  assert.ok(e, 'functions/ca-config.json has ' + F.TITLE_CFG);
  assert.deepEqual([e.part, e.type, e.len, e.rising, e.issue, e.def], ['ca1', 'nums', [5, 5], true, 790, [100, 250, 1000, 4000, 15000]]);
  assert.match(read('functions/ca-forces.js'), /never from the config/, 'the titles themselves are the code’s');
});

test('the public summary: bases as everyone sees them and the title, and nothing else of the forces', () => {
  const v = F.viewOf('public', FULL, { titles: AT });
  assert.deepEqual(J(v), { bases: [{ id: 'b1', hex: 412, lv: 3, air: true }, { id: 'b2', hex: 98, lv: 1, sea: true }], title: 'regional' });
  const text = JSON.stringify(v);
  for (const w of ['d1', 'd2', 'divisions', 'slots', 'strength', 'garrison', 'readiness', 'Fort Secret', 'stores', 'oil', 't1', 'march', 'design', 'experience', 'homeGuard', '5000', '812'])
    assert.ok(!text.includes(w), 'no ' + w + ' in the summary');
  assert.deepEqual([...F.CA_VIEWS.public.fields], ['bases', 'title', 'sf', 'bl', 'wn', 'ag', 'mb', 'lv']);
  assert.deepEqual(Object.keys(v), ['bases', 'title'], 'only the view’s fields');
  /* the end of a new nation's protection (#839), a time or nothing; and what a summary written again keeps */
  assert.deepEqual(J(F.viewOf('public', { sf: 1766400000000 })), { bases: [], sf: 1766400000000 });
  for (const sf of [0, -1, 1.5, '5', NaN, null]) assert.deepEqual(J(F.viewOf('public', { sf })), { bases: [] });
  assert.deepEqual(J(F.publicKeep({ exists: true, get: k => ({ title: 'great', sf: 7, bases: [1] })[k] })), { title: 'great', sf: 7 });
  /* how often its demands were met without a shot (#842): a count or nothing, and kept when the summary is written again */
  assert.deepEqual(J(F.viewOf('public', { wn: 2 })), { bases: [], wn: 2 });
  for (const wn of [0, -1, 1.5, '5', NaN, null]) assert.deepEqual(J(F.viewOf('public', { wn })), { bases: [] });
  assert.deepEqual(J(F.publicKeep({ exists: true, get: k => ({ wn: 3 })[k] })), { wn: 3 });
  /* a casus belli that ended without a battle (#840): until when it counts against the nation, a time or nothing */
  assert.deepEqual(J(F.viewOf('public', { bl: 1766400000000 })), { bases: [], bl: 1766400000000 });
  for (const bl of [0, -1, 1.5, '5', NaN, null]) assert.deepEqual(J(F.viewOf('public', { bl })), { bases: [] });
  assert.deepEqual(J(F.publicKeep({ exists: true, get: k => ({ sf: 7, bl: 9 })[k] })), { sf: 7, bl: 9 });
  /* a war it began without a casus belli (#843): the same */
  assert.deepEqual(J(F.viewOf('public', { ag: 1766400000000 })), { bases: [], ag: 1766400000000 });
  for (const ag of [0, -1, 1.5, '5', NaN, null]) assert.deepEqual(J(F.viewOf('public', { ag })), { bases: [] });
  assert.deepEqual(J(F.publicKeep({ exists: true, get: k => ({ bl: 9, ag: 11 })[k] })), { bl: 9, ag: 11 });
  assert.deepEqual([F.publicKeep(null), F.publicKeep(undefined), F.publicKeep({ exists: false })], [{}, {}, {}]);
  /* no title without thresholds or an index; nothing of src that is not a base */
  assert.deepEqual(J(F.viewOf('public', FULL)), { bases: v.bases });
  assert.deepEqual(J(F.viewOf('public', { divisions: FULL.divisions }, { titles: AT })), { bases: [] });
  assert.deepEqual(J(F.viewOf('public', null)), { bases: [] });
  assert.throws(() => F.viewOf('pact', FULL), e => code(e) === 'ca_view', 'a view not built yet');
  assert.throws(() => F.viewOf('__proto__', FULL), e => code(e) === 'ca_view');
});

test('bases: well formed, each once, at most twelve', () => {
  const bad = [null, 7, {}, { id: 'a b', hex: 1, lv: 1 }, { id: '__proto__', hex: 1, lv: 1 }, { id: 'b', hex: -1, lv: 1 }, { id: 'b', hex: 1.5, lv: 1 },
    { id: 'b', hex: 1, lv: 0 }, { id: 'b', hex: 1, lv: 100 }, { id: 'b', hex: '1', lv: 1 }, { id: 'b', hex: 1 }];
  assert.deepEqual(J(F.viewOf('public', { bases: bad }).bases), []);
  assert.deepEqual(J(F.viewOf('public', { bases: [{ id: 'b', hex: 1, lv: 1, air: 'yes', sea: 1 }] }).bases), [{ id: 'b', hex: 1, lv: 1 }], 'only true is an airstrip or a naval base');
  assert.deepEqual(J(F.viewOf('public', { bases: [{ id: 'b', hex: 1, lv: 1 }, { id: 'b', hex: 2, lv: 2 }] }).bases), [{ id: 'b', hex: 1, lv: 1 }], 'each once');
  /* a base's name (#797), as its kind and word make it, and nothing that is not one */
  assert.deepEqual(J(F.viewOf('public', { bases: [{ id: 'b', hex: 1, lv: 1, nm: 'Fort Ardent' }, { id: 'c', hex: 2, lv: 1, nm: 'Naval Station Onyx' }] }).bases),
    [{ id: 'b', hex: 1, lv: 1, nm: 'Fort Ardent' }, { id: 'c', hex: 2, lv: 1, nm: 'Naval Station Onyx' }], 'its name, as everyone sees it');
  for (const nm of ['fort ardent', 'Fort', '<b>Fort</b> X', 'Fort Ardent Marrow Vigil', 'Fort ' + 'A'.repeat(40), 7, null])
    assert.deepEqual(J(F.viewOf('public', { bases: [{ id: 'b', hex: 1, lv: 1, nm }] }).bases), [{ id: 'b', hex: 1, lv: 1 }], 'no name but a base’s: ' + nm);
  const many = Array.from({ length: 20 }, (_, i) => ({ id: 'b' + i, hex: i, lv: 1 }));
  assert.equal(F.viewOf('public', { bases: many }).bases.length, F.MAX_BASES);
  assert.equal(F.MAX_BASES, 12);
});

test('every write is refused outside the Forbidden Reach while ca1 is off; a private document only in its kinds', () => {
  const off = caPartsOf(null), on = caPartsOf({ parts: { ca1: true } }), other = caPartsOf({ parts: { ca2: true } });
  for (const reg of DATA.regions.map(R => R.id)) {
    for (const p of [off, other]) assert.throws(() => F.forcesGate(reg, p), e => code(e) === 'ca_off' && e.code === 'failed-precondition', reg);
    F.forcesGate(reg, on);
  }
  F.forcesGate('forbidden', off);
  const writes = [], w = { set: (ref, d, o) => writes.push([ref.path, d, o]) }, db = { doc: p => ({ path: p }) };
  assert.throws(() => F.publicSet(w, db, 'u1', { reg: 'meridian', parts: off, src: FULL, titles: AT }), e => code(e) === 'ca_off');
  assert.throws(() => F.forcesSet(w, db, 'u1', { reg: 'meridian', parts: off, data: { a: 1 } }), e => code(e) === 'ca_off');
  assert.equal(writes.length, 0, 'nothing written');
  const doc = F.publicSet(w, db, 'u1', { reg: 'forbidden', parts: off, src: FULL, titles: AT, now: 5 });
  assert.deepEqual(J(doc), { v: 1, t: 5, reg: 'forbidden', bases: [{ id: 'b1', hex: 412, lv: 3, air: true }, { id: 'b2', hex: 98, lv: 1, sea: true }], title: 'regional' });
  F.forcesSet(w, db, 'u1', { reg: 'forbidden', parts: off, data: { div: { d1: 1 } }, now: 6 });
  F.forcesSet(w, db, 'u1', { reg: 'forbidden', parts: off, kind: 'des', id: 't1', data: { tier: 2 }, now: 7 });
  F.forcesSet(w, db, 'u1', { reg: 'forbidden', parts: off, kind: 'mar', id: 'm1', data: { to: 77 }, now: 8 });
  assert.deepEqual(writes.map(x => x[0]), ['caPublic/u1', 'caBaseMap/forbidden', 'caForces/u1', 'caForces/u1/des/t1', 'caForces/u1/mar/m1'], 'the summary with its copy on the region’s base map (#1200)');
  assert.deepEqual(writes[2][1], { div: { d1: 1 }, v: 1, t: 6, reg: 'forbidden' }, 'the server adds its version, time and region');
  for (const [kind, id] of [['zz', 'x'], ['des', 'a b'], ['des', '__proto__'], ['__proto__', 'x'], ['des', '']])
    assert.throws(() => F.forcesSet(w, db, 'u1', { reg: 'forbidden', parts: off, kind, id, data: {} }), e => code(e) === 'ca_forces_bad', kind + '/' + id);
  for (const data of [null, 7, [1]]) assert.throws(() => F.forcesSet(w, db, 'u1', { reg: 'forbidden', parts: off, data }), e => code(e) === 'ca_forces_bad');
  for (const uid of ['', 'a/b', null]) assert.throws(() => F.publicSet(w, db, uid, { reg: 'forbidden', parts: off, src: FULL }), e => code(e) === 'ca_forces_bad');
  assert.deepEqual(Object.keys(F.FORCE_KINDS), ['des', 'mar', 'bas', 'dph', 'dec', 'ord', 'spy', 'cap', 'rep', 'wrn', 'chn', 'chl', 'tel', 'pas', 'ask'], 'the bases joined in #797, the design builds in #814, the declarations let through in #839, the unit orders in #819, the files on other nations in #853, the battle reports in #834, the warnings in #856, the war channels and their lines in #847, how warnings reach the player in #859, what it lost in a day in #849, the friendly armies on its land in #925: a kind is added, never renamed');
  /* nothing here is an op or a field of a nation's record: the gate's registries are unchanged */
  assert.ok(!Object.values(CA_OPS).flat().some(op => /forces|public/i.test(op)) && !Object.values(CA_FIELDS).flat().some(f => /forces|public/i.test(f)));
});

test('the rules: its forces read by the nation alone, its summary by anyone, neither written by a client; both go with it', () => {
  const rules = read('firestore.rules');
  const forces = rules.match(/match \/caForces\/\{uid\} \{([\s\S]*?)\n    \}\n/), pub = rules.match(/match \/caPublic\/\{uid\} \{([\s\S]*?)\n    \}\n/);
  assert.ok(forces && pub, 'firestore.rules has caForces and caPublic');
  assert.equal((forces[1].match(/allow read: if isSelf\(uid\);/g) || []).length, 2, 'the army and every collection under it: the nation alone');
  assert.match(forces[1], /match \/\{kind\}\/\{id\} \{/);
  assert.doesNotMatch(forces[1], /isAdmin|isMod|true;/, 'no admin, moderator or anyone else');
  assert.equal((forces[1].match(/allow write: if false;/g) || []).length, 2);
  assert.match(pub[1], /allow read: if true;\s*allow write: if false;/);
  assert.match(read('firestore.forbidden.rules'), /match \/caForces\/\{uid\} \{/, 'and behind the Forbidden Reach’s wall');
  const idx = read('functions/index.js'), at = idx.indexOf('async function forget(uid)');
  assert.match(idx.slice(at, at + 1700), /await forcesForget\(db, uid\);/, 'the referee’s forget');
  assert.match(read('functions/fr-reset.js'), /await forcesForget\(frDb\(\), r\.test\);/, 'the Reach’s reset');
});
