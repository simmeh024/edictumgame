// Muster Day (#807; functions/ca-muster-day.js, docs/ca-muster.md; the formula is functions/ca-muster.js, #787).
// This checks that:
//   - the free base's spot: the capital's own land first, empty, the gap from every base kept; then closer than the gap
//     (never on a base); then nearby land that is no other nation's; then any free land; never a city, a free city,
//     water, a base or the capital itself, never past MUSTER_FAR, and none for a nation with no capital;
//   - the army record and ledger entries a muster writes: the formula's units sealed as built (origin muster), the base
//     at level 1, two divisions (the first the Guard) at grade V and full, one battalion of each model, Green; earlier
//     divisions kept and numbered on; the mark mu; no base: the units wait, loose;
//   - a property test on real-shaped records (the typical nations, the spec's sizes and 300 drawn ones, with and without
//     the Army Reserve): every unit sealed is held in a division, none over the ledger, none left in reserve, and the
//     strength after (in fresh tier I units, as the specification counts it) is never below the strength before;
//   - a nation mustered already is counted as such and left as it is (running it twice changes nothing: the store test);
//   - the go-live step is registered for ca1 and ca1 stays unready; the real regions are mustered by it alone;
//   - the free move: Muster Day's base, once, inside its week; the op is ca1's, paced, and dispatched; the portal's ops
//     are the admins'; and the page's part is dark (data-ca="ca1", caHere).
// On the emulators: test/ca-muster-store.test.mjs (test:admin).
//   node --test test/ca-muster-day.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../functions/ca-muster-day.js';
import * as F from '../functions/ca-muster.js';
import { ledgerNext, ledgerEmpty, ledgerCounts } from '../functions/ca-ledger.js';
import { heldOf, expOf } from '../functions/ca-strength.js';
import { layoutOf } from '../functions/ca-div-core.js';
import { hexDistIn, BASE_WORDS } from '../functions/ca-bases.js';
import { CA_OPS, caPartOf } from '../functions/ca-gate.js';
import { CA_GOLIVE } from '../functions/ca-golive.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import TYPICAL from '../functions/ca-typical.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
/* the config's public defaults, as a fresh server reads them before the portal sets any */
const VALS = Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, 'def' in e ? e.def : null]));
const C = 10, R = 10, N = C * R;
const allLand = () => new Uint8Array(N).fill(1);
const at = (r, c) => r * C + c;
const spot = o => M.musterSpot({ cols: C, rows: R, land: allLand(), gap: 3, ...o });

test('the spot: the nearest hex of the capital’s own land, empty, kept the gap from every base', () => {
  const cap = at(5, 5), s = spot({ cap });
  assert.equal(s.how, 'own');
  assert.equal(hexDistIn(s.c, cap, C), 1, 'next to the capital');
  const ring1 = [...Array(N).keys()].filter(c => hexDistIn(c, cap, C) === 1);
  assert.equal(s.c, Math.min(...ring1), 'the lowest hex of the nearest ring: the same every time');
  /* the first ring taken by cities (its own and a free city's): the next ring */
  const s2 = spot({ cap, taken: new Set(ring1) });
  assert.equal(s2.how, 'own'); assert.equal(hexDistIn(s2.c, cap, C), 2);
  /* water is no place for a base, unless the nation made it land */
  const land = allLand(); for (const c of ring1) land[c] = 0;
  assert.equal(hexDistIn(spot({ cap, land }).c, cap, C), 2);
  assert.equal(spot({ cap, land, made: new Set([ring1[2]]) }).c, ring1[2], 'land it made counts');
});

test('the spot: the gap from every base first; closer than the gap only on its own land, and never on a base', () => {
  const cap = at(5, 5);
  /* a base two hexes off: every own hex is within the gap of it but one side; the own pass looks further first */
  const b = at(5, 7), s = spot({ cap, bases: [{ hex: b }] });
  assert.ok(hexDistIn(s.c, b, C) >= 3 || s.how !== 'own', 'own and the gap kept, or not own');
  /* bases all round: no own hex keeps the gap, so the nearest own one that is not a base, flagged near */
  const near = [...Array(N).keys()].filter(c => hexDistIn(c, cap, C) === 1).map(hex => ({ hex }));
  const s2 = spot({ cap, bases: near, taken: new Set() });
  assert.ok(['near', 'own'].includes(s2.how));
  assert.ok(!near.some(x => x.hex === s2.c), 'never on a base');
});

