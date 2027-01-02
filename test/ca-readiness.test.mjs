// Readiness grades for every division (#802; functions/ca-ready-core.js, functions/ca-ready.js, docs/ca-readiness.md).
// This checks that:
//   - each grade's points and minutes are the config's (part ca1), with the Army Reserve and the "+3 bonus" at most once
//     a division each, and Rapid Mobilisation, research and a Drill Ground at the base bringing points back sooner;
//   - points come back one a step from when they were counted, up to the most, and a full division counts from now;
//   - a raise's price (gold bars at grade V) and needs: a Drill Ground at the base for III, a Training Range at a Fort for
//     IV, a Staff HQ for V; the points held are counted up first and kept;
//   - a raise's payment counts as spent on its base, on the server and the page alike;
//   - divisions keep their readiness through every change (functions/ca-div-core.js);
//   - the op is ca1's, behind the gate, paced, and sealed in the ledger with a kind of its own;
//   - the game runs the same rules (the lazy page careadycore is current), and each division card shows its readiness
//     and raises it: the price set aside first, refused here with the server's words before anything is sent.
// On the emulators: test/ca-readiness-store.test.mjs (test:admin). In a browser: test/ca-base-e2e.mjs.
//   node --test test/ca-readiness.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as R from '../functions/ca-ready-core.js';
import * as O from '../functions/ca-ready.js';
import * as D from '../functions/ca-div-core.js';
import * as V from '../functions/ca-base-levels.js';
import { rsWar } from '../functions/research-rules.js';
import { LEDGER_KINDS } from '../functions/ca-ledger.js';
import { CA_OPS, caPartOf } from '../functions/ca-gate.js';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-ready-lazy.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = v => JSON.parse(JSON.stringify(v));
const VALS = Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def]));
const MIN = 60000;
/* a base: its level and what stands there (key → level) */
const base = (id = 'B1', lv = 1, bb = {}, more = {}) => ({ id, lv, at: 1, nm: 'Fort Ardent', reg: 'forbidden', bb: Object.fromEntries(Object.entries(bb).map(([k, l]) => [k, { lv: l, pays: [] }])), ...more });
const div = (gr, p = 0, t = 0, more = {}) => ({ b: 'B1', n: 1, at: 0, ...(gr ? { rd: { gr, p, t } } : {}), s: [], ...more });

test('the config: each grade’s points and minutes, the bonuses, and a raise’s price, part ca1', () => {
  for (const k of R.RD_KEYS) assert.ok(SCHEMA.entries[k] && SCHEMA.entries[k].part === 'ca1', k);
  assert.deepEqual(VALS['ready.points'], [3, 4, 5, 6, 8]);
  assert.deepEqual(VALS['ready.minutes'], [30, 25, 20, 15, 12]);
  assert.equal(VALS['ready.reserve'], 1); assert.equal(VALS['ready.extra'], 1); assert.equal(VALS['ready.rapid'], 0.2);
  for (const r of R.RD_RES) { const e = SCHEMA.entries['ready.cost.' + r]; assert.equal(e.issue, 802); assert.deepEqual(e.len, [4, 4]); assert.equal(e.rising, true); }
  assert.deepEqual(VALS['ready.gold'], [0, 0, 0, 2], 'gold bars at grade V alone');
  assert.equal(SCHEMA.entries['ready.extra'].issue, 802);
});

test('each grade: its points, one more with the Army Reserve and one with the +3 bonus, at most once each', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(g => R.rdMax(VALS, g, {})), [3, 4, 5, 6, 8]);
  assert.deepEqual([1, 2, 3, 4, 5].map(g => R.rdMax(VALS, g, { reserve: true })), [4, 5, 6, 7, 9]);
  assert.deepEqual([1, 2, 3, 4, 5].map(g => R.rdMax(VALS, g, { reserve: true, extra: true })), [5, 6, 7, 8, 10]);
  assert.equal(R.rdMax(VALS, 0, {}), null); assert.equal(R.rdMax(VALS, 6, {}), null);
  assert.equal(R.rdMax({}, 1, {}), null, 'not without the numbers');
  /* the mods made whole: only true counts, the cut kept within 0 and 0.9 */
  assert.deepEqual(R.rdMods({ reserve: 1, rapid: 'yes', extra: true, cut: 2 }), { reserve: false, rapid: false, extra: true, cut: 0.9 });
  assert.deepEqual(R.rdMods(null), { reserve: false, rapid: false, extra: false, cut: 0 });
});

