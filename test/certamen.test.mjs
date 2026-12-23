// Certamen's rules (functions/certamen-core.js): the weekly calendar, the seasons and their order, what an entry keeps
// of a nation, the masked copy voters see, the ballot and the places; and the game's page, which repeats the calendar,
// the numbers and the copy (game/edictum.html, section "Certamen").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { CT, CT_KEYS, CT_ANON, CT_ANN, ctAnnId, ctAnnText, CT_ROOMS, ctOffice, ctHas, CT_OFC_ACH, CT_SUS, ctOk, ctEd, ctTimes, ctClock, ctPhase, roman, ctSeasonOrder, ctSeasonOk, ctPlanFill, ctWhere, ctPlanCheck, ctSnap, ctShop, ctMask, ctOpt, ctAllow, ctBallot, ctRank, ctPrize, ctSuspect } from '../functions/certamen-core.js';
import { entitlement } from '../functions/shop-core.js';
import { gameSource } from '../game/source.mjs';

const DAY = 86400000, H = 3600000;
const id = i => ('e' + String(i).padStart(3, '0')).padEnd(20, 'x');

test('one edition a week from Saturday 5 December 2026: entries to Wednesday, voting to Saturday, the next at noon', () => {
  assert.equal(CT.START, Date.UTC(2026, 11, 5, 12)); assert.equal(new Date(CT.START).getUTCDay(), 6, 'a Saturday');
  const t = ctTimes(1);
  assert.deepEqual(t, { open: Date.UTC(2026, 11, 5, 12), close: Date.UTC(2026, 11, 9), end: Date.UTC(2026, 11, 12), next: Date.UTC(2026, 11, 12, 12) });
  assert.equal(new Date(t.close).getUTCDay(), 3, 'entries close on a Wednesday at midnight'); assert.equal(new Date(t.end).getUTCDay(), 6, 'voting closes on Saturday at midnight');
  assert.equal(ctTimes(2).open, t.next);
  assert.equal(ctEd(Date.UTC(2026, 11, 1)), 1, 'before the first opens it is Edition I');
  assert.equal(ctEd(t.open), 1); assert.equal(ctEd(t.next - 1), 1, 'the results stand until noon'); assert.equal(ctEd(t.next), 2);
  assert.equal(ctClock(1, t.open - 1), 'scheduled'); assert.equal(ctClock(1, t.open), 'entries'); assert.equal(ctClock(1, t.close - 1), 'entries');
  assert.equal(ctClock(1, t.close), 'voting'); assert.equal(ctClock(1, t.end - 1), 'voting'); assert.equal(ctClock(1, t.end), 'finalising');
  assert.equal(ctPhase(1, t.end, ''), 'finalising'); assert.equal(ctPhase(1, t.end, 'results'), 'results'); assert.equal(ctPhase(1, t.end, 'archived'), 'archived');
  assert.equal(ctPhase(1, t.open, 'cancelled'), 'cancelled'); assert.equal(ctPhase(1, t.open, 'results'), 'entries', 'the clock rules until the end');
  for (let x = CT.START; x < CT.START + 400 * DAY; x += 5 * H + 17) { const e = ctEd(x), w = ctTimes(e); assert.ok(w.open <= x && x < w.next, new Date(x).toISOString()); }
  for (let e = 1; e < 200; e++) { const w = ctTimes(e); assert.equal(new Date(w.open).getUTCDay(), 6); assert.equal(new Date(w.open).getUTCHours(), 12); }
  assert.ok(ctOk(1) && ctOk(99999)); for (const bad of [0, -1, 1.5, '3', null, 100000]) assert.ok(!ctOk(bad), String(bad));
  assert.deepEqual([1, 4, 9, 14, 40, 49, 90, 400, 1994].map(roman), ['I', 'IV', 'IX', 'XIV', 'XL', 'XLIX', 'XC', 'CD', 'MCMXCIV']);
});