test('the spot: another capital’s core and claims are not its own; far and any come after', () => {
  const cap = at(5, 2), other = at(5, 5);
  const s = spot({ cap, caps: [cap, other] });
  assert.equal(s.how, 'own');
  assert.ok(hexDistIn(s.c, cap, C) < hexDistIn(s.c, other, C), 'nearer its own capital');
  /* its own core all taken, and the rest claimed by the neighbour: land nearby that nobody claims, then any */
  const core = [...Array(N).keys()].filter(c => c !== cap && hexDistIn(c, cap, C) <= M.MUSTER_CORE);
  const theirs = new Set([...Array(N).keys()].filter(c => hexDistIn(c, cap, C) <= 4 && !core.includes(c)));
  const s2 = spot({ cap, caps: [other], taken: new Set(core), theirs });
  assert.equal(s2.how, 'far'); assert.ok(!theirs.has(s2.c) && hexDistIn(s2.c, cap, C) > 4);
  /* everything claimed: any free land, still never a city */
  const s3 = spot({ cap, taken: new Set(core), theirs: new Set([...Array(N).keys()]) });
  assert.equal(s3.how, 'any'); assert.ok(!core.includes(s3.c) && s3.c !== cap);
  /* one of its claims beyond the core is its own land */
  const far = at(9, 9), s4 = spot({ cap, taken: new Set(core), mine: new Set([far]), theirs: new Set([...Array(N).keys()].filter(c => c !== far)) });
  assert.deepEqual(s4, { c: far, how: 'own' });
});

test('the spot: none without a capital or land; never a city, water, a base or the capital; within reach', () => {
  assert.deepEqual(spot({ cap: -1 }), { c: -1, how: 'none' });
  assert.deepEqual(spot({ cap: 5, land: new Uint8Array(N) }), { c: -1, how: 'none' });
  assert.deepEqual(spot({ cap: 5, land: new Uint8Array(3) }), { c: -1, how: 'none' }, 'a map of another size');
  let seed = 807;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let k = 0; k < 300; k++) {
    const land = Uint8Array.from({ length: N }, () => (rnd() < 0.7 ? 1 : 0)), cap = Math.floor(rnd() * N);
    land[cap] = 1;
    const taken = new Set([...Array(8)].map(() => Math.floor(rnd() * N))), bases = [...Array(4)].map(() => ({ hex: Math.floor(rnd() * N) }));
    const s = M.musterSpot({ cap, cols: C, rows: R, land, taken, bases, gap: 3, caps: [Math.floor(rnd() * N)], theirs: new Set([Math.floor(rnd() * N)]) });
    if (s.c < 0) continue;
    assert.ok(land[s.c] && !taken.has(s.c) && s.c !== cap && !bases.some(b => b.hex === s.c) && hexDistIn(s.c, cap, C) <= M.MUSTER_FAR, JSON.stringify({ k, s }));
  }
});

test('the capital: n.loc as the game reads it, else the first city', () => {
  assert.equal(M.capOf({ loc: { r: 2, c: 3 } }, C, R), 23);
  assert.equal(M.capOf({ loc: { r: 20, c: 3 }, cities: [{ c: 41 }] }, C, R), 41, 'a loc off the map: the first city');
  assert.equal(M.capOf({ cities: [{ c: 400 }] }, C, R), -1);
  assert.equal(M.capOf({}, C, R), -1);
  assert.deepEqual(M.citiesOf({ cities: [{ c: 4 }, { c: 'x' }, null, { c: 9 }] }), [4, 9]);
  assert.deepEqual(M.claimsOf({ claims: [{ c: 7, t: 1 }, { c: -1 }] }), [7]);
});

