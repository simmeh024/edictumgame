// An honest save's headline population matches its record. On 13 Nov 2026 a phone's decision made at 18:51 was saved
// at 19:34 with the 18:51 population; the rules count growth from the server's time of the last save, so the next save
// (44 minutes of growth higher) had to be held below its record, and every game's fair-play check listed the player.
// Now a save that goes out well after its action carries the population of the moment it is sent (game/edictum.html,
// popFresh); the server holds an update's headline to what the rules allow by its own clock (functions/civic.js,
// heldPop; the page used to, by performance.now(), which stops while a phone sleeps); and auditNation lists a record
// only beyond what an hour of clock difference explains.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heldPop, pastSkew, SKEW_MS, popFrom, countsFrom, LATE_MS } from '../functions/civic.js';
import { gameSource } from '../game/source.mjs';

const DAY = 864e5, MIN = 60000;
const src = gameSource();
const piece = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i + from.length); assert.ok(i > 0 && j > i, from); return src.slice(i, j); };

/* the growth curve and popFresh, as the game has them */
const G = vm.createContext({ Math, DAY, npcPop: () => { throw new Error('a computer nation'); }, npcMig: () => 0, rateOf: () => 0.18 });
vm.runInContext([piece('function logistic(', '\n'), piece('function popNow(', '\n}\n') + '\n}', piece('function warLoss(', '\n'), piece('function migNet(', '\n'),
  piece('const POP_FRESH=', 'async function writeRemote(').replace('const POP_FRESH', 'var POP_FRESH')].join('\n'), G);
/* what firestore.rules (grows) lets a save's headline be, at time t, after a last save of pop at server time at */
const rules = (pop, at, t) => { const d = (t - at) / DAY; return pop * Math.pow(1.35, d) + 3 * d + 0.0001; };
const T0 = Date.UTC(2026, 10, 13, 18, 50, 58), lev = () => ({ pop: 5.9413, popAt: T0, updatedAt: T0, pk: 1178.53, pr: 0.17928, mig: { i: 0.02, o: 0.0015 } });

test('a save sent long after its action carries the population of the moment it goes out', () => {
  const n = lev(), at = T0 + 44 * MIN, want = G.popNow(lev(), at);
  assert.equal(G.popFresh(n, at), n);
  assert.equal(n.popAt, at); assert.equal(n.pop, want); assert.ok(want > 5.9413 + 0.02);
  assert.equal(n.updatedAt, T0, 'the action keeps its own time');
});
test('the curve goes on the same from the later point', () => {
  const flat = { ...lev(), mig: null }, a = G.popFresh({ ...flat }, T0 + 44 * MIN);
  assert.ok(Math.abs(G.popNow(a, T0 + 3 * 3600000) - G.popNow(flat, T0 + 3 * 3600000)) < 1e-9);
  const m = G.popFresh(lev(), T0 + 44 * MIN);
  assert.ok(Math.abs(G.popNow(m, T0 + 3 * 3600000) - G.popNow(lev(), T0 + 3 * 3600000)) < 1e-4, 'migration: within a hundred people');
});
test('a save sent within a minute of its action, a computer nation, a record without a time: left as they are', () => {
  for (const [n, at] of [[lev(), T0 + 59000], [{ ...lev(), npc: true }, T0 + 44 * MIN], [{ ...lev(), popAt: 0 }, T0 + 44 * MIN], [lev(), T0 - 5 * MIN]]) {
    const before = JSON.stringify(n); G.popFresh(n, at); assert.equal(JSON.stringify(n), before);
  }
});

test('heldPop: an update within what the rules allow is saved as it is', () => {
  const at = T0, now = T0 + 30 * MIN;
  for (const p of [10, 10.05, 10.12]) assert.equal(heldPop(p, 10, at, now), p);
  assert.equal(heldPop(9.5, 10, at, now), 9.5, 'a fall');
});
test('heldPop: above that, within an hour of clock difference, held to the most the rules allow — which they still allow when it lands', () => {
  const at = T0, now = T0 + 30 * MIN, h = heldPop(10.2, 10, at, now);
  assert.ok(h < 10.2 && h >= rules(10, at, now) - 0.0002, String(h));
  for (const late of [now, now + 200, now + 120000]) assert.ok(h <= rules(10, at, late), 'the rules take it at ' + (late - now) + ' ms');
  assert.equal(Math.round(h * 1e4) / 1e4, h, 'to four places, as the shim rounds a headline');
  assert.ok(heldPop(10.37, 10, at, now) < 10.37, 'the most an hour ahead explains');
});
test('heldPop: beyond what an hour of clock difference explains, held to the same most, however far beyond', () => {
  const at = T0, now = T0 + 30 * MIN, edge = rules(10, at, now + SKEW_MS), most = heldPop(10.2, 10, at, now);
  for (const p of [edge + 0.01, 100, 1e9]) { assert.equal(heldPop(p, 10, at, now), most, String(p)); assert.ok(pastSkew(p, 10, at, now)); }
  for (const p of [9.5, 10, 10.2, edge - 0.01]) assert.ok(!pastSkew(p, 10, at, now), String(p));
  assert.ok(most <= rules(10, at, now));
});