test('Season I runs in the given order; each season after is a neighbour swap or two from it, never repeating a week', () => {
  assert.deepEqual([...CT.CATS], ['sedes', 'scutum', 'vexillum', 'scriptura', 'moneta', 'persona', 'diploma']);
  const { plan, added } = ctPlanFill(null, 1);
  assert.ok(added); assert.deepEqual(plan.s[1], { e: 1, c: [...CT.CATS] }); assert.ok(plan.s[2], 'the season after is written ahead');
  assert.deepEqual(ctWhere(plan, 1), { s: 1, w: 1, c: 'sedes' }); assert.deepEqual(ctWhere(plan, 4), { s: 1, w: 4, c: 'scriptura' }); assert.deepEqual(ctWhere(plan, 7), { s: 1, w: 7, c: 'diploma' });
  assert.equal(ctWhere(plan, 8).s, 2); assert.equal(ctWhere(plan, 8).w, 1);
  const big = ctPlanFill(plan, 400).plan;
  let prev = null;
  for (const k of Object.keys(big.s).map(Number).sort((a, b) => a - b)) {
    const S = big.s[k], c = S.c;
    assert.ok(ctSeasonOk(c), 'every category once in season ' + k);
    assert.equal(S.e, 1 + (k - 1) * 7);
    if (k > 1) {
      const moved = c.map((x, i) => Math.abs(CT.CATS.indexOf(x) - i));
      assert.ok(Math.max(...moved) <= 1, 'no category moves more than a week: season ' + k);
      const swaps = moved.filter(Boolean).length / 2;
      assert.ok(swaps >= 1 && swaps <= CT.MAX_SWAPS, `one or two swaps in season ${k}: ${c}`);
      assert.notDeepEqual(c, prev, 'not the same as the season before: ' + k);
      assert.notEqual(c[0], prev[prev.length - 1], 'never the same category two weeks running across seasons: ' + k);
    }
    for (let i = 1; i < c.length; i++) assert.notEqual(c[i], c[i - 1]);
    prev = c;
  }
  assert.ok(ctWhere(big, 400) && ctWhere(big, 407), 'the season after edition 400’s exists');
  /* filling never changes a written season, and adds nothing when nothing is due */
  const edited = { s: { ...big.s, 3: { e: 15, c: ['diploma', ...CT.CATS.slice(0, 6)] } } };
  assert.deepEqual(ctPlanFill(edited, 20).plan.s[3], edited.s[3]); assert.equal(ctPlanFill(big, 20).added, false);
  assert.deepEqual(ctSeasonOrder(1, null), [...CT.CATS]);
  assert.deepEqual(ctSeasonOrder(5, null), ctSeasonOrder(5, null), 'the same every time');
  /* a category added later joins the list a season takes (seasons already written keep theirs) */
  const more = ctSeasonOrder(9, null, [...CT.CATS, 'insigne']);
  assert.equal(more.length, 8); assert.ok(more.includes('insigne'));
});

test('staff may reorder the weeks of a season that have not opened, keeping every rule', () => {
  const plan = ctPlanFill(null, 10).plan, now = ctTimes(10).open + H;   // Season II, its third week open
  const s2 = plan.s[2].c, s3 = plan.s[3].c;
  assert.equal(ctPlanCheck(plan, 9, s2, now), 'no_season');
  assert.equal(ctPlanCheck(plan, 3, s3.slice(0, 6), now), 'not_a_season');
  assert.equal(ctPlanCheck(plan, 3, [...s3.slice(0, 6), s3[0]], now), 'not_a_season');
  assert.equal(ctPlanCheck(plan, 3, [...s3.slice(0, 6), 'nope'], now), 'not_a_season');
  assert.equal(ctPlanCheck(plan, 2, [s2[1], s2[0], ...s2.slice(2)], now), 'opened', 'weeks I to III of Season II have opened');
  const late = [...s2.slice(0, 3), s2[4], s2[3], ...s2.slice(5)];
  assert.equal(ctPlanCheck(plan, 2, late, now), late[6] === s3[0] ? 'repeat' : '', 'later weeks may move');
  const s3first = [s2[6], ...s3.filter(x => x !== s2[6])];
  assert.equal(ctPlanCheck(plan, 3, s3first, now), 'repeat', 'Season III may not open with the category that closes Season II');
  const ok = [...s3.slice(1), s3[0]];
  if (ok[0] !== s2[6]) assert.equal(ctPlanCheck(plan, 3, ok, now), '');
});