test('the base’s name: a Fort, the same word for a nation every time, from the bases’ own list', () => {
  const w = M.musterWord('abc');
  assert.equal(M.musterWord('abc'), w); assert.ok(BASE_WORDS.includes(w));
  assert.equal(M.MUSTER_KIND, 'fort');
  assert.ok(new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(M.musterWord)).size > 1, 'nations get different words');
});

/* one nation's muster, as the transaction writes it, with the ledger it seals */
function mustered(army, rec = {}, old = {}, home = 'B1', base = 'B1') {
  const { M: P, rd } = M.musterPlanOf(army, rec, VALS, 1000);
  const r = M.musterRecord({ army: old, M: P, rd, home, base, ids: ['dA', 'dB'], now: 1000, cv: 4 });
  const prior = old && old.div ? Object.values(old.div).flatMap(d => d.s.map(s => ({ k: 'build', m: s.m, mk: 1, c: s.u[1] }))) : [];
  const head = ledgerNext(prior.length ? ledgerNext(ledgerEmpty(), prior, { now: 1, o: 'test' }).head : ledgerEmpty(), r.entries, { now: 1000, o: M.MUSTER_O }).head;
  return { P, rd, ...r, head };
}

test('the record: two divisions at the free base, the Guard first, grade V and full, one battalion of each model', () => {
  const { P, data, entries } = mustered(4.5, { policies: { reservists: true } });
  assert.equal(P.brigades, 45);
  assert.deepEqual(Object.keys(data.div), ['dA', 'dB']);
  const [A, B] = [data.div.dA, data.div.dB];
  assert.equal(A.g, true); assert.equal(B.g, undefined, 'the first is the Guard');
  assert.deepEqual([A.n, B.n, A.b, B.b, A.at], [1, 2, 'B1', 'B1', 1000]);
  assert.deepEqual(A.rd, { gr: 5, p: 9, t: 1000 }, 'grade V: 8 points, and 1 for the Army Reserve, full from the muster');
  /* dealt like cards (functions/ca-muster.js): 23 for the Guard, 22 for the 2nd, as the specification's example */
  assert.deepEqual(A.s, [{ m: 'boltRifle', x: 0, pk: 16, u: { 1: 16 }, wc: 0 }, { m: 'landship', x: 0, pk: 7, u: { 1: 7 }, wc: 0 }]);
  assert.deepEqual(B.s.map(s => s.u[1]), [14, 8]);
  assert.deepEqual(P.divisions.map(D => D.count), [23, 22]);
  assert.deepEqual(data.mu, { t: 1000, b: 45, u: 45, cv: 4, base: 'B1' });
  assert.deepEqual([data.rv, data.rs], [1, {}]);
  assert.deepEqual(entries, [{ k: 'build', m: 'boltRifle', mk: 1, c: 30 }, { k: 'build', m: 'landship', mk: 1, c: 15 }, { k: 'base', x: 'B1', v: 1 },
    { k: 'div', x: 'dA', v: 'form' }, { k: 'ready', x: 'dA', v: 5 }, { k: 'div', x: 'dB', v: 'form' }, { k: 'ready', x: 'dB', v: 5 }]);
  /* without the Army Reserve: 8 */
  assert.equal(mustered(4.5).data.div.dA.rd.p, 8);
});

test('the record: a nation’s earlier divisions kept and numbered on; a base of its own takes no free one; no base: loose', () => {
  const old = { div: { D1: { b: 'B0', n: 1, at: 5, s: [{ m: 'boltRifle', x: 1, pk: 3, u: { 1: 3 }, wc: 0 }] } }, rs: { B0: [] }, rv: 7, bm: { B0: 50 }, v: 1, t: 2, reg: 'forbidden' };
  const { data, entries } = mustered(1, {}, old, 'B0', '');
  assert.deepEqual(Object.keys(data.div).sort(), ['D1', 'dA', 'dB']);
  assert.deepEqual([data.div.dA.n, data.div.dB.n, data.div.dA.b], [2, 3, 'B0']);
  assert.deepEqual(data.div.D1, old.div.D1, 'kept as it was');
  assert.deepEqual([data.rv, data.bm, data.v, data.t, data.reg], [8, { B0: 50 }, undefined, undefined, undefined], 'other fields kept; v, t and reg are the writer’s');
  assert.ok(!entries.some(e => e.k === 'base'), 'no free base');
  assert.equal(data.mu.base, undefined);
  const L = mustered(0.1, {}, {}, '', '');
  assert.deepEqual(L.data.div, {}); assert.equal(L.data.mu.loose, true);
  assert.deepEqual(L.entries.map(e => e.k), ['build', 'build'], 'the units sealed, waiting for a base');
  assert.deepEqual(heldOf(L.head, L.data).reserve, { boltRifle: { 1: 1 }, landship: { 1: 1 } });
});

