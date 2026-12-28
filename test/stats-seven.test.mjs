// The seven additions to the portal's Statistics (27 December 2026): the nights rebuilt and the alert for a missing one, a
// first visit step by step, the first day against a week later, the storehouses, the newer features and who came back, and
// the morning summary. Hand-made records, no emulator; test/admin.test.mjs runs the job and the counter against one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { nationRow, accountRow, summarize, snapshot, DAY } from '../functions/stats.js';
import { missingNights, rebuildNight, nightsOf, nightAlerts, playedDays, GAP_BACK, NIGHT_BY } from '../functions/stats-gap.js';
import { morning, against, MORN_LEAST } from '../functions/stats-morning.js';
import { rowFirst, firstDay, FIRST_KEYS } from '../functions/stats-first.js';
import { rowStock, stocks, capOf, sizeOf, SIZES, WH_BONUS, CAP0, RES } from '../functions/stats-stock.js';
import { rowUse, nextUse, useSummary, USE_KEYS } from '../functions/stats-use.js';
import { visitStep } from '../functions/visits.js';
import { visitNew, visitDays, VISIT_STEPS, VISIT_FOR, VISIT_PARTS } from '../functions/visits-core.js';
import { trend } from '../functions/trend.js';
import { nightOf } from '../functions/alerts.js';

const HR = 3600000, NOW = Date.parse('2026-12-27T05:40:00Z'), T = s => Date.parse(s);
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const G = gameSource(), page = read('game/parts/js/2026-12-27-stats-seven.js');
const row = (id, rec, now = NOW) => nationRow(id, { j: JSON.stringify(rec), reg: rec.reg, name: rec.name, pop: 5, updatedAt: rec.updatedAt }, null, now);
const acct = (uid, t) => accountRow({ uid, providerData: [], metadata: { creationTime: new Date(t).toUTCString() } });
const night = (d, all = {}, o = {}) => ({ d, at: T(d + 'T05:40:00Z') + DAY, all, ...o });
const span = (from, n) => Array.from({ length: n }, (_, i) => new Date(T(from) + i * DAY).toISOString().slice(0, 10));

test('the missing nights are those after the first record and before today, twenty days back at most', () => {
  const have = [...span('2026-12-01', 10).map(d => ({ d })), { d: '2026-12-26' }];
  assert.deepEqual(missingNights(have, NOW), span('2026-12-11', 15));
  assert.deepEqual(missingNights([], NOW), [], 'no record yet: nothing is missing'); assert.deepEqual(missingNights(null, NOW), []);
  assert.deepEqual(missingNights([{ d: '2026-10-01' }], NOW).length, GAP_BACK); assert.deepEqual(missingNights([{ d: '2030-01-01' }], NOW), []);
});

test('a missing night is rebuilt from what the nations keep, says so, and leaves out what nobody can know', () => {
  const D = T('2026-12-15'), rows = [
    /* played on the 15th: a ruling, a hex and a building that day */
    row('a', { name: 'Aldoria', reg: 'mer', founded: D - 20 * DAY, updatedAt: NOW - HR, answered: [{ id: 'x', o: 1, t: D + 5 * HR }, { id: 'y', o: -1, t: D + 6 * HR }, { id: 'z', o: 0, t: D + DAY + HR }],
      claims: [{ c: 4, t: D + 7 * HR }], cities: [{ c: 1, t: D - 20 * DAY, b: [{ k: 'farm', s: D + 8 * HR, d: D + 9 * HR }] }], hist: [{ t: D - 3 * DAY, p: 5 }] }),
    /* played three days before only, and founded that week */
    row('b', { name: 'Borvia', reg: 'saf', founded: D - 4 * DAY, updatedAt: D - 3 * DAY }),
    /* founded on the day */
    row('c', { name: 'Cirrus', reg: 'mer', founded: D + 12 * HR, updatedAt: D + 13 * HR }),
    /* founded after it */
    row('d', { name: 'Dorne', reg: 'mer', founded: D + 2 * DAY, updatedAt: NOW - HR })];
  const g = { at: NOW, rows, accts: [acct('a', D - 20 * DAY), acct('v', D + HR), acct('w', D + 3 * DAY)] }, r = rebuildNight(g, '2026-12-15', NOW);
  assert.equal(r.d, '2026-12-15'); assert.equal(r.est, true); assert.equal(r.at, NOW);
  assert.deepEqual({ ...r.all, act: null }, { nations: 3, a1: 2, a7: 3, new1: 1, new7: 2, new30: 3, dec1: 1, deciders1: 1, act: null, accounts: 2, visitors1: 1 });
  assert.equal(r.all.act.edict, 1); assert.equal(r.all.act.claim, 1); assert.equal(r.all.act.build, 1);
  assert.deepEqual([r.regs.mer.nations, r.regs.mer.a1, r.regs.saf.a1, r.regs.saf.a7], [2, 2, 0, 1]);
  for (const k of ['a30', 'act30', 'feat', 'registered', 'stk', 'use']) assert.ok(!(k in r.all), k + ' is not guessed');
  assert.deepEqual(playedDays([NOW, NOW - DAY, NOW - DAY + 1, NOW - 99 * DAY, 0, undefined, NOW + DAY], NOW).length, 2);
});