test('an entry keeps only the parts that draw its design, and voters see it under neutral names', () => {
  const n = { name: 'Valdoria', ruler: 'Queen Mab', leader: 'Mab', capital: 'Lumen', demonym: 'Valdorian', pretitle: 'Kingdom of', seed: 'v1', motto: 'Ever on', animal: 'lynx', founded: 1700000000000,
    flag: { p: 'tri-v', c: ['#111111', '#ffffff', '#c8102e'] }, cz: { a: { s: 'heater' }, u: ['x'] }, scr: { k: 'runic' }, rpt: { s: 'face-1', h: 2 }, cpt: { a: 1 }, cdc: { b: 2 },
    cur: { nm: 'mark' }, cuF: 1, cuI: 2, sport: 'polo', cab: { fin: { nm: 'Ada' } }, la: { x: 1 }, cities: [{}, {}, {}], sp: { moon: { t: 1 }, mars: 1 },
    pp: { c: 'navy', g: 'gold', s: 2, ds: 1, hs: 0, cr: 3, v: ['a stamp'], p: 9, l: 'x' }, ofc: { r: 'forum', d: { a: 1 } }, ach: { 'dip-pax': 5, 'sp-two': 6, 'other-ach': 7 },
    stock: { goods: 999 }, tly: { x: 1 }, email: 'nobody@example.test', pop: 50 };
  for (const cat of CT.CATS) {
    const o = JSON.parse(ctSnap(cat, n, ctOpt(cat)));
    for (const k of Object.keys(o)) assert.ok(CT_KEYS[cat].includes(k) || ['_nc', '_moon', '_o'].includes(k), `${cat} keeps ${k}`);
    assert.ok(!('stock' in o) && !('tly' in o) && !('email' in o) && !('pop' in o), 'nothing of the nation’s state or account');
  }
  const sedes = JSON.parse(ctSnap('sedes', n));
  assert.deepEqual(sedes.ach, { 'dip-pax': 5, 'sp-two': 6 }, 'only the office sets’ achievements');
  assert.ok(CT_OFC_ACH.includes('dip-pax'));
  assert.equal(ctSnap('sedes', { ...n, ofc: undefined }), null, 'no office, no Sedes entry');
  const money = JSON.parse(ctSnap('moneta', n, 5));
  assert.equal(money._nc, 3); assert.equal(money._moon, 1); assert.equal(money._o, 5); assert.ok(!('cities' in money) && !('sp' in money));
  const pp = JSON.parse(ctSnap('diploma', n));
  assert.deepEqual(pp.pp, { c: 'navy', g: 'gold', s: 2, ds: 1, hs: 0, cr: 3 }, 'the passport’s design, not its stamps');
  assert.deepEqual(JSON.parse(ctSnap('vexillum', n)), { flag: n.flag });
  /* too big: the wardrobe of unlocks goes first */
  const huge = { ...n, cz: { a: { s: 'heater' }, u: ['y'], w: 'x'.repeat(CT.SNAP_MAX) } };
  assert.deepEqual(JSON.parse(ctSnap('scutum', huge)).cz, { a: { s: 'heater' }, u: ['y'] });
  assert.equal(ctSnap('vexillum', { flag: { p: 'x'.repeat(CT.SNAP_MAX) } }), null);
  assert.equal(ctSnap('vexillum', { flag: { p: '</script><script>' } }), null);
  assert.equal(ctSnap('nope', n), null); assert.equal(ctSnap('vexillum', null), null);
  /* the masked copy */
  const m = JSON.parse(ctMask(ctSnap('persona', n, 'l')));
  for (const [k, v] of Object.entries(CT_ANON)) if (k in m) assert.equal(m[k], v, k);
  assert.equal(m.name, 'Civitas'); assert.equal(m.ruler, 'Civis');
  assert.equal(m.rpt.s, 'face-1', 'the face is the one the leader has'); assert.equal(m.rpt.h, 2);
  const m2 = JSON.parse(ctMask(ctSnap('diploma', { ...n, rpt: undefined })));
  assert.equal(m2.capital, 'Caput'); assert.equal(m2.demonym, 'Civitan'); assert.equal(m2.pretitle, '');
  assert.ok(Number.isInteger(m2._pph), 'the passport keeps the default look its real name gives');
  const m3 = JSON.parse(ctMask(JSON.stringify({ name: 'Valdoria', ruler: 'Queen Mab' })));
  assert.equal(m3.rpt.s, 'ruler:Queen Mab', 'a leader drawn from the ruler’s name keeps that face');
  assert.ok(!JSON.stringify(m).includes('Valdoria') && !JSON.stringify(m).includes('Queen Mab'));
  assert.equal(ctMask('not json'), null);
  /* choices */
  assert.equal(ctOpt('persona', 'm:fin'), 'm:fin'); assert.equal(ctOpt('persona', 'm:<x>'), 'l'); assert.equal(ctOpt('persona', 7), 'l');
  assert.equal(ctOpt('moneta', 0), 0); assert.equal(ctOpt('moneta', 9), 9); assert.equal(ctOpt('moneta', 10), 3); assert.equal(ctOpt('moneta', '2'), 3);
  assert.equal(ctOpt('vexillum', 'x'), null);
});

/* 20 Dec 2026: the dragons on a coat of arms were missing from a Scutum entry. The record's cz.u cannot vouch for a Shop
   piece, so the copy carries those the shop's own list (finery/{uid} c) confirms, and the game shows only those */