test('the wait for a point: the grade’s minutes, shorter with Rapid Mobilisation, research and a Drill Ground at its base', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(g => R.rdStep(VALS, g, {}, 0)), [30, 25, 20, 15, 12].map(m => m * MIN));
  assert.deepEqual([1, 2, 3, 4, 5].map(g => R.rdStep(VALS, g, { rapid: true }, 0) / MIN), [24, 20, 16, 12, 9.6], 'as the specification’s table');
  assert.equal(R.rdStep(VALS, 1, { cut: 0.1 }, 0), 27 * MIN, 'research');
  assert.equal(R.rdStep(VALS, 1, { rapid: true, cut: 0.1 }, 0.2), Math.round(30 * MIN * 0.8 * 0.9 * 0.8), 'each a share of what is left');
  assert.equal(R.rdStep(VALS, 1, { rapid: true, cut: 0.9 }, 0.9), Math.round(30 * MIN * 0.1), 'never below a tenth');
  /* the Drill Ground at the division's base, by its level (bb.fast, #799) */
  assert.equal(R.rdFast(VALS, base('B1', 1)), 0);
  assert.deepEqual([1, 2, 3, 4, 5].map(l => R.rdFast(VALS, base('B1', 5, { drill: l }))), [0.2, 0.22, 0.24, 0.27, 0.3]);
  assert.equal(R.rdFast(VALS, null), 0);
  assert.equal(R.rdStep(VALS, 1, {}, R.rdFast(VALS, base('B1', 1, { drill: 1 }))), 24 * MIN);
  assert.equal(R.rdStep({}, 1, {}, 0), null);
});

test('points come back one a step from when they were counted, up to the most; a full division counts from now', () => {
  const S = 30 * MIN;
  assert.deepEqual(R.rdOf(div(0)), { gr: 1, p: 0, t: 0 }, 'none kept: grade I, empty from its forming');
  assert.deepEqual(R.rdOf({ at: 500, rd: { gr: 9, p: 2, t: 1 } }), { gr: 1, p: 0, t: 500 }, 'a grade out of range is none');
  assert.deepEqual(R.rdNow(R.rdOf(div(0)), 3, S, 0), { p: 0, t: 0, next: S });
  assert.deepEqual(R.rdNow(R.rdOf(div(0)), 3, S, S - 1), { p: 0, t: 0, next: S });
  assert.deepEqual(R.rdNow(R.rdOf(div(0)), 3, S, 2 * S + 5), { p: 2, t: 2 * S, next: 3 * S });
  assert.deepEqual(R.rdNow(R.rdOf(div(0)), 3, S, 3 * S), { p: 3, t: 3 * S, next: null });
  assert.deepEqual(R.rdNow({ gr: 2, p: 1, t: 1000 }, 4, S, 1000 + 10 * S), { p: 4, t: 1000 + 10 * S, next: null });
  assert.deepEqual(R.rdNow({ gr: 2, p: 5, t: 1000 }, 4, S, 2000), { p: 4, t: 2000, next: null }, 'more than it may hold now: cut to the most');
  assert.deepEqual(R.rdNow({ gr: 1, p: 1, t: 5000 }, 3, S, 4000), { p: 1, t: 5000, next: 5000 + S }, 'a clock behind adds nothing');
  assert.deepEqual(R.rdNow({ gr: 1, p: 1, t: 0 }, null, S, 9e9), { p: 1, t: 0, next: null }, 'without the numbers, as kept');
  /* the page's view, in the Forbidden Reach's time: four times as fast */
  assert.deepEqual(R.rdView(VALS, div(0), {}, 0, ms => Math.round(ms / 4), 2 * S / 4 + 1), { gr: 1, p: 2, max: 3, next: 3 * S / 4, step: S / 4 });
});