/* 31 Dec 2026, a Double under way: a nation of 50 million growing at the top rate (RATE_TOP), counting in 12.7 million
   people from new land over two days, with migrants besides. After a night away its saves were refused, and for as long as
   its people were ahead of the limit, two days and more */
test('a nation counting in people while its growth is at the top saves after a night away, at the most the rules allow', () => {
  const at = T0, HR = 60 * MIN, n = { pop: 50.7, popAt: at, pk: 4750, pr: 0.29, mig: { i: 0.9, o: 0 } };
  const ramp = t => 12.7 * (t - at) / (50 * HR), page = t => G.popNow(n, t) + ramp(t);
  let had = 50.3, ts = at;
  for (const h of [8.8, 8.9, 9.5, 12, 20, 33]) {
    const t = at + h * HR, p = page(t), kept = heldPop(p, had, ts, t);
    assert.ok(p > rules(had, ts, t), h + ' h: ahead of the limit');
    assert.ok(kept <= rules(had, ts, t) && kept >= rules(had, ts, t) - 0.0003, h + ' h: saved, at the most');
    assert.ok(kept > had, h + ' h: and it grows'); had = kept; ts = t;
  }
  assert.ok(pastSkew(page(at + 8.8 * HR), 50.3, at, at + 8.8 * HR), 'more than a clock an hour ahead explains: refused until 31 Dec');
  /* once the people are in and the rate is back to its own, the limit catches up and nothing is held */
  const after = { ...n, pop: page(ts), popAt: ts, pr: 0.16 }, later = ts + 3 * DAY;
  assert.equal(heldPop(G.popNow(after, later), had, ts, later), G.popNow(after, later));
});

test('the 13 Nov saves, replayed: with popFresh and heldPop the headline matches the record', () => {
  const lastTs = Date.UTC(2026, 10, 13, 17, 16, 25), lateTs = Date.UTC(2026, 10, 13, 19, 34, 54), nextAt = Date.UTC(2026, 10, 13, 19, 35, 30);
  /* before: the late save carried 18:51's population, the next one was held below its record */
  const stale = 5.9413, fresh = 5.9740;
  assert.ok(heldPop(fresh, stale, lateTs, nextAt) < fresh - 0.03);
  /* now: the late save is brought up to 19:34, and nothing has to be held */
  const sent = G.popFresh(lev(), lateTs);
  assert.equal(heldPop(sent.pop, 5.8622, lastTs, lateTs), sent.pop);
  const next = G.popNow(sent, nextAt);
  assert.equal(heldPop(next, sent.pop, lateTs, nextAt), next);
});

/* ── a save that lands long after its page worked the population out (25 Dec 2026) ── */
const HOUR = 60 * MIN, limit = (pop, at, t) => rules(pop, at, t) - 0.0001;
/* A young nation seen live: saved at 03:32, a decision at 04:21 whose save landed at 15:45:10, the next save 8 seconds later. Its growth as
   its record has it (pk, pr): 18.69 million by then */
const YOUNG = { p0: 16.6065, t0: Date.UTC(2026, 11, 25, 3, 32, 0, 780), pop: 16.7816, popAt: Date.UTC(2026, 11, 25, 4, 21, 52, 827), ts: Date.UTC(2026, 11, 25, 15, 45, 10, 747), pk: 3173.59, pr: 0.2282 };
const youngAt = t => G.popNow({ pop: YOUNG.pop, popAt: YOUNG.popAt, pk: YOUNG.pk, pr: YOUNG.pr, mig: null }, t);

test('a late save, replayed: counted from when it landed the next saves are held for hours, counted from its population’s moment they are not', () => {
  const next = YOUNG.ts + 8000, pop = youngAt(next);
  assert.ok(Math.abs(pop - 18.69) < 0.02, String(pop));
  /* counted from when it landed: beyond an hour's allowance for over nine hours (refused then, held since 31 Dec) */
  for (const h of [0, 3, 6, 9]) { const t = next + h * HOUR, p = youngAt(t); assert.ok(pastSkew(p, YOUNG.pop, YOUNG.ts, t) && heldPop(p, YOUNG.pop, YOUNG.ts, t) < p, h + ' h later'); }
  /* now: the save names its population's moment, which the record keeps, and nothing is held or refused */
  const from = popFrom(YOUNG.pop, YOUNG.popAt, YOUNG.p0, YOUNG.t0, YOUNG.ts);
  assert.equal(from, YOUNG.popAt);
  const at = countsFrom(from, YOUNG.ts);
  assert.equal(at, YOUNG.popAt);
  assert.ok(pop <= limit(YOUNG.pop, at, next)); assert.equal(heldPop(pop, YOUNG.pop, at, next), pop);
  /* and that save, worked out as it went, counts from itself again */
  assert.equal(countsFrom(popFrom(pop, next, YOUNG.pop, at, next), next), next);
});