test('an entry carries the Shop pieces the shop vouches for, and no others', () => {
  const n = { name: 'Svoboda', seed: 's', motto: 'Hic sunt dracones', cz: { a: { s: 'heater', c: 'c-dragon', su: 'dragon' }, u: ['c-dragon', 'e-kraken', 'c-earned', 'e-tulip'] } };
  const o = JSON.parse(ctSnap('scutum', n, null, ['c-dragon', 'e-kraken', 'e-aquila']));
  assert.deepEqual(o._sh, ['c-dragon', 'e-kraken'], 'held by the shop’s word and listed in the record');
  assert.deepEqual(o.cz, n.cz, 'the record itself is copied as it was');
  assert.deepEqual(JSON.parse(ctSnap('scutum', n, null, []))._sh, [], 'no Shop pieces held: an empty list, so the game trusts nothing else');
  assert.ok(!('_sh' in JSON.parse(ctSnap('scutum', n))), 'no list given: none in the copy');
  assert.ok(!('_sh' in JSON.parse(ctSnap('vexillum', { flag: { p: 'tri-v' } }, null, ['c-dragon']))), 'nothing of cz in the copy, no list');
  for (const cat of ['sedes', 'moneta', 'persona', 'diploma'])
    assert.deepEqual(JSON.parse(ctSnap(cat, { ...n, ofc: { r: 'forum' } }, ctOpt(cat), ['c-dragon']))._sh, ['c-dragon'], cat + ' draws the arms too');
  assert.deepEqual(JSON.parse(ctMask(ctSnap('scutum', n, null, ['c-dragon'])))._sh, ['c-dragon'], 'the gallery’s copy keeps the list');
  const huge = JSON.parse(ctSnap('scutum', { ...n, cz: { ...n.cz, w: 'x'.repeat(CT.SNAP_MAX) } }, null, ['c-dragon']));
  assert.deepEqual(huge._sh, ['c-dragon'], 'a wardrobe cut for size keeps the list'); assert.ok(!('w' in huge.cz));
  assert.deepEqual(ctShop({ u: ['b', 'a', 'a', 7, null] }, ['a', 'b', 7]), ['a', 'b'], 'sorted, once each, text only');
  assert.deepEqual(ctShop(null, ['a']), []); assert.deepEqual(ctShop({ u: 'a' }, ['a']), []); assert.deepEqual(ctShop({ u: ['a'] }, null), []);
});

test('a ballot is up to three different entries, never one’s own; the most votes win and equal votes share a place', () => {
  assert.equal(ctAllow(10, true), 3); assert.equal(ctAllow(3, true), 2); assert.equal(ctAllow(1, true), 0); assert.equal(ctAllow(2, false), 2); assert.equal(ctAllow(0, false), 0);
  assert.deepEqual(ctBallot([id(1), id(2)], 3, id(9)), [id(1), id(2)]);
  assert.deepEqual(ctBallot([], 3, ''), [], 'an empty ballot takes every vote back');
  for (const bad of [[id(1), id(1)], [id(1), id(2), id(3), id(4)], [id(9)], ['short'], [7], 'x', null]) assert.equal(ctBallot(bad, 3, id(9)), null, JSON.stringify(bad));
  assert.equal(ctBallot([id(1), id(2), id(3)], 2, ''), null, 'no more than allowed');
  const E = [['A', 1], ['B', 2], ['C', 3], ['D', 4], ['E', 5]].map(([u, t], i) => ({ id: id(i), uid: u, t }));
  const B = (uid, ...v) => ({ uid, v: v.map(id) });
  let r = ctRank(E, [B('A', 1, 2, 3), B('B', 2, 3), B('C', 1, 3), B('D', 1, 2), B('E', 1), B('F', 1, 2, 4)]);
  const pl = r => Object.fromEntries(r.ranked.map(x => [x.uid, [x.v, x.pl]]));
  assert.deepEqual(pl(r), { B: [5, 1], C: [4, 2], D: [3, 3], E: [1, 4], A: [0, 0] });
  assert.equal(r.voters, 6); assert.equal(r.votes, 13);
  /* A changes its mind: D and E tie for third and both take it */
  r = ctRank(E, [B('A', 1, 2, 4), B('B', 2, 3), B('C', 1, 3), B('D', 1, 2), B('E', 1), B('F', 1, 2, 4)]);
  assert.deepEqual(pl(r), { B: [5, 1], C: [4, 2], D: [2, 3], E: [2, 3], A: [0, 0] });
  assert.deepEqual(r.ranked.map(x => x.uid).slice(2, 4), ['D', 'E'], 'the earlier entry is listed first');
  /* ties at the top: both first, the next is third */
  r = ctRank(E.slice(0, 3), [B('X', 0, 1), B('Y', 0, 1), B('Z', 2)]);
  assert.deepEqual(pl(r), { A: [2, 1], B: [2, 1], C: [1, 3] });
  /* votes that count nothing: one's own, a repeat, a gone entry, past the third */
  r = ctRank(E.slice(0, 2), [{ uid: 'A', v: [id(0), id(1), id(1), id(7)] }, { uid: 'Q', v: [id(7), id(8), id(9), id(1)] }]);
  assert.deepEqual(pl(r), { B: [1, 1], A: [0, 0] }); assert.equal(r.voters, 1);
  assert.deepEqual(ctRank([], []), { ranked: [], votes: 0, voters: 0 });
  assert.deepEqual(ctPrize(1), { goods: 300, club: 7 }); assert.deepEqual(ctPrize(3), { goods: 75, club: 0 }); assert.equal(ctPrize(0), null); assert.equal(ctPrize(4), null);
});