test('property, on real-shaped records: every unit held, and strength after never below strength before', () => {
  const S = { exp: VALS['strength.exp'] }, per = VALS['muster.perBrigade'];
  let seed = 437;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const sizes = [...TYPICAL.nations.map(n => n.brigades), 1, 2, 10, 45, 120, 400, 1500, ...Array.from({ length: 300 }, () => Math.floor(rnd() ** 3 * 3000) + 1)];
  for (const [i, b] of sizes.entries()) {
    const army = b / 10, rec = { name: 'N' + i, loc: { r: 1, c: 1 }, cities: [{ c: 11, nm: 'Cap' }], claims: [{ c: 12, t: 1 }], policies: { reservists: i % 2 === 0, rapidMobilisation: i % 3 === 0 } };
    const { P, data, head } = mustered(army, rec);
    const H = heldOf(head, data);
    assert.deepEqual(H.over, [], `${b} brigades: nothing over the ledger`);
    assert.deepEqual(H.reserve, {}, `${b} brigades: nothing left out of the divisions`);
    const after = H.divs.reduce((t, d) => t + d.s.reduce((u, sl) => u + sl.u.reduce((v, [, c]) => v + c, 0) * expOf(sl.x, S), 0), 0);
    assert.ok(after >= F.brigadesOf(army) * per - 1e-9, `${b} brigades: ${after} against ${F.brigadesOf(army) * per}`);
    assert.equal(after, P.strength);
    /* the divisions' own layout keeps them whole at the base: nothing loose */
    const L = layoutOf(ledgerCounts(head), data, [{ id: 'B1', at: 1000 }]);
    assert.deepEqual(L.loose, {}); assert.equal(Object.keys(L.divs).length, 2);
    assert.equal(Object.values(L.divs).reduce((t, d) => t + d.s.reduce((u, s) => u + s.u[1], 0), 0), P.units);
  }
});

test('mustered already: counted, and left as it is; the report’s totals and lines', () => {
  const rows = [
    { reg: 'a', uid: 'u1', b: 10, units: 10, mix: { boltRifle: 7, landship: 3 }, divs: [5, 5], base: { c: 4, how: 'own' } },
    { reg: 'a', uid: 'u2', b: 2, units: 2, mix: { boltRifle: 1, landship: 1 }, divs: [1, 1], base: { c: 9, how: 'far' } },
    { reg: 'b', uid: 'u3', b: 1, units: 2, mix: { boltRifle: 1, landship: 1 }, divs: [1, 1], base: null, note: 'not on the map' },
    { reg: 'b', uid: 'u4', b: 1, units: 2, mix: {}, divs: [1, 1], base: { have: 'B9' } },
    { reg: 'b', uid: 'u5', b: 9, units: 9, mix: {}, divs: [], base: null, already: true },
  ];
  const t = M.totalsOf(rows);
  assert.deepEqual([t.nations, t.todo, t.already, t.units, t.bases, t.have, t.loose, t.divisions], [5, 4, 1, 16, 2, 1, 1, 6]);
  assert.deepEqual(t.mix, { boltRifle: 9, landship: 5 }); assert.deepEqual(t.how, { own: 1, near: 0, far: 1, any: 0 });
  const lines = M.musterLines({ totals: t, missing: [] });
  assert.match(lines[0], /^4 nations would be mustered: 16 tier I units \(9 boltRifle, 5 landship\) in 6 divisions\.$/);
  assert.match(lines.join(' '), /1 nation is mustered already and left as it is\./);
  assert.match(lines.at(-1), /^Computer nations get theirs in a step of their own\./);
  assert.deepEqual(M.musterLines({ totals: t, missing: ['muster.mix'] }), ['These numbers are not set yet: muster.mix.']);
  assert.equal(M.musterDigest({ rows }), M.musterDigest({ rows: rows.map(r => ({ ...r })) }));
  assert.notEqual(M.musterDigest({ rows }), M.musterDigest({ rows: rows.map((r, i) => (i ? r : { ...r, base: { c: 5, how: 'own' } })) }));
  /* the transaction leaves a mustered nation alone, before it reads anything else of it or writes */
  const src = read('functions/ca-muster-day.js'), tx = src.slice(src.indexOf('export async function musterNation'));
  assert.ok(tx.indexOf("if (plain(army.mu)) return { uid, already: true };") > 0 && tx.indexOf("if (plain(army.mu)) return { uid, already: true };") < tx.indexOf('forcesSet('));
});