test('an estimated night leaves out what the nations’ short lists no longer show, and says so with null', () => {
  const D = T('2026-12-15'), full = from => Array.from({ length: 80 }, (_, i) => ({ id: 'e' + i, o: 0, t: from + i * 60000 }));
  const N = (id, answered, o = {}) => row(id, { name: id, reg: 'mer', founded: D - 20 * DAY, updatedAt: NOW - HR, answered, claims: [{ c: 4, t: D + 7 * HR }], ...o });
  const few = i => N('few' + i, [{ id: 'x', o: 1, t: D + 5 * HR }]), night = R => rebuildNight({ at: NOW, rows: R, accts: [] }, '2026-12-15', NOW).all;
  /* an upgrade under way, a trade, a war and a spy report of that day: only the newest of these are kept, so none is given */
  const a = night([N('a', [{ id: 'x', o: 1, t: D + HR }], { cities: [{ c: 1, t: D - 9 * DAY, b: [{ k: 'farm', s: D + HR, d: D + 2 * HR, uu: { s: D + 3 * HR, d: NOW + HR } }] }], log: [{ k: 'trade', t: D + HR }, { k: 'war', t: D + HR }], intel: [{ t: D + HR }] })]);
  assert.deepEqual(a.act, { edict: 1, build: 1, upgrade: null, claim: 1, city: 0, trade: null, war: null, conq: null, peace: null, ally: null, spy: null, exp: null, vote: null });
  /* the rulings: left out once more than one in twenty of the day's nations have a full list that begins after it */
  const cut = N('cut', full(D + 3 * DAY)), whole = N('whole', full(D + HR));
  const some = night([cut, ...Array.from({ length: 19 }, (_, i) => few(i))]); assert.deepEqual([some.act.edict, some.dec1, some.deciders1], [19, 19, 19], 'one in twenty');
  const more = night([cut, ...Array.from({ length: 18 }, (_, i) => few(i))]); assert.equal(more.act.edict, null); assert.ok(!('dec1' in more) && !('deciders1' in more)); assert.equal(more.act.claim, 19); assert.equal(more.a1, 19);
  assert.equal(night([whole]).act.edict, null, 'a full list that begins during the day has lost its start'); assert.equal(night([N('back', full(D - 30 * 60000))]).act.edict, 50, 'one that reaches back before it has the whole day');
});

test('the chart says a figure is not known rather than none', () => {
  const src = read('game/parts/js/0510-statistics.js'), fn = src.slice(src.indexOf('function stCols('), src.indexOf('/* a share as a bar'));
  const h = new Function('esc', 'stN', 'cap1', fn + 'return stCols;')(String, String, String)('Upgrades', '', [['1 Dec', 4], ['2 Dec', null, [], true], ['3 Dec', 0, [], true], ['4 Dec', 2]], 'upgrades');
  assert.match(h, /data-tip="2 Dec: not known"><\/span>/); assert.match(h, /<td>2 Dec <span class="hint">not known<\/span><\/td><td class="num">–<\/td>/);
  assert.match(h, /data-tip="3 Dec: at least 0 upgrades \(an estimate\)"/); assert.ok(!/NaN|null/.test(h));
  assert.ok(src.includes("x[y]===null?'–'") && src.includes('x[k]===null?null:x[k]||0'));
});

test('a late run files the day that ended, never the one under way', () => {
  const g = { rows: [row('a', { name: 'A', reg: 'mer', founded: NOW - 9 * DAY, updatedAt: NOW - HR })], accts: [] };
  for (const h of ['00:07', '05:40', '11:59', '12:01', '16:42', '23:59']) assert.equal(snapshot(g, T(`2026-12-27T${h}:00Z`)).d, '2026-12-26', h);
});