test('a raise: its price, gold bars at V; what each grade needs; the points counted up first and kept', () => {
  assert.deepEqual(R.rdPrice(VALS, 2), { timber: 100, iron: 70, goods: 20 });
  assert.deepEqual(R.rdPrice(VALS, 3), { timber: 200, iron: 140, goods: 45 });
  assert.deepEqual(R.rdPrice(VALS, 4), { timber: 380, iron: 270, goods: 90 });
  assert.deepEqual(R.rdPrice(VALS, 5), { timber: 650, iron: 460, goods: 170, gold: 2 });
  for (const to of [0, 1, 6, 2.5]) assert.equal(R.rdPrice(VALS, to), null, String(to));
  const B1 = base('B1', 1), bases = [B1];
  assert.equal(R.rdWhy(VALS, null, B1, bases), 'ca_rd_none');
  assert.equal(R.rdWhy(VALS, div(0), null, bases), 'ca_rd_base');
  assert.equal(R.rdWhy(VALS, div(0), B1, bases), '', 'grade II needs only its price');
  assert.equal(R.rdWhy({}, div(0), B1, bases), 'ca_rd_cfg');
  assert.equal(R.rdWhy(VALS, div(2), B1, bases), 'ca_rd_drill');
  assert.equal(R.rdWhy(VALS, div(2), base('B1', 1, { drill: 1 }), bases), '');
  assert.equal(R.rdWhy(VALS, div(3), base('B1', 2, { drill: 1, range: 1 }), bases), 'ca_rd_range', 'a Camp is no Fort');
  assert.equal(R.rdWhy(VALS, div(3), base('B1', 3, { drill: 1 }), bases), 'ca_rd_range', 'a Fort with no Training Range');
  assert.equal(R.rdWhy(VALS, div(3), base('B1', 3, { range: 1 }), bases), '');
  assert.equal(R.rdWhy(VALS, div(4), base('B1', 3, { range: 1 }), bases), 'ca_rd_staff');
  assert.equal(R.rdWhy(VALS, div(4), base('B1', 3), [base('B1', 3), base('B2', 1, { staff: 1 })]), '', 'a Staff HQ at any of its bases');
  assert.equal(R.rdWhy(VALS, div(5), base('B1', 5, { staff: 1 }), bases), 'ca_rd_top');
  /* counted up at the grade it had, then kept */
  const S = 30 * MIN;
  assert.deepEqual(R.rdRaise(div(0), 3, S, 1.5 * S), { gr: 2, p: 1, t: S });
  assert.deepEqual(R.rdRaise(div(1, 3, 0), 3, S, 7 * S), { gr: 2, p: 3, t: 7 * S }, 'full: it keeps its points, and its new grade holds one more');
  assert.deepEqual(R.rdRaise(div(4, 2, 100), 9, 12 * MIN, 100), { gr: 5, p: 2, t: 100 });
  for (const code of Object.keys(R.RD_WHY)) assert.ok(code.startsWith('ca_rd_') && R.RD_WHY[code].length > 5, code);
});

test('a raise’s payment is spent: kept on its base, on the server and on the page alike', () => {
  const b = { pay: 'cbFOUND00001', bb: { drill: { lv: 1, pays: ['cbDRILL00001'] } }, rdp: ['cbRAISE00001', 'junk', 5, 'cbRAISE00002'] };
  assert.deepEqual(R.rdPays(b), ['cbRAISE00001', 'cbRAISE00002']);
  assert.deepEqual(V.basePays(b), ['cbFOUND00001', 'cbDRILL00001', 'cbRAISE00001', 'cbRAISE00002']);
  const many = { rdp: Array.from({ length: 25 }, (_, i) => 'cbR' + String(i).padStart(9, '0')) };
  assert.equal(R.rdPays(many).length, R.RD_PAYS_MAX); assert.equal(R.rdPays(many)[0], 'cbR000000005', 'the last ones');
  const src = read('game/parts/js/2026-12-18-ca-bases.js'), m = src.match(/function cabPays\(b\)\{[\s\S]*?return out;\}/);
  const pagePays = vm.runInNewContext('(' + m[0] + ')');
  for (const x of [b, many, {}, null, { rdp: 'cbRAISE00001' }]) assert.deepEqual(J(pagePays(x)), J(V.basePays(x)), JSON.stringify(x));
  /* and the page's payment flow takes a raise's answer as done */
  assert.match(src, /if\(!r\|\|!r\.ok\|\|!\(r\.base\|\|r\.rd\|\|r\.al\|\|r\.dl\|\|r\.ask\)\)\{cabSettleSoon\(\);say\(fail\);return null;\}/);
});