test('the go-live step: registered for ca1, which stays unready; the real regions are mustered by it alone', async () => {
  assert.equal(CA_GOLIVE.ca1.steps[0], M.MUSTER_STEP, 'first: the computer nations’ bases keep the gap from the players’');
  assert.equal(CA_GOLIVE.ca1.ready, false, 'ca1’s go-live pull request (1f-18) marks it ready');
  assert.equal(M.MUSTER_STEP.id, 'muster');
  assert.ok(Object.isFrozen(CA_GOLIVE.ca1.steps) && Object.isFrozen(M.MUSTER_STEP));
  for (const k of Object.keys(CA_GOLIVE).filter(k => k !== 'ca1')) assert.deepEqual([...CA_GOLIVE[k].steps], [], k);
  await assert.rejects(M.musterRun(null, { where: 'world' }), e => e.details && e.details.code === 'ca_off');
  await assert.rejects(M.musterAdmin('a', { op: 'nope' }), /Unknown console request/);
  assert.deepEqual(M.MUSTER_PARTS, { ca1: true });
  assert.deepEqual(M.musterRegions('reach'), ['forbidden']);
  assert.ok(M.musterRegions('world').length >= 27 && !M.musterRegions('world').includes('forbidden'));
  /* the dry runs read the numbers read only (a first load after a deploy writes the new version: not in a dry run) */
  const dry = read('functions/ca-muster-day.js').slice(read('functions/ca-muster-day.js').indexOf('export async function musterDry'));
  assert.match(dry.slice(0, 400), /await musterCfgLoad\(\{ read: true \}\)/);
  assert.match(read('functions/ca-config.js'), /export async function caCfgPeek\(now = Date\.now\(\)\) \{\n {2}if \(kept && now - kept\.at < TTL\) return kept\.cfg;\n {2}const s = await defaultDb\(\)\.doc\(CFG_SRV\)\.get\(\)/);
  assert.doesNotMatch(read('functions/ca-config.js').split('export async function caCfgPeek')[1].split('\n}\n')[0], /\.set\(|runTransaction|mirror/);
  /* the step's run names live; the portal musters the Reach alone */
  const src = read('functions/ca-muster-day.js');
  assert.match(src, /run: async ctx => \{\n {4}const r = await musterRun\(ctx\.db, \{ where: 'world', live: true, now: Date\.now\(\) \}\);/);
  assert.match(src, /const r = await musterRun\(db, \{ where: 'reach' \}\);/);
  assert.equal((src.match(/musterRun\([^)]*live: true/g) || []).length, 1, 'one caller names live: the step');
});

test('the free move: Muster Day’s base, once, inside its week', () => {
  const b = { mu: true, mvu: 100 };
  assert.equal(M.moveWhy(b, 50), '');
  assert.equal(M.moveWhy(b, 101), 'ca_mv_late');
  assert.equal(M.moveWhy({ ...b, mvd: 60 }, 70), 'ca_mv_done');
  assert.equal(M.moveWhy({ mvu: 100 }, 50), 'ca_mv_not');
  assert.equal(M.moveWhy(null, 50), 'ca_mv_not');
  assert.deepEqual(M.moveInput({ id: 'B1', c: 4 }), { id: 'B1', c: 4 });
  for (const d of [{}, { id: 'B1' }, { id: 'B 1', c: 4 }, { id: 'B1', c: -1 }, { id: 'B1', c: 1.5 }]) assert.throws(() => M.moveInput(d), e => e.details.code === 'ca_mv_bad');
  assert.equal(M.MUSTER_MOVE_DAYS, 7);
});

test('the ops: the free move is ca1’s, paced and dispatched; the portal’s are the admins’', () => {
  assert.ok(CA_OPS.ca1.includes('caBaseMove')); assert.equal(caPartOf('caBaseMove'), 'ca1');
  assert.deepEqual([...M.MUSTER_OPS], ['caBaseMove']); assert.ok(M.isMusterOp('caBaseMove') && !M.isMusterOp('caBase'));
  const civic = read('functions/civic.js');
  assert.match(civic, /import \{ caBaseMoveOp, isMusterOp \} from '\.\/ca-muster-day\.js';/);
  assert.match(civic, /^ {2}if \(!CIVIC_OPS\.has\(op\).* && !isMusterOp\(op\).*\) throw new HttpsError\('invalid-argument', 'Unknown request\.'\);$/m);
  /* its pace entry, wherever it stands in the list (the commanders' of #801 may follow it) */
  assert.match(civic, /\.\.\.\(isMusterOp\(op\) \? \[\['cmv:' \+ uid, 5, 1 \/ 5\]\] : \[\]\)(,|\]\);)/);
  const gate = civic.indexOf('await caGateOp(getFirestore(), req.auth, op);'), op = civic.indexOf('if (isMusterOp(d.op)) return caBaseMoveOp(db, req.auth, d);');
  assert.ok(gate > 0 && op > gate, 'behind the gate');
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /const CA_OPS=caEach\(k=>k==='ca1'\?\[[^\]]*'caBaseMove'[^\]]*\]:\[\]\)/);
  const admin = read('functions/admin.js'), only = admin.indexOf("if (req.auth.token.admin !== true) {"), at = admin.indexOf('if (MUSTER_ADMIN_OPS.includes(d.op)) return musterAdmin(actor, d);');
  assert.ok(only > 0 && at > only, 'below the admins-only line');
  assert.deepEqual([...M.MUSTER_ADMIN_OPS], ['caMusterDry', 'caMuster']);
});