test('where the record stands: the last night counted, the estimates, the gaps, and when last night is late', () => {
  const days = [night('2026-12-09'), night('2026-12-10'), night('2026-12-11', {}, { est: true })], at = h => T(`2026-12-13T${h}:00Z`);
  const n = nightsOf(days, at('09:00')); assert.deepEqual(n, { last: { d: '2026-12-10', at: T('2026-12-11T05:40:00Z') }, est: ['2026-12-11'], miss: ['2026-12-12'], late: false });
  assert.equal(nightsOf(days, at(NIGHT_BY + ':00')).late, true); assert.equal(nightsOf([...days, night('2026-12-12')], at('20:00')).late, false);
  assert.deepEqual(nightsOf([], at('20:00')), { last: null, est: [], miss: [], late: false });
  /* the alert: once a day, after the hour, and an estimate is no record */
  const f = (L, t) => nightAlerts(nightOf(L.slice().reverse(), t), t);
  assert.deepEqual(f(days, at('13:59')), []); assert.deepEqual(f([], at('20:00')), [], 'a project that never recorded a night is not told off');
  const a = f([...days, night('2026-12-12', {}, { est: true })], at('14:00')); assert.equal(a.length, 1); assert.equal(a[0].id, 'stats~2026-12-12'); assert.equal(a[0].lvl, 'alert');
  assert.match(a[0].ti, /12 December were not recorded/); assert.match(a[0].x, /last night on record is 10 December/);
  assert.deepEqual(f([...days, night('2026-12-12')], at('14:00')), []);
  assert.match(read('functions/alerts.js'), /\.\.\.nightAlerts\(nightOf\(/); assert.ok(page.includes("AW_KINDS.push(['stats','Statistics'])"));
});

test('the Overview’s lines join counted nights only, and it gets the morning summary with them', async () => {
  const docs = [...span('2026-12-01', 10).map((d, i) => night(d, { nations: 300 + i, a1: 60, a7: 119 })), ...span('2026-12-11', 15).map(d => night(d, { nations: 1, a1: 1, a7: 1 }, { est: true })), night('2026-12-26', { nations: 400, a1: 90, a7: 150 })];
  const Q = L => ({ orderBy: () => Q(L.slice().reverse()), limit: n => Q(L.slice(0, n)), select: () => Q(L), get: async () => ({ docs: L.map(x => ({ data: () => x })) }) });
  const r = await trend({ collection: () => Q(docs) }, 15, NOW);
  assert.deepEqual(r.days.map(x => x.d), ['2026-12-26']); assert.equal(r.nights.est.length, 15); assert.equal(r.nights.last.d, '2026-12-26');
  assert.deepEqual(r.mor.f.a1, [90, 60, 1]); assert.equal(r.mor.base.n, 10, 'only counted nights make a normal day'); assert.equal(r.mor.base.to, '2026-12-10');
});

test('a normal day: the middle of the nights before, and only a clear difference is said', () => {
  const L = [50, 52, 54, 56, 58, 60, 62];
  assert.deepEqual(against(56, L), [56, 56, 0]); assert.deepEqual(against(61, L), [61, 56, 0], 'a little over is as usual'); assert.deepEqual(against(80, L), [80, 56, 1]); assert.deepEqual(against(30, L), [30, 56, -1]);
  assert.deepEqual(against(3, [1, 1, 1, 1, 1]), [3, 1, 0], 'two more of almost nothing is nothing'); assert.deepEqual(against(9, L.slice(0, MORN_LEAST - 1)), [9, null, 0]);
  const days = span('2026-12-10', 16).map(d => night(d, { a1: 60, new1: 5, visitors1: 30, act: { spy: 40, claim: 100, war: 1 }, use: { market: 12 } }));
  const m = morning([...days, night('2026-12-26', { a1: 61, new1: 5, visitors1: 60, act: { spy: 80, claim: 50, war: 3 }, use: { market: 30 } })]);
  assert.equal(m.d, '2026-12-26'); assert.deepEqual(m.f, { a1: [61, 60, 0], new1: [5, 5, 0], visitors1: [60, 30, 1] });
  assert.deepEqual(m.up, [{ g: 'use', k: 'market', v: 30, u: 12 }, { g: 'act', k: 'spy', v: 80, u: 40 }]); assert.deepEqual(m.down, [{ g: 'act', k: 'claim', v: 50, u: 100 }], 'three wars instead of one stand out for nobody');
  assert.equal(morning([]), null); assert.equal(morning([night('2026-12-11', { a1: 3 }, { est: true })]), null); assert.equal(morning([night('2026-12-26', { a1: 3 })]).f.a1[1], null);
  /* a kind nobody did on the night still falls */
  assert.deepEqual(morning([...days, night('2026-12-26', { act: { claim: 100 } })]).down.map(x => x.k), ['spy']);
});

test('the first day: what a nation did in its first 24 hours, and who was still there a week later', () => {
  const f = NOW - 20 * DAY, d1 = f + HR, d2 = f + 2 * DAY, on = (tlf, o = {}) => rowFirst({ founded: f, tlf, ...o }, NOW).fd?.map(i => FIRST_KEYS[i]);
  assert.deepEqual(on({ claim: d1, build: d2, 'iss:econ': d1, 'iss:gov': d1, 'iss:chain': d1, 'iss:nb': d1, 'view:map': d1 }), ['topics2', 'claim', 'pmap']);
  assert.deepEqual(on({ 'iss:econ': d1, 'iss:gov': d1, 'iss:tech': d1, 'iss:city': d1, dm: f }), ['topics2', 'topics4', 'letter']);
  assert.equal(on(undefined), undefined); assert.deepEqual(rowFirst({ founded: NOW - HR, tlf: {} }, NOW), {}, 'its first day is not over'); assert.deepEqual(rowFirst({ founded: NOW - 99 * DAY, tlf: {} }, NOW), {});
  const x = (id, age, stays, tlf) => row(id, { name: id, reg: 'mer', founded: NOW - age * DAY, updatedAt: NOW - age * DAY + (stays ? 8 : 1) * DAY, tlf: Object.fromEntries(tlf.map(k => [k, NOW - age * DAY + HR])) });
  const R = [x('a', 20, true, ['claim', 'build', 'exp']), x('b', 20, true, ['claim']), x('c', 20, false, ['claim']), x('d', 20, false, []), x('e', 3, false, ['claim'])], F = firstDay(R, NOW);
  assert.equal(F.of, 4, 'a nation three days old cannot tell yet'); assert.equal(F.stayed, 2); assert.deepEqual(F.k.claim, [3, 2]); assert.deepEqual(F.k.build, [1, 1]); assert.deepEqual(F.k.spy, [0, 0]);
  assert.deepEqual(F.by.map(b => b.slice(2)), [[3, 1], [1, 1], [0, 0], [0, 0]]);
});

test('storage is worked out as the game does it, and the stocks are told by size', () => {
  const W = (o = {}) => ({ k: 'warehouse', s: 1, d: NOW - HR, ...o }), city = (c, b) => ({ c, b: [b] });
  assert.equal(capOf({}, NOW), 400); assert.equal(capOf({ cities: [city(1, W())] }, NOW), 800); assert.equal(capOf({ cities: [city(1, W({ d: NOW + HR }))] }, NOW), 400, 'not finished');
  assert.equal(capOf({ cities: [city(1, W({ wl: 2 })), city(2, W({ wl: 1, wu: { l: 2, s: 1, d: NOW - 1 } })), city(3, W({ wu: { l: 1, s: 1, d: NOW + HR } }))], policies: { warehouseRacks: 1 } }, NOW), 400 + 2400 + 2400 + 400 + 200);
  assert.equal(capOf({ cities: [city(1, W())], policies: { warehouseArchive: 1 } }, NOW), 600);
  /* the game's own numbers */
  assert.ok(G.includes(`WH_BONUS=[${WH_BONUS}]`)); assert.match(G, new RegExp(`STOCK_CAP=${CAP0}\\b`)); assert.ok(G.includes(`const RES=[${RES.map(r => `'${r}'`)}]`));
  const bands = /WH_SIZE_BANDS=(\[\[.*?\]\])/.exec(G)[1]; assert.deepEqual(JSON.parse(JSON.stringify(vm.runInNewContext(bands))).map(b => [b[2].toLowerCase(), b[0]]).reverse(), SIZES);
  assert.equal(sizeOf(0), 'small'); assert.equal(sizeOf(499), 'small'); assert.equal(sizeOf(500), 'medium'); assert.equal(sizeOf(9999), 'huge');
  assert.deepEqual(rowStock({}, NOW), {}); assert.deepEqual(rowStock({ stock: { food: 399.6, iron: -3 }, claims: [1, 2], conq: [{ c: 1 }, { c: 2, n: 1 }] }, NOW), { stk: [400, 400, 0, 0, 0, 0], hx: 3 });
  const n = (hx, food, t = NOW) => ({ t, hx, stk: [400, food, 200, 200, 200, 200] }), S = stocks([n(3, 400), n(4, 380), n(5, 39), n(700, 100), n(1, 0, NOW - 9 * DAY)], NOW);
  assert.deepEqual(S.all.food, [2, 1, 240]); assert.equal(S.all.n, 4); assert.equal(S.all.cap, 400); assert.deepEqual(S.small.food, [2, 1, 380]); assert.deepEqual(S.medium.food, [0, 0, 100]); assert.ok(!S.huge);
  assert.deepEqual(stocks([], NOW), {});
});

test('the newer features: tried and repeated from the record, the week and the coming back from the ledger', () => {
  const u = rowUse({ ppo: { w: 3, l: 1, d: 1 }, ems: { x: { l: 1, s: 2, o: NOW - DAY }, y: { l: 0, s: 0, o: NOW - 2 * DAY } }, tly: { mkt: 4, jvj: 1 }, tlf: { mkt: 77 }, emb: { z: {} } }).use;
  assert.deepEqual(u, { parpari: [5, 0], venture: [1, 0], embassy: [8, NOW - 2 * DAY], market: [4, 77], sanction: [1, 0] });
  assert.deepEqual(rowUse({}).use, {});
  const day = Math.floor(NOW / DAY), x = (id, use) => ({ id, use }), at = d => d * DAY;
  /* the first night only notes the counts: nobody is said to have used anything on it */
  const a = nextUse(null, [x('a', { market: [4, at(day - 30)] }), x('b', { parpari: [9, 0] })], day);
  assert.equal(a.today, null); assert.deepEqual(a.m, { a: { market: [4, day - 30, 0] }, b: { parpari: [9, day - 1, 0] } }); assert.equal(a.since, day);
  /* the next: one went on, one began, one did nothing; a nation gone is gone from it */
  const b = nextUse(a, [x('a', { market: [6, at(day - 30)], parpari: [1, 0] })], day + 1);
  assert.deepEqual(b.today, { market: 1, parpari: 1 }); assert.deepEqual(b.m, { a: { market: [6, day - 30, day + 1], parpari: [1, day + 1, day + 1] } });
  assert.deepEqual(nextUse(b, [x('a', { market: [6, 0] })], day + 2).today, {});
  /* nine nights on */
  const led = { since: day - 9, m: { a: { market: [6, day - 9, day - 1] }, b: { market: [2, day - 8, day - 8] }, c: { market: [5, day - 40, day - 2] }, d: { market: [1, day - 1, day - 1] } } };
  const A = [x('a', { market: [6, 0] }), x('b', { market: [2, 0] }), x('c', { market: [5, 0] }), x('d', { market: [1, 0] }), x('e', { market: [1, at(day)] })], s = useSummary(A, led, at(day) + HR);
  assert.deepEqual(s.k.market, { tried: 5, again: 3, wk: 4, old: 2, back: 1 }, 'c began before the ledger: whether it came back is not known'); assert.equal(s.nights, 9); assert.equal(s.of, 5);
  assert.deepEqual(useSummary(A, null, NOW).k.market, { tried: 5, again: 3, wk: null, old: null, back: null }); assert.equal(useSummary(A, null, NOW).since, '');
});

test('a day’s visitors are spread over ten documents, which the page adds up again', async () => {
  const kept = {}, db = { doc: p => ({ set: async o => { (kept[p] = kept[p] || []).push(o); } }) }, now = NOW;
  const auth = i => ({ uid: 'many' + i, token: { auth_time: now / 1000, firebase: { sign_in_provider: 'anonymous' } } });
  for (let i = 0; i < 600; i++) await visitStep(db, auth(i), { s: ['open', 'look'], m: i % 3 ? 0 : 1 }, now);
  const P = Object.keys(kept).sort(); assert.deepEqual(P, Array.from({ length: VISIT_PARTS }, (_, i) => `visitDays/2026-12-27-${i}`), 'every part takes its share');
  assert.ok(Math.max(...P.map(p => kept[p].length)) < 120, 'and none takes them all');
  const docs = P.map(p => ({ d: '2026-12-27', c: { open: kept[p].filter(o => o.c).length }, m: { open: kept[p].filter(o => o.m).length } })), [day, ...more] = visitDays([...docs, { d: '2026-12-26', c: { open: 7 } }, null]).reverse();
  assert.deepEqual([day.d, day.c.open, day.m.open, more.length, more[0].c.open], ['2026-12-27', 400, 200, 1, 7]);
  await assert.rejects(visitStep({ doc: () => ({ set: async () => { throw new Error('busy'); } }) }, auth('x'), { s: ['open'] }, now), /busy/, 'a write that fails says so to the page, which does not listen');
});

test('the page never waits for the count: refused, unanswered or broken, it says nothing and holds nothing up', async () => {
  const shim = read('src/shim.js'), src = shim.slice(shim.indexOf('  var VIS = {'), shim.indexOf('  /* the address this browser plays from'));
  assert.ok(src.includes('function visitSend') && src.includes('function visitStart'));
  const loose = []; const on = e => loose.push(e); process.on('unhandledRejection', on);
  for (const answer of [() => Promise.reject(new Error('refused')), () => new Promise(() => {})]) {
    const asked = [], W = { edictumVisitQ: ['look'] }, late = [];
    const V = new Function('window', 'A', 'call', 'inFr', 'navigator', 'setTimeout', 'clearTimeout', src + 'return { visitStart, VIS };')(W, {}, (n, d) => { asked.push(d); return answer(); }, () => false, { userAgent: 'x' }, (f, ms) => { late.push([f, ms]); return late.length; }, () => {});
    assert.equal(V.visitStart({ isAnonymous: true, metadata: { creationTime: new Date().toUTCString() } }, true), undefined, 'the start goes on at once');
    assert.equal(W.edictumVisit('found'), undefined); assert.equal(late.at(-1)[1], 4000, 'after the first save'); late.at(-1)[0]();
    assert.deepEqual(asked.map(d => d.s), [['look', 'open'], ['found']]);
  }
  await new Promise(r => setTimeout(r, 20)); process.off('unhandledRejection', on); assert.equal(loose.length, 0, 'no error reaches the page');
  /* the game's own side: a broken counter does not reach the founding either */
  const game = read('game/parts/js/0470-front-page.js'), fn = game.match(/^function hmVisit\(k\)\{.*$/m)[0];
  new Function('window', 'S', fn + "hmVisit('found');")({ edictumVisit() { throw new Error('broken'); } }, { nation: {} });
});

test('a first visit: a guest’s own, each step once, filed under the day it began, and nothing about the visitor', () => {
  const tok = (o = {}) => ({ auth_time: (NOW - HR) / 1000, firebase: { sign_in_provider: 'anonymous' }, ...o }), had = new Map();
  assert.deepEqual(visitNew('u', tok(), { s: ['open', 'look', 'look', 'nonsense', '__proto__'], m: 1 }, NOW, had), { day: '2026-12-27', on: 'm', s: ['open', 'look'] });
  assert.equal(visitNew('u', tok(), { s: ['open'] }, NOW, had), null, 'had it'); assert.deepEqual(visitNew('u', tok(), { s: ['open', 'touch'] }, NOW, had).s, ['touch']);
  assert.equal(visitNew('v', tok({ auth_time: (NOW - HR) / 1000 - VISIT_FOR / 1000 }), { s: ['open'] }, NOW, had), null, 'an older account'); assert.equal(visitNew('v', tok({ firebase: { sign_in_provider: 'google.com' } }), { s: ['open'] }, NOW, had), null);
  assert.equal(visitNew('v', {}, { s: ['open'] }, NOW, had), null); assert.equal(visitNew('v', tok(), {}, NOW, had), null);
  assert.equal(visitNew('w', tok({ auth_time: (NOW - 6 * HR + 21 * 60000) / 1000 + 5 * 3600 }), { s: ['found'] }, T('2026-12-27T05:40:00Z'), had).day, '2026-12-27');
  assert.deepEqual(Object.keys(visitDays([{ d: '2026-12-27', c: { open: 2, evil: 4 }, uid: 'x' }])[0]), ['d', 'c', 'm']); assert.equal(visitDays([{ d: 'x' }]).length, 0);
  const src = read('functions/visits.js'); assert.match(src, /db\.doc\(`visitDays\/\$\{v\.day\}-\$\{part\}`\)\.set\(\{ d: v\.day, \[v\.on\]:/); assert.equal((src.match(/\.set\(\{/g) || []).length, 1, 'one write, of totals');
  for (const f of ['firestore.rules', 'firestore.forbidden.rules']) assert.match(read(f), /match \/visitDays\/\{day\} \{ allow read, write: if (false|frIn\(\) && \(false\)); \}/);
  assert.match(read('functions/accounts.js'), /if \(d\.op === 'visit'\) return visitStep\(db, req\.auth, d\);/); assert.match(read('functions/forbidden.js'), /FR_SHUT_OPS = \[[^\]]*'visit'/);
});

/* src/shim.js, the visit's part, with a clock of its own */
function shim({ fresh = true, made = Date.now(), anon = true, fr = false, queued } = {}) {
  const s = read('src/shim.js'), cut = s.slice(s.indexOf('  var VIS = {'), s.indexOf('  /* the address this browser plays from')), sent = [], T_ = [], wait = [];
  const c = { window: { edictumVisitQ: queued }, A: {}, inFr: () => fr, navigator: { userAgent: 'x Mobile' }, Date, Array, setTimeout: (f, ms) => { wait.push(ms); return T_.push(f); }, clearTimeout: n => { T_[n - 1] = null; }, call: (n, d) => { sent.push(d); return Promise.resolve(); } };
  vm.createContext(c); vm.runInContext(cut + `;this.start=()=>visitStart({isAnonymous:${anon},metadata:{creationTime:${JSON.stringify(new Date(made).toUTCString())}}},${fresh});`, c);
  return { say: k => c.window.edictumVisit(k), start: () => c.start(), run: () => T_.splice(0).forEach(f => f && f()), sent, wait };
}
const plain = v => JSON.parse(JSON.stringify(v));
test('the page: what comes before the sign-in waits for it, a reload adds no first step, and an old account says nothing', () => {
  const a = shim({ queued: ['look'] }); a.say('touch'); assert.equal(a.sent.length, 0); a.start(); assert.deepEqual(plain(a.sent), [{ op: 'visit', s: ['look', 'touch', 'open'], m: 1 }]);
  a.say('touch'); a.say('quick'); a.say('go'); a.run(); assert.deepEqual(plain(a.sent[1].s), ['quick', 'go'], 'together, and none twice');
  a.say('found'); a.say('fq'); assert.ok(a.wait.at(-1) >= 2000 && a.wait[0] <= 500, 'the founding waits for the nation’s first save'); a.run(); assert.deepEqual(plain(a.sent[2].s), ['found', 'fq']);
  const b = shim({ fresh: false, queued: ['look', 'form', 'go'] }); b.start(); b.say('touch'); b.run(); assert.deepEqual(plain(b.sent.map(x => x.s)), [['form', 'go']], 'after the reload into another region');
  for (const o of [{ made: Date.now() - 4 * HR }, { anon: false }, { fr: true }]) { const c = shim(o); c.say('look'); c.start(); c.say('found'); c.run(); assert.equal(c.sent.length, 0); }
  assert.match(read('src/shim.js'), /visitStart\(user, fresh\);\n\s*versionWatch\(\);/);
  for (const k of [...G.matchAll(/hmVisit\('([a-z]+)'\)/g)].map(m => m[1]).concat(Object.values(vm.runInNewContext('(' + /const HM_VIS=(\{[^}]*\})/.exec(G)[1] + ')')))) assert.ok(VISIT_STEPS.includes(k), k);
});

/* the page's words, from what the server counts */
const helpers = `var noPage='';const DAY=864e5,esc=s=>String(s).replace(/</g,'&lt;'),rel=()=>'an hour ago',stN=v=>v==null?'–':String(v),stPc=(k,of)=>of?Math.round(k/of*100)+'%':'–',stDay=d=>d,ST_ACT={spy:['Spy missions'],claim:['Hexes claimed']},ADMST={reg:''},RES=['food','timber','iron','oil','goods'],RES_INFO={food:['Food'],timber:['Timber'],iron:['Iron'],oil:['Oil'],goods:['Goods']};
  const stCols=(t,h,rows)=>'[cols '+t+' '+rows.map(r=>r[1]).join()+']',stBar=(l,k,of,n)=>'[bar '+l+' '+k+'/'+of+(n||'')+']',stTbl=(h,r)=>'<table>'+h.map(x=>x[0]).join('|')+r.join('')+'</table>',stFold=(s,b)=>'<details>'+s+b+'</details>',stSec=(t,h,b)=>t+h+b,ST_TABS=[['content'],['ops']],ST_GLOSSARY={},AW_KINDS=[],portalOk=v=>v!==noPage,render=()=>{},document={addEventListener(){}};`;
const P = vm.runInNewContext(`${helpers}${page}\n({sv7Runs,sv7Nights,sv7Morning,sv7Visits,sv7First,sv7Stocks,sv7Use,ST_USE,ST_FIRST,ST_TABS,shut(v){noPage=v;}})`);
const words = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
test('the page has a word for everything the server counts', () => {
  assert.deepEqual(Object.keys(P.ST_USE).sort(), [...USE_KEYS].sort()); assert.deepEqual(Object.keys(P.ST_FIRST).sort(), [...FIRST_KEYS].sort()); assert.deepEqual(plain(P.ST_TABS.map(t => t[0])), ['content', 'stocks', 'ops']);
  for (const f of ['sv7Morning(d.mor,d.nights)', 'sv7Nights(d.nights)', 'sv7Visits(d,R)', 'sv7First(d)', 'sv7Use(d)', 'sv7Stocks(d,R)', 'sv7Morning(AOQ.mor,AOQ.nights)']) assert.ok(G.includes('${' + f) || G.includes('=>' + f) || G.includes(':' + f) || G.includes('body' + f) || G.includes(f), f);
  assert.equal(P.sv7Runs(span('2026-12-11', 15)), '11 to 25 December'); assert.equal(P.sv7Runs(['2026-12-03', '2026-12-30', '2026-12-31', '2027-01-01']), '3 December and 30 December to 1 January');
});
test('the morning summary in words, with a warning when the night is missing', () => {
  const yest = new Date(Date.now() - DAY).toISOString().slice(0, 10), M = { d: yest, f: { a1: [90, 60, 1], dec1: [1200, 1300, 0], deciders1: [40, 41, 0], visitors1: [31, 62, -1], new1: [1, 5, 0] }, up: [{ g: 'use', k: 'market', v: 30, u: 12 }], down: [{ g: 'act', k: 'spy', v: 4, u: 20 }], base: { n: 10, from: '2026-12-01', to: '2026-12-10' } };
  const h = words(P.sv7Morning(M, { late: false }));
  for (const w of ['Yesterday, ', '90 nations played, more than usual (60).', '40 nations decided 1200 edicts, about as usual (1300).', '31 new visitors opened the game, fewer than usual (62), and 1 nation was founded, about as usual (5).', 'Well up: The Bureau’s market 30 nations (usually 12).', 'Well down: Spy missions 4 (usually 20).', '10 nights recorded from 1 December to 10 December']) assert.ok(h.includes(w), w + ' in ' + h);
  assert.ok(!/not been recorded/.test(h)); assert.match(P.sv7Morning({ ...M, d: '2026-12-10' }, { late: true }), /The last night on record, 10 December[\s\S]*role="alert"[\s\S]*admin-watch/);
  P.shut('admin-watch'); const mod = P.sv7Morning({ ...M, d: '2026-12-10' }, { late: true }); P.shut(''); assert.ok(/not been recorded/.test(mod) && !mod.includes('admin-watch'), 'a moderator, who has no alerts page, gets no link to it');
  assert.match(words(P.sv7Morning({ d: yest, f: { a1: [9, null, 0] }, base: { n: 0 } })), /9 nations played\. No night before it is on record/); assert.equal(P.sv7Morning(null), '');
  assert.match(words(P.sv7Nights({ last: { d: '2026-12-26', at: 1 }, est: span('2026-12-11', 15), miss: [], late: false })), /26 December , taken an hour ago\. The nights of 11 to 25 December were missed/); assert.match(P.sv7Nights({ last: { d: '2026-12-08', at: 1 }, est: [], miss: ['2026-12-09'], late: false }), /role="alert">Missing: 9 December/);
});
test('the visitors, the first day, the storehouses and the newer features in words', () => {
  const V = [{ d: '2026-12-27', c: { open: 30, look: 28, touch: 20, go: 9, found: 6, quick: 5, fq: 4, form: 5, ff: 2, region: 3 }, m: { open: 10, look: 9, touch: 5, go: 1, found: 0 } }], v = words(P.sv7Visits({ visits: V }, {}));
  for (const w of ['[bar Opened the game 40/40]', '[bar Founded a nation 6/40]', 'Most stop before “Chose how to found a nation”: 15 of the 25', 'Quick Found, on the front page 5 4 80%', '3 visitors chose another region']) assert.ok(v.includes(w), w + ' in ' + v);
  assert.match(P.sv7Visits({ visits: [] }, {}), /the first figures come with the next new visitor/);
  const F = { of: 100, stayed: 40, k: { ...Object.fromEntries(FIRST_KEYS.map(x => [x, [0, 0]])), claim: [50, 30], spy: [4, 4] }, by: [[0, 2, 60, 10], [3, 5, 40, 30], [6, 9, 0, 0]] }, f = words(P.sv7First({ first: F }));
  assert.ok(f.includes('Claimed land 50 50% 60% 20% +40'), f); assert.match(f, /Too few to tell \(1\)[\s\S]*Sent a spy 4/); assert.ok(f.includes('[bar 0 to 2 things 10/60 of 60 stayed]')); assert.ok(!f.includes('6 to 9')); assert.match(P.sv7First({ first: { of: 0 } }), /week old yet/);
  const z = { n: 10, cap: 800, ...Object.fromEntries(RES.map(r => [r, [2, 3, 120]])) }, s = P.sv7Stocks({ stk: { all: z, small: z }, history: [] }, {});
  assert.match(s, /30% nearly empty, 50% in between, 20% full/); assert.match(s, /starts once two nights are recorded\./); assert.match(P.sv7Stocks({ stk: { all: z }, history: ['2026-12-27', '2026-12-28'].map(d => ({ d, stk: { all: z } })) }, {}), /\[cols Full 20,20\]/); assert.match(P.sv7Stocks({ stk: {}, history: [] }, {}), /No nation played/);
  const k = Object.fromEntries(USE_KEYS.map(x => [x, { tried: 0, again: 0, wk: null, old: null, back: null }])); k.parpari = { tried: 5, again: 4, wk: 3, old: 2, back: 1 };
  const w = words(P.sv7Use({ use: { of: 10, since: '2026-12-27', nights: 2, k }, history: [{ d: 'x', use: { parpari: 3 } }, { d: 'y', use: { parpari: 4 } }] }));
  assert.ok(w.includes('Par Pari 5 50% 4 80% 3 3.5 50% 1 of 2'), w); assert.match(w, /fills up until 3 January/); assert.match(P.sv7Use({ use: { of: 0 } }), /No nation played/);
});

test('the whole page: an estimate is marked as one wherever a night is shown', () => {
  const rows = [row('a', { name: 'A', reg: 'mer', founded: NOW - 9 * DAY, updatedAt: NOW - HR, stock: { food: 10 }, tly: { mkt: 2 }, tlf: { mkt: NOW - DAY, claim: NOW - 9 * DAY + HR } })];
  const g = { at: NOW, rows, accts: [], devices: [], posts: {}, finery: [], days: [night('2026-12-10', { a1: 5 }), { ...rebuildNight({ at: NOW, rows, accts: [] }, '2026-12-20', NOW) }, night('2026-12-26', { a1: 6 })], visits: [{ d: '2026-12-26', c: { open: 2 } }], use: null }, d = summarize(g), r = summarize(g, 'mer');
  assert.deepEqual(d.history.map(h => !!h.est), [false, true, false]); assert.ok(d.act.days.find(x => x.d === '2026-12-20').est); assert.equal(d.nights.est.length, 1); assert.equal(d.nights.miss.length, 14);
  assert.deepEqual(d.visits, [{ d: '2026-12-26', c: { open: 2 }, m: {} }]); assert.equal(d.first.of, 1); assert.equal(d.stk.all.n, 1); assert.equal(d.use.k.market.again, 1); assert.equal(d.mor.d, '2026-12-26');
  assert.ok(!('visits' in r) && !('mor' in r), 'one region has no visitors and no summary of its own'); assert.ok(r.nights && r.first && r.stk && r.use);
  assert.ok(G.includes('x.a7>0&&!x.est'), 'the news’ reach is never a share of an estimate'); assert.match(G, /e\?' est':''/);
  const s = snapshot(g, NOW); assert.equal(s.all.stk.all.n, 1); assert.deepEqual(Object.keys(s.regs.mer.stk), ['all']); JSON.stringify(s, (k, v) => { assert.notEqual(v, undefined, k); return v; });
});