test('the staff’s marks: votes mostly from new nations, or from ballots that chose nothing else', () => {
  const at = ctTimes(3).close, old = at - 30 * DAY, young = at - DAY;
  const ballots = [...[1, 2, 3, 4].map(i => ({ uid: 'y' + i, v: [id(1)], f: young })), { uid: 'o1', v: [id(1), id(2)], f: old }, { uid: 'o2', v: [id(2), id(3)], f: old }, { uid: 'o3', v: [id(2), id(3)], f: old }];
  const s = ctSuspect(ballots, at);
  assert.ok(s[id(1)] && s[id(1)].notes.includes('young') && s[id(1)].notes.includes('lone'), JSON.stringify(s[id(1)]));
  assert.ok(!s[id(2)] || !s[id(2)].notes.length, 'an entry with ordinary votes has no mark');
  assert.equal(CT_SUS.MIN, 3, 'fewer votes than this are never marked');
  const g = ctSuspect([1, 2, 3].map(i => ({ uid: 'g' + i, v: [id(4), id(5)], f: old, g: 1 })).concat([{ uid: 'o4', v: [id(5)], f: old }, { uid: 'o5', v: [id(5), id(6)], f: old }, { uid: 'o6', v: [id(5), id(6)], f: old }]), at);
  assert.deepEqual(g[id(4)].notes, ['guest'], 'votes mostly from guest nations are marked');
  assert.equal(g[id(5)].guest, 3); assert.deepEqual(g[id(5)].notes, ['guest'], 'three of six is half: marked');
  assert.deepEqual(g[id(6)].notes, [], 'votes from Registered Nations carry no guest mark');
});

test('Sedes Potestatis takes any office: the nation’s own, or a room for Certamen of any of the thirteen', () => {
  const own = { r: 'throne', t: 5, c: 2, d: { r: 'throne', f: 'x' } }, room = { r: 'board', d: { r: 'board', f: 'oak', p: [['desk', 1, 2, 0]] } };
  assert.equal(CT_ROOMS.length, 13);
  assert.equal(ctOpt('sedes', 'ct'), 'ct'); assert.equal(ctOpt('sedes', 'x'), 'own'); assert.equal(ctOpt('sedes'), 'own');
  assert.deepEqual(ctOffice({ ofc: own, cto: room }, 'ct'), { o: 'ct', v: room });
  assert.deepEqual(ctOffice({ ofc: own, cto: room }, 'own'), { o: 'own', v: own });
  assert.deepEqual(ctOffice({ ofc: own }, 'ct'), { o: 'own', v: own }, 'no room for Certamen: its own office');
  assert.deepEqual(ctOffice({ cto: room }, 'own'), { o: 'ct', v: room }, 'no office of its own: the room for Certamen');
  assert.equal(ctOffice({ cto: { r: 'moon' } }, 'ct'), null, 'only the game’s rooms');
  assert.deepEqual(ctOffice({ cto: { r: 'sanctum', d: { r: 'board', f: 'oak' } } }, 'ct').v, { r: 'sanctum' }, 'a decoration made for another room is left out');
  assert.ok(ctHas('sedes', { cto: room })); assert.ok(!ctHas('sedes', {})); assert.ok(!ctHas('vexillum', {})); assert.ok(ctHas('scutum', {}));
  const n = { name: 'Valdoria', seed: 's', flag: { p: 'tri-v' }, ach: { 'dip-pax': 1 }, cto: room };
  const a = JSON.parse(ctSnap('sedes', n, 'own'));
  assert.deepEqual(a.ofc, room); assert.equal(a._o, 'ct', 'the copy says which office it is');
  assert.equal(Object.keys(a)[0], 'ofc', 'in its place among the parts');
  assert.equal(JSON.parse(ctSnap('sedes', { ...n, ofc: own }, 'ct')).ofc.r, 'board');
  assert.equal(JSON.parse(ctSnap('sedes', { ...n, ofc: own }, 'own')).ofc.r, 'throne');
  assert.equal(ctSnap('sedes', { name: 'X' }, 'ct'), null);
  assert.deepEqual(JSON.parse(ctSnap('sedes', { ...n, ofu: ['ed_globe'] }, 'ct')).ofu, ['ed_globe'], 'the pieces an edict gave are kept, so the gallery draws them');
});

test('a won week of the Chancery Club runs after any membership, like the won months', () => {
  const now = Date.UTC(2026, 11, 12), WEEK = 7 * DAY;
  const plain = entitlement({ now, weekPrizes: [now] });
  assert.equal(plain.vip.from, now); assert.equal(plain.vip.until, now + WEEK);
  assert.equal(entitlement({ now, weekPrizes: [now, now] }).vip.until, now + 2 * WEEK, 'two weeks won run one after the other');
  const after = entitlement({ now, comp: { at: now - DAY, until: now + 5 * DAY }, weekPrizes: [now] });
  assert.equal(after.vip.until, now + 12 * DAY, 'it begins when the membership ends');
  assert.equal(entitlement({ now, weekPrizes: [0, NaN] }).vip, null);
});