test('the page: dark, and the free move checked as a founding is', () => {
  const p = read('game/parts/js/2026-12-20-ca-muster.js');
  assert.match(p, /MAP_PANEL\.push\(ctx=>\{\n {2}const c=ctx&&ctx\.cell;if\(!\(c>=0\)\|\|!caHere\('ca1'\)/);
  assert.match(p, /<section class="cab-panel cam-move" data-ca="ca1"/);
  assert.match(p, /if\(!el\|\|!S\.nation\|\|!caHere\('ca1'\)\)return;/);
  assert.match(p, /api\.request\(\{op:'caBaseMove',id:b\.id,c\}\)/);
  assert.match(p, /CAB\.mine=cabMine\(\)\.filter\(x=>x\.id!==b\.id\);return cabSpotWhy\(c,T,now\);/, 'the founding’s rules, as if it stood nowhere');
  assert.match(p, /function camMovable\(b,now\)\{return !!b&&b\.mu===true&&!\(b\.mvd>0\)&&b\.mvu>0&&now<=b\.mvu;\}/, 'the server’s moveWhy');
  assert.match(p, /adminRequest\(\{op:'caMusterDry',where:CAMD\.where\}\)/);
  assert.match(p, /if\(a==='cam-go'&&CAMD\.dry&&CAMD\.ask&&CAMD\.dry\.where==='reach'\)/, 'the portal musters the Reach alone');
  assert.ok(!read('game/eager-parts.txt').includes('2026-12-20-ca-muster'), 'lazy by default');
});