test('the requests are checked before anything is read', () => {
  assert.deepEqual(R.rdInput({ rv: 3, d: 'D1', pay: 'cbAAAAAAAAAA', junk: 1 }), { rv: 3, d: 'D1', pay: 'cbAAAAAAAAAA' });
  for (const q of [null, {}, { rv: -1, d: 'D1', pay: 'cbAAAAAAAAAA' }, { rv: 1.5, d: 'D1', pay: 'cbAAAAAAAAAA' }, { rv: 0, d: 'D/1', pay: 'cbAAAAAAAAAA' },
    { rv: 0, d: '__proto__', pay: 'cbAAAAAAAAAA' }, { rv: 0, d: 'D1' }, { rv: 0, d: 'D1', pay: 'x' }, { rv: 0, d: 'x'.repeat(41), pay: 'cbAAAAAAAAAA' }])
    assert.equal(R.rdInput(q), null, JSON.stringify(q));
});

test('what a nation’s saved record gives every division: its policies, research and the +3 bonus', () => {
  const now = 1e12;
  assert.deepEqual(O.rdModsOf({}, now), { reserve: false, rapid: false, extra: false, cut: 0 });
  assert.deepEqual(O.rdModsOf({ policies: { reservists: true, rapidMobilisation: true } }, now), { reserve: true, rapid: true, extra: false, cut: 0 });
  assert.equal(O.rdModsOf({ vet: { k: 'res', t: now - 1, u: now + 1 } }, now).extra, true, 'veterans in the reserve: the +3 bonus');
  assert.equal(O.rdModsOf({ vet: { k: 'res', t: now - 2, u: now - 1 } }, now).extra, false, 'not once they are gone');
  const rec = { nrp: { k: 'zzzzzzzz' } };
  assert.equal(O.rdModsOf(rec, now).cut, Math.min(R.RD_CUT_MAX, rsWar(rec).rcut || 0), 'research, as the referee reads it');
  assert.deepEqual(O.rdModsOf(null, now), { reserve: false, rapid: false, extra: false, cut: 0 });
});

test('divisions keep their readiness through every change, and drop one that is not well formed', () => {
  const counts = { boltRifle: { 1: 60 } }, bases = [{ id: 'B1', at: 1, lv: 2 }];
  const army = { div: { D1: { b: 'B1', n: 1, at: 5, rd: { gr: 3, p: 2, t: 99 }, s: [] }, D2: { b: 'B1', n: 2, at: 6, rd: { gr: 7, p: 1, t: 1 }, s: [] } },
    rs: { B1: [{ m: 'boltRifle', x: 0, pk: 60, u: { 1: 60 }, wc: 0 }] }, rv: 4 };
  const L = D.layoutOf(counts, army, bases);
  assert.deepEqual(L.divs.D1.rd, { gr: 3, p: 2, t: 99 });
  assert.equal(L.divs.D2.rd, undefined, 'grade 7 is none');
  assert.deepEqual(D.layoutRecord(L).div.D1.rd, { gr: 3, p: 2, t: 99 }, 'written back');
  const lim = { cat: { boltRifle: { branch: 'infantry', tier: 1 } }, slots: 4, cap: { infantry: 60 }, divs: { B1: 2 } };
  const M = D.divMove(L, { from: { b: 'B1', i: 0 }, to: { d: 'D1' }, u: { 1: 10 } }, lim);
  assert.deepEqual(D.layoutRecord(M).div.D1.rd, { gr: 3, p: 2, t: 99 }, 'a move keeps it');
  assert.equal(D.layoutRecord(D.divDisband(L, { d: 'D2' })).div.D1.rd.gr, 3);
  const F = D.divForm(D.divDisband(L, { d: 'D2' }), { b: 'B1', take: [{ i: 0, u: { 1: 5 } }], id: 'D3', at: 7 }, lim);
  assert.equal(F.divs.D3.rd, undefined, 'a new division has none: grade I, empty from its forming');
  assert.deepEqual(R.rdOf(F.divs.D3), { gr: 1, p: 0, t: 7 });
  assert.equal(D.rdKept({ gr: 2, p: 41, t: 1 }), null); assert.equal(D.rdKept({ gr: 2, p: 1, t: 'x' }), null);
});