test('the game’s page repeats the server’s calendar, numbers and copies', () => {
  const html = gameSource();
  const sec = html.slice(html.indexOf('/* ───────── Certamen: the weekly competition'), html.indexOf('const CT={st:null'));
  assert.ok(sec.length > 1000, 'the page has its Certamen section');
  const sets = html.slice(html.indexOf('const OFC_SETS='), html.indexOf('\n', html.indexOf('const OFC_SETS=')));
  const ctx = vm.createContext({ DAY, NAV_SVG: (p, w) => `<svg width="${w}">${p}</svg>`, FR_UI: {}, OFC_SETS: vm.runInNewContext('(' + sets.slice('const OFC_SETS='.length).replace(/;$/, '') + ')'),
    hash: s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; } });
  vm.runInContext(sec + '\nthis.X={CT_RULES,CT_KEYS,CT_CAT,CT_ANON,CT_ANN,CT_ICON,CT_ROOMS,ctOffice,ctEd,ctTimes,ctClock,ctPhaseOf,ctRoman,ctAllowOf,ctWhere,ctSnapLocal,ctMaskLocal,ctSame};', ctx);
  const X = ctx.X;
  for (const k of ['START', 'WEEK', 'ENTER_MS', 'VOTE_MS', 'VOTES', 'CLUB_DAYS', 'PAGE', 'VOTE_AGE']) assert.equal(X.CT_RULES[k], CT[k], k);
  assert.deepEqual([...X.CT_RULES.CATS], [...CT.CATS]); assert.deepEqual([...X.CT_RULES.PRIZES], [...CT.PRIZES]);
  for (const c of CT.CATS) { assert.deepEqual([...X.CT_KEYS[c]], [...CT_KEYS[c]], c); assert.ok(X.CT_CAT[c] && X.CT_CAT[c].l && X.CT_CAT[c].e, 'a name for ' + c); }
  assert.deepEqual({ ...X.CT_ANON }, { ...CT_ANON });
  /* the region chat's announcement: the page draws the server's words, each category with an icon of its own */
  assert.deepEqual({ ...X.CT_ANN }, { ...CT_ANN });
  assert.equal(new Set(CT.CATS.map(c => X.CT_ICON[c])).size, CT.CATS.length, 'an icon of its own for each category');
  for (const c of CT.CATS) { assert.ok(CT_ANN[c].startsWith(X.CT_CAT[c].l + ' is open: '), c); assert.ok(ctAnnText(1, c).length < 160, c + ' kept short'); }
  for (const e of [1, 7, 99999]) assert.match(ctAnnId(e), /^[A-Za-z0-9]{20}$/);
  assert.equal(ctAnnText(1, 'sedes'), 'Certamen, Edition I. Sedes Potestatis is open: show the world your seat of power. Entries close on Wednesday 9 December at 00:00 UTC.');
  assert.deepEqual(Object.values(ctx.OFC_SETS).sort(), [...CT_OFC_ACH].sort(), 'the office sets are the six whose achievements an entry keeps');
  const plan = ctPlanFill(null, 30).plan;
  for (let x = CT.START - DAY; x < CT.START + 200 * DAY; x += 7 * H + 3) {
    const e = ctEd(x); assert.equal(X.ctEd(x), e);
    assert.equal(X.ctClock(e, x), ctClock(e, x)); assert.equal(X.ctPhaseOf(e, x, 'results'), ctPhase(e, x, 'results'));
  }
  for (let e = 1; e < 30; e++) { assert.deepEqual({ ...X.ctTimes(e) }, ctTimes(e)); assert.deepEqual({ ...X.ctWhere(plan, e) }, ctWhere(plan, e)); assert.equal(X.ctRoman(e), roman(e)); }
  for (const [n, own] of [[0, false], [1, true], [3, true], [9, false]]) assert.equal(X.ctAllowOf(n, own), ctAllow(n, own));
  /* Sedes Potestatis takes any of the game's rooms, and the page picks the office the server will */
  const rooms = html.slice(html.indexOf('const OFC_ROOMS={'), html.indexOf('\n/* the five rooms')).match(/^\s+(\w+):\[/gm).map(x => x.trim().slice(0, -2));
  assert.deepEqual([...X.CT_ROOMS], [...CT_ROOMS]); assert.deepEqual([...rooms].sort(), [...CT_ROOMS].sort(), 'the thirteen rooms of the game');
  const own = { r: 'throne', t: 5, d: { r: 'throne', f: 'x' } }, room = { r: 'board', d: { r: 'board', p: [['desk', 1, 2, 0]] } };
  for (const nn of [{ ofc: own }, { cto: room }, { ofc: own, cto: room }, { cto: { r: 'moon' } }, { cto: { r: 'sanctum', d: { r: 'board' } } }, {}])
    for (const o of ['own', 'ct']) assert.deepEqual(JSON.parse(JSON.stringify(X.ctOffice(nn, o))), ctOffice(nn, o), JSON.stringify(nn) + ' ' + o);
  /* the preview draws what the server will keep and mask */
  const n = { name: 'Valdoria', ruler: 'Queen Mab', seed: 's', flag: { p: 'tri-v' }, cz: { a: {} }, rpt: { s: 'f' }, ofc: { r: 'forum' }, ach: { 'dip-pax': 1, other: 2 }, cities: [{}, {}], sp: { moon: {} },
    pp: { c: 'red', v: [1] }, cur: {}, cab: {}, la: {}, founded: 5, demonym: 'Valdorian', capital: 'Lumen', pretitle: 'Kingdom of' };
  for (const cat of CT.CATS) {
    const o = ctOpt(cat), mine = X.ctSnapLocal(cat, n, o), theirs = ctSnap(cat, n, o);
    assert.ok(X.ctSame(mine, theirs), cat + ': ' + mine + ' vs ' + theirs);
    assert.ok(X.ctSame(X.ctMaskLocal(mine), ctMask(theirs)), cat + ' masked');
  }
  /* the Shop pieces: the preview vouches with the player's own shop (ctShLocal) as the server does with finery/, and an
     entry is the same design whatever the list says */
  const FIN = ['c-dragon', 'e-kraken'], nz = { ...n, cz: { a: { c: 'c-dragon' }, u: ['e-kraken', 'c-dragon', 'c-earned'] } };
  ctx.ctShLocal = c => [...new Set((c && Array.isArray(c.u) ? c.u : []).filter(id => FIN.includes(id)))].sort();
  for (const cat of CT.CATS) {
    const o = ctOpt(cat), mine = X.ctSnapLocal(cat, nz, o), theirs = ctSnap(cat, nz, o, FIN);
    assert.deepEqual(JSON.parse(mine)._sh, JSON.parse(theirs)._sh, cat + ' Shop pieces: ' + mine + ' vs ' + theirs);
    assert.ok(X.ctSame(mine, theirs), cat + ' with Shop pieces');
  }
  assert.ok(X.ctSame(JSON.stringify({ cz: { u: ['c-dragon'] }, _sh: ['c-dragon'] }), JSON.stringify({ cz: { u: ['c-dragon'] } })), 'the list is not the design');
  assert.ok(!X.ctSame(JSON.stringify({ cz: { u: ['c-dragon'] }, _sh: [] }), JSON.stringify({ cz: { u: [] } })), 'the design still counts');
  delete ctx.ctShLocal;
  const bare = { ...n }; delete bare.ofc;
  for (const [nn, o] of [[{ ...n, cto: room }, 'ct'], [{ ...n, cto: room }, 'own'], [{ ...bare, cto: room }, 'own'], [bare, 'ct']]) {
    const mine = X.ctSnapLocal('sedes', nn, o), theirs = ctSnap('sedes', nn, o);
    assert.ok(mine === theirs || X.ctSame(mine, theirs), 'sedes ' + o + ': ' + mine + ' vs ' + theirs);
  }
});