test('popFrom: never before the last save’s moment, nor before that population could have grown to this one', () => {
  const at = T0, now = T0 + 10 * HOUR;
  assert.equal(popFrom(10, at - 5 * HOUR, 10, at, now), at, 'an older moment than the last save’s is that one');
  /* the most ten hours allow, said to be from nine hours ago: it counts from now all the same */
  const top = limit(10, at, now);
  assert.ok(now - popFrom(top - 1e-9, at + HOUR, 10, at, now) < 100);
  /* what four hours allow, said to be from the last save's moment: from four hours on, to the second */
  const f = popFrom(limit(10, at, at + 4 * HOUR), at, 10, at, now);
  assert.ok(Math.abs(f - (at + 4 * HOUR)) < 1000, String(f - at));
  assert.ok(limit(10, at, f) >= limit(10, at, at + 4 * HOUR) - 1e-9);
});

test('popFrom: this moment for a save with no time of its own, one from the future, or a population past the limit', () => {
  const at = T0, now = T0 + 10 * HOUR;
  for (const t of [NaN, 0, -5, undefined, now, now + HOUR]) assert.equal(popFrom(10, t, 10, at, now), now, String(t));
  assert.equal(popFrom(900, at + HOUR, 10, at, now), now);
  assert.equal(popFrom(10, at + HOUR, 10, 0, now), now, 'a last save without a time');
  assert.equal(popFrom(10, at + HOUR, 10, now, now), now);
});

test('at most three days back, by the save and by the record', () => {
  const at = T0, now = T0 + 20 * DAY;
  assert.equal(popFrom(10, at, 10, at, now), now - LATE_MS); assert.equal(LATE_MS, 3 * DAY);
  assert.equal(countsFrom(at, now), now - LATE_MS);
  assert.equal(countsFrom(now - HOUR, now), now - HOUR);
  for (const pf of [NaN, 0, undefined, now, now + HOUR]) assert.equal(countsFrom(Number(pf), now), now, String(pf));
});

/* saves compound (each starts from the last), so the most the rules ever let a nation reach is what saving without a pause
   would: the curve p' = ln(1.35) p + 3 a day */
test('naming old moments wins nothing: a page that does it at every save never passes what saving without a pause always allowed', () => {
  const L = Math.log(1.35), ever = d => (10 + 3 / L) * Math.exp(L * d) - 3 / L;
  for (const [every, claim] of [[MIN, () => 1], [HOUR, t => t - 2 * HOUR], [7 * HOUR, t => t - 40 * DAY], [30 * HOUR, () => T0]]) {
    let pop = 10, at = T0, ts = T0;
    for (let i = 1; i <= 60; i++) {
      const now = T0 + i * every, most = limit(pop, at, now);
      assert.ok(most <= ever((now - T0) / DAY) * (1 + 1e-9), `${every / HOUR} h, save ${i}: ${most} of ${ever((now - T0) / DAY)}`);
      const next = most - 1e-9, from = popFrom(next, claim(now), pop, at, now);
      assert.ok(from >= at && from <= now);
      pop = next; ts = now; at = countsFrom(now - from > MIN ? from : NaN, ts);
    }
  }
});

/* auditNation, with what it needs for a plain record */
const A = vm.createContext({ Math, Date, Map, Number, Array, DAY, S: { uid: 'me', db: null }, fmtPop: m => m.toFixed(2) + ' million', RES: [], NPC_SET: new Set(), REF_EPOCH: 0 });
vm.runInContext(piece('const AC_EPOCH=', '/* no army stronger').replace('const AC_EPOCH', 'var AC_EPOCH'), A);
const audit = (rec, head) => { const now = Date.UTC(2026, 10, 13, 20), n = { pop: rec, founded: now - 2 * DAY }, why = A.auditNation(n, { _pop: head, _ts: now - MIN }, 'them', now, false); return { why, pop: n.pop }; };
test('auditNation: an honest save held below its record is held to its headline, not listed', () => {
  const a = audit(5.9859, 5.9687);
  assert.equal(a.why.length, 0, a.why.join(' ')); assert.equal(a.pop, 5.9687);
  assert.equal(audit(10 * Math.pow(1.35, 1 / 24) + 3 / 24, 10).why.length, 0, 'the most an hour explains');
});
test('auditNation: a record past what an hour explains is listed, and held all the same', () => {
  const a = audit(900, 10);
  assert.match(a.why.join(' '), /Its record claims 900\.00 million people; its save declared 10\.00 million\./); assert.equal(a.pop, 10);
  assert.equal(audit(10 * Math.pow(1.35, 1 / 24) + 3 / 24 + 0.01, 10).why.length, 1);
});