test('the op: ca1’s, behind the gate in the callable, paced, and sealed with a kind of its own', () => {
  assert.deepEqual([...O.RD_OPS], ['caReadyUp']);
  assert.ok(CA_OPS.ca1.includes('caReadyUp')); assert.equal(caPartOf('caReadyUp'), 'ca1');
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /const CA_OPS=caEach\(k=>k==='ca1'\?\['caResolve'(,'[A-Za-z]+')*,'caReadyUp'(,'[A-Za-z]+')*\]:\[\]\)/);
  const civic = read('functions/civic.js'), gate = civic.indexOf('await caGateOp(getFirestore(), req.auth, op);'), op = civic.indexOf('if (isReadyOp(d.op)) return caReadyOp(db, req.auth, d);');
  assert.ok(gate > 0 && op > gate, 'the gate comes first');
  assert.match(civic, /^  if \(!CIVIC_OPS\.has\(op\).* && !isReadyOp\(op\) .*\) throw new HttpsError\('invalid-argument', 'Unknown request\.'\);$/m);
  assert.match(civic, /\.\.\.\(isReadyOp\(op\) \? \[\['crd:' \+ uid, 10, 1 \/ 5\]\] : \[\]\)/);
  assert.deepEqual(J(LEDGER_KINDS.ready), { type: 'record', n: 'readiness grade' });
  const src = read('functions/ca-ready.js');
  assert.match(src, /ledgerSeal\(tx, L, \{ reg, parts, o: RD_OP, entries: \[\{ k: 'ready', x: q\.d, v: to \}\], now \}\);/);
  assert.match(src, /if \(q\.rv !== rv\) throw refuse\('ca_rd_stale', \{ rv \}\);/, 'a page drawn from an older record is refused');
  assert.match(src, /if \(bases\.some\(b => basePays\(b\)\.includes\(q\.pay\)\) \|\| armyPays\(army\)\.includes\(q\.pay\)\) throw refuse\('ca_rd_spent'\);\n    if \(!basePaid\(rec\[BASE_ESC\], q\.pay, price\)\) throw refuse\('ca_rd_unpaid', \{ price \}\);/);
  assert.match(src, /step = regionMs\(reg, rdStep\(/, 'the region’s own time');
});

/* ── the game's half ── */
const LZ = read(LAZY);
function lazy(src, name, G = {}) {
  const box = { window: {} };
  vm.createContext(box);
  vm.runInContext(src, box);
  return box.window.EdictumLazy[name](G);
}
test('the game runs the same rules: the lazy page is current, and answers as the module does', () => {
  assert.equal(LZ, lazyNow(), `${LAZY} is not current: run node tools/ca-ready-lazy.mjs`);
  const K = lazy(LZ, 'careadycore', {});
  assert.deepEqual(J(K.RD_KEYS), J(R.RD_KEYS)); assert.deepEqual(J(K.RD_WHY), J(R.RD_WHY));
  const mods = [{}, { reserve: true }, { rapid: true, extra: true, cut: 0.05 }];
  for (let g = 1; g <= 5; g++) for (const m of mods) {
    assert.equal(K.rdMax(VALS, g, m), R.rdMax(VALS, g, m)); assert.equal(K.rdStep(VALS, g, m, 0.22), R.rdStep(VALS, g, m, 0.22));
    assert.deepEqual(J(K.rdPrice(VALS, g)), J(R.rdPrice(VALS, g)));
  }
  for (const [d, b] of [[div(0), base()], [div(2), base()], [div(3), base('B1', 3, { range: 1 })], [div(5), base()]])
    assert.equal(K.rdWhy(VALS, d, b, [b]), R.rdWhy(VALS, d, b, [b]));
  assert.deepEqual(J(K.rdNow({ gr: 1, p: 0, t: 0 }, 3, 1000, 2500)), J(R.rdNow({ gr: 1, p: 0, t: 0 }, 3, 1000, 2500)));
});

/* the page: the lazy cadivs with what the game lends it, in a sandbox */
const CAB_LV = ['', 'Outpost', 'Camp', 'Fort', 'Garrison', 'Command Base'];
function page({ mine = [base('B1', 1)], army = { div: { D1: div(0, 0, 0, { at: 0 }) }, rs: {}, rv: 3 }, stock = { timber: 999, iron: 999, goods: 999, gold: 9 }, nation = {}, answer = null, acts = true } = {}) {
  const DC = lazy(read('game/lazy/cadivcore.js'), 'cadivcore', {}), K = lazy(LZ, 'careadycore', {}), sent = [], paid = [], toasts = [];
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const reply = d => (answer ? answer(d) : { ok: true, rv: d.rv + 1, id: d.d, rd: { gr: 2, p: 0, t: 1 }, grade: 'II' });
  const CAB = { mine, busy: false }, CDV = { army, head: { u: {} }, busy: false, msg: '', ui: {}, err: '' };
  const lack = P => Object.entries(P).filter(([k, v]) => (stock[k] || 0) < v).map(([k, v]) => (v - (stock[k] || 0)) + ' ' + k);
  const pol = n => (n && n.policies) || {};
  const G = { caPzOn: () => null, S: { nation: { name: 'Ownerland', ...nation }, view: 'cities' }, CDV, CAB, CAB_LV, esc, render: () => { W.renders++; }, toast: t => toasts.push(t),
    caCfg: k => VALS[k], cabMine: () => CAB.mine, cabActs: () => acts,
    cabPaid: async (P, ask) => { paid.push(J(P)); CAB.busy = false; return ask(d => { sent.push(J({ ...d, pay: 'cbPAID000001' })); return reply(d); }); },
    cabLack: P => lack(P), cabCost: P => Object.entries(P).map(([k, v]) => v + ' ' + k).join(', '), fmtWait: ms => Math.round(ms / MIN) + ' min',
    pol, maxReady: n => 14 + (pol(n).reservists ? 4 : 0) + (n.vet ? 1 : 0), READY_BASE: 14, RESERVE_READY: 4, rsFxN: n => ({ rcut: n.rc || 0 }),
    regMs: ms => Math.round(ms / 4), lzMod: n => (n === 'cadivcore' ? DC : n === 'careadycore' ? K : null) };
  const box = { window: {}, document: { getElementById: () => null } };
  vm.createContext(box);
  vm.runInContext(read('game/lazy/cadivs.js'), box);
  const W = { CAB, CDV, sent, paid, toasts, renders: 0, ui: box.window.EdictumLazy.cadivs(G) };
  return W;
}
test('the card: a division’s grade, its points and the next, and the next grade’s price, what it holds and how fast', () => {
  const now = Date.now(), W = page({ army: { div: { D1: div(1, 1, now - 2 * MIN) }, rs: {}, rv: 3 } });
  const h = W.ui.section();
  /* grade I in the Reach: a point every 30 minutes of its time, 7.5 real; one held, the next in 5.5 minutes */
  assert.match(h, /<p class="cdv-rd"><b>Readiness<\/b> <span class="chip">Grade I<\/span> 1 of 3 points <span class="hint">· the next in (5|6) min<\/span><\/p>/);
  assert.match(h, /data-cdv="rd-up" data-id="D1">Raise to grade II<\/button> <span class="hint">100 timber, 70 iron, 20 goods; 4 points, one back every 6 min<\/span><\/p>/);
  /* grade II at a base with no Drill Ground: the button, and why not */
  const W2 = page({ army: { div: { D1: div(2, 4, now) }, rs: {}, rv: 3 } }), h2 = W2.ui.section();
  assert.match(h2, /Grade II<\/span> 4 of 4 points <span class="hint">· full<\/span>/);
  assert.match(h2, /data-id="D1" disabled>Raise to grade III<\/button>.*Grade III needs a Drill Ground at the division’s base\./);
  /* the Army Reserve and veterans: one point more each; Rapid Mobilisation sooner */
  const W3 = page({ army: { div: { D1: div(1, 0, now) }, rs: {}, rv: 3 }, nation: { policies: { reservists: true, rapidMobilisation: true }, vet: { k: 'res' } } });
  assert.deepEqual(J(W3.ui.rdModsNow()), { reserve: true, rapid: true, extra: true, cut: 0 });
  assert.match(W3.ui.section(), /0 of 5 points/);
  /* the top grade: no button; a looker-on: none either */
  assert.doesNotMatch(page({ army: { div: { D1: div(5, 8, now) }, rs: {}, rv: 3 } }).ui.section(), /data-cdv="rd-up"/);
  assert.doesNotMatch(page({ acts: false }).ui.section(), /data-cdv="rd-up"/);
  /* short of materials */
  assert.match(page({ stock: { timber: 50, iron: 999, goods: 999 } }).ui.section(), /data-id="D1" disabled>Raise to grade II<\/button>.*You need 50 timber more\./);
});

test('a raise: the price set aside, then the op with the record’s revision; the answer kept; refused here before anything is sent', async () => {
  const W = page();
  await W.ui.raise('D1');
  assert.deepEqual(W.paid, [{ timber: 100, iron: 70, goods: 20 }]);
  assert.deepEqual(W.sent, [{ op: 'caReadyUp', rv: 3, d: 'D1', pay: 'cbPAID000001' }]);
  assert.deepEqual(J(W.CDV.army.div.D1.rd), { gr: 2, p: 0, t: 1 }); assert.equal(W.CDV.army.rv, 4);
  assert.deepEqual(W.toasts, ['The 1st Division is at readiness grade II now.']);
  assert.equal(W.CDV.busy, false); assert.equal(W.CAB.busy, false);
  /* refused here, nothing sent: no Drill Ground for III, short of materials, no such division, at the top */
  const none = async (opt, id, re) => { const X = page(opt); await X.ui.raise(id); assert.deepEqual(X.sent, []); assert.deepEqual(X.paid, []); assert.match(X.CDV.msg, re); };
  await none({ army: { div: { D1: div(2) }, rs: {}, rv: 1 } }, 'D1', /Grade III needs a Drill Ground/);
  await none({ stock: { timber: 0, iron: 0, goods: 999 } }, 'D1', /^You need 100 timber and 70 iron more\.$/);
  await none({}, 'D9', /No such division of yours/);
  await none({ army: { div: { D1: div(5) }, rs: {}, rv: 1 } }, 'D1', /grade V, the highest/);
  /* busy: nothing at all */
  const B = page(); B.CAB.busy = true; await B.ui.raise('D1'); assert.deepEqual(B.sent, []);
  /* the server refused: the page's payment flow said why, and nothing is kept */
  const F = page({ answer: () => ({ ok: false }) }); await F.ui.raise('D1');
  assert.equal(F.CDV.army.div.D1.rd, undefined); assert.equal(F.CDV.army.rv, 3);
});

test('the stub: the divisions section waits for the readiness rules too, and the click is gated', () => {
  const part = read('game/parts/js/2026-12-19-ca-divisions.js');
  assert.match(part, /const c=lzMod\('cadivcore'\),u=lzMod\('cadivs'\),r=lzMod\('careadycore'\);x=c&&u&&r\?u\.section\(\):/);
  assert.match(part, /lzWait\(!c\?'cadivcore':!u\?'cadivs':'careadycore','your divisions'\)/);
  assert.match(read('game/lazy/cadivs.js'), /if \(a === 'rd-up'\) \{ raise\(el\.dataset\.id \|\| ''\); return; \}/);
});