/* The gallery and the hall come a page at a time through src/shim.js, which hands the game wrapped documents: {id,
   exists, data()}, without get(), and nothing the database takes as a cursor. Until 23 December 2026 the first full page
   (24 entries) made the gallery say "The entries could not be fetched" for good, and the hall stopped at 48 without a
   word (VIT-O4BR2, VIT-PS5L9, VIT-KEGUT). Here the page's own code runs on the shim's own queries, over a stand-in for
   the database that refuses a cursor it does not know, as the real one does. */
function paging(cols) {
  const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), html = gameSource();
  const cut = (src, from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return src.slice(i, j); };
  class Snap { constructor(path, d) { this.id = path.split('/').pop(); this.exists = true; this.ref = { path }; this.d = d; } data() { return { ...this.d }; } get(f) { return this.d[f]; } }
  const reads = [];
  const q = (path, o) => ({
    where: (f, op, v) => q(path, { ...o, w: [...o.w, [f, op, v]] }), orderBy: (f, dir) => q(path, { ...o, by: f, dir }), limit: n => q(path, { ...o, n }),
    startAfter: v => { if (!(v instanceof Snap) && typeof v !== 'number') throw new Error('Query.startAfter() called with invalid data. Unsupported field value'); return q(path, { ...o, after: v }); },
    get: async () => {
      const s = o.dir === 'desc' ? -1 : 1, cmp = (a, b) => s * (a.d[o.by] - b.d[o.by] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      let l = (cols[path] || []).map(([i, d]) => new Snap(path + '/' + i, d)).filter(x => o.w.every(([f, op, v]) => op === '>=' ? x.d[f] >= v : x.d[f] < v)).sort(cmp);
      if (o.after instanceof Snap) l = l.filter(x => cmp(x, o.after) > 0); else if (o.after !== undefined) l = l.filter(x => s * (x.d[o.by] - o.after) > 0);
      l = l.slice(0, o.n); reads.push(l.length);
      return { size: l.length, empty: !l.length, docs: l, metadata: { fromCache: false } };
    }
  });
  const ctx = vm.createContext({ console, Date, S: { db: null, view: '' }, CT: { hall: {} }, CT_RULES: { PAGE: CT.PAGE }, me: 'me', myId: () => ctx.me, render() {},
    isObj: v => !!v && typeof v === 'object' && !Array.isArray(v), decode: (p, d) => d, mapError: e => e, lstOpen() {}, A: { fs: { collection: path => q(path, { w: [] }) } }, docApi() {} });
  vm.runInContext(cut(shim, '  function snapOf(s) {', '  /* A record\'s version without') + cut(shim, '  var CURSOR = new WeakMap();', '  /* COUNT over REST')
    + cut(html, 'function hash(str){', '\n') + '\n' + cut(html, 'const CT_POOL=', 'function ctToggle(') + cut(html, 'function ctHall(e){', 'go=(f=>') + '\nS.db={collection:collectionApi};', ctx);
  return { ctx, reads };
}
const gallery = n => ({ 'certamen/3/gallery': Array.from({ length: n }, (_, i) => [id(i), { k: (i * 37 % n) / n, d: '{}', c: 'scutum' }]) });
const orderOf = async (P, me) => { P.ctx.me = me; P.ctx.CT.gal = null; const G = P.ctx.ctGal(3); while (P.ctx.ctGalLeft(G) && !G.err) await P.ctx.ctGalMore(); assert.equal(G.err, ''); return [...G.rows].map(r => r.id); };
test('the gallery shows every entry once, a page at a time', async () => {
  for (const n of [0, 1, 23, 24, 25, 53, 119, 120, 121, 300]) for (const me of ['ann', 'bob', 'cyd']) {
    const { ctx, reads } = paging(gallery(n)); ctx.me = me;
    const G = ctx.ctGal(3);
    for (let i = 0; i < 40 && ctx.ctGalLeft(G); i++) {
      const had = G.rows.length; await ctx.ctGalMore();
      assert.equal(G.err, '', n + ' entries, page ' + (i + 1));
      assert.ok(G.rows.length <= had + CT.PAGE, 'never more than a page at once');
      if (n <= 120) assert.equal(G.rows.length, Math.min(n, had + CT.PAGE), 'and each one full until the last');
    }
    assert.ok(!ctx.ctGalLeft(G), n + ' entries: the last page is reached');
    assert.equal(new Set(G.rows.map(r => r.id)).size, n); assert.equal(G.rows.length, n, 'each entry once');
    if (n < 120) assert.ok(reads.length <= 2 && reads.reduce((a, b) => a + b, 0) === n, 'each entry read once');
  }
});
test('every voter has a random order of their own, the same at each visit, and no entry is favoured', async () => {
  const n = 53, V = 1500, P = paging(gallery(n));
  assert.deepEqual(await orderOf(P, 'voter1'), await orderOf(P, 'voter1'), 'the same at each visit');
  const first = new Map(), page = new Map(), after = new Map(), seen = new Set();
  for (let v = 0; v < V; v++) {
    const o = await orderOf(P, 'voter' + v); seen.add(o.join());
    first.set(o[0], (first.get(o[0]) || 0) + 1);
    for (const x of o.slice(0, CT.PAGE)) page.set(x, (page.get(x) || 0) + 1);
    for (let i = 1; i < n; i++) { const k = o[i - 1] + o[i]; after.set(k, (after.get(k) || 0) + 1); }
  }
  assert.equal(seen.size, V, 'no two voters alike');
  /* chance alone: a first page holds an entry for 24 voters in 53, an entry is first for one in 53, and follows a certain other for one in 53 */
  const p = CT.PAGE / n, sd = Math.sqrt(V * p * (1 - p)), q = V / n, sq = Math.sqrt(q);
  for (let i = 0; i < n; i++) {
    assert.ok(Math.abs((page.get(id(i)) || 0) - V * p) < 5 * sd, `entry ${i} on ${page.get(id(i))} first pages of ${V}`);
    assert.ok(Math.abs((first.get(id(i)) || 0) - q) < 5.5 * sq, `entry ${i} first for ${first.get(id(i))}`);
  }
  assert.ok(Math.max(...after.values()) < q + 7 * sq, 'no two entries keep each other’s company: ' + Math.max(...after.values()));
});
test('the hall shows every entry, also when many have the same number of votes', async () => {
  for (const n of [1, 47, 48, 49, 130]) {
    const { ctx } = paging({ 'certamen/3/hall': Array.from({ length: n }, (_, i) => [id(i), { nm: 'N' + i, v: i < 5 ? 9 - i : 0 }]) });
    ctx.ctHall(3); const H = ctx.CT.hall[3];
    for (let i = 0; i < 9 && (H.busy || H.more); i++) { while (H.busy) await new Promise(r => setImmediate(r)); await ctx.ctHallMore(3); }
    assert.equal(new Set(H.rows.map(r => r.e)).size, n, n + ' entries'); assert.equal(H.rows.length, n, 'each once');
    assert.deepEqual([...H.rows.map(r => r.v)], [...H.rows.map(r => r.v)].sort((a, b) => b - a), 'most votes first');
  }
});
