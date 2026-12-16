// Online over time (15 Dec 2026): the Overview's Online card (game/parts/js/2026-12-11-overview-cards.js) and the charts
// it opens (game/lazy/onlinehist.js), drawn from the server's count every five minutes (functions/online-log.js, op
// onlineRange; its own checks are test/online-log.test.mjs). Here: the cards as the owner asked for them, the card's
// line and words, and the charts' spans, days and trend on the portal's clock in two zones. The dialog in a real portal
// is in test/overview-cards-e2e.mjs.
//   node --test test/online-history.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const game = gameSource();
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const part = read('game/parts/js/2026-12-11-overview-cards.js'), lazy = read('game/lazy/onlinehist.js');
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, k = src.indexOf('{', i);
  for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) break; } return src.slice(i, k + 1); };
const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
const plain = v => JSON.parse(JSON.stringify(v));

test('the cards as the owner asked: Nations and the Online card first in the first row; Players, Playing now and In space in the middle', () => {
  const players = part.slice(part.indexOf('const players=['), part.indexOf('const world=['));
  const world = part.slice(part.indexOf('const world=['), part.indexOf('const desk=['));
  assert.match(players, /^const players=\[\n\s*\{k:'nations',kick:'Nations',v:d\.all,l:'nations in all, dormant ones included',to:'Player search',to2:'admin-players'/, 'the total nation count, top left');
  assert.match(players, /\{k:'nations',[^\n]*\n\s*\{k:'hist',kick:'Online 24 h',dlg:1,v:hs&&hs\.c\?hs\.hi:null,l:'most online at once in the last 24 hours',spark:aohSpark\(AOH\.d\),sub:aohSub\(\)\}/);
  assert.doesNotMatch(players, /k:'players'/);
  assert.match(world, /\{k:'players',kick:'Players',v:d\.active,l:`active in the last \$\{DORMANT_DAYS\} days`,to:'Statistics',to2:'admin-stats'[^\n]*\n\s*\{k:'live',kick:'Playing now'[^\n]*\n\s*\{k:'space',kick:'In space',dlg:1,/, 'Players, Playing now, In space');
  assert.doesNotMatch(world, /k:'nations'|wide:1/);
  assert.doesNotMatch(players, /k:'live'/);
  assert.match(part, /\$\{row\('players','Players',players\)\}\$\{row\('world','The world',world,' akc-g3'\)\}/, 'three cards in the middle row');
  assert.match(fnOf(part, 'aoCards'), /aoTrainLoad\(\);aohLoad\(\);/, 'the Overview asks for the last 24 hours');
  assert.match(part, /if\(t\.closest\('\[data-act="admin-refresh"\]'\)&&S\.isOwner\)\{aoTrainLoad\(true\);aohLoad\(true\);return;\}/, 'and again on Count again');
  assert.match(fnOf(part, 'aohLoad'), /adminRequest\(\{op:'onlineRange',from:now-DAY,to:now,pf:now-2\*DAY,pt:now-DAY\}\)/);
  /* the charts are a lazy page: only admins open them */
  assert.match(part, /LZ_API\.onlinehist=\(\)=>\(\{S,AOH,esc,adminRequest,aoDlg,zone:cagZone,zoneOffset:cagOffset,zoneName:z=>admTzName\(z\|\|admTzDevice\(\)\)\}\)/);
  assert.match(fnOf(part, 'aohOpen'), /lzLoad\('onlinehist'\)\.then\(go,/);
  assert.ok(!game.includes('function aohWin('), 'the charts are not in game.js');
  assert.match(fnOf(part, 'aoDlg'), /const k=id\.replace\(\/\^ao-\/,''\);/, 'focus goes back to the card that opened the dialog');
});

test('the Online card\'s line and words', () => {
  const ctx = vm.createContext({ DAY, AOH: { d: null, err: '' }, esc: s => String(s), aoHM: t => new Date(t).toISOString().slice(11, 16) });
  vm.runInContext(`${fnOf(part, 'aohSpark')}\n${fnOf(part, 'aohSub')}\nthis.T={aohSpark,aohSub};`, ctx);
  const { aohSpark, aohSub } = ctx.T, to = Date.UTC(2026, 11, 15, 12);
  const t = [], n = [];
  for (let a = to - DAY + 5 * MIN; a <= to; a += 5 * MIN) if (a < to - 10 * HOUR || a > to - 8 * HOUR) { t.push(a); n.push(a % 7); }
  const svg = aohSpark({ t, n, to });
  assert.match(svg, /^<svg class="akc-spark" viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true"/);
  assert.equal((svg.match(/M/g) || []).length, 4, 'two runs, broken at the two hours with no count: a line and an area each');
  assert.equal(aohSpark({ t: [to], n: [1], to }), '', 'one count is no line');
  assert.equal(aohSpark(null), '');
  assert.equal(aohSub(), 'counting…');
  ctx.AOH.err = 'x'; assert.equal(aohSub(), 'could not be read');
  ctx.AOH.d = { sum: { c: 0 } }; assert.equal(aohSub(), 'no counts yet in the last 24 hours');
  const day = { from: to - 2 * DAY, to: to - DAY };
  ctx.AOH.d = { sum: { c: 288, avg: 6.5, hi: 12, hiT: Date.UTC(2026, 11, 14, 21, 35) }, prev: { ...day, c: 280, avg: 5 } };
  assert.equal(aohSub().replace(/<[^>]+>/g, ''), 'at 21:35 · mean 6.5 · ▲ 30% more on the day before');
  ctx.AOH.d.prev.avg = 8;
  assert.equal(aohSub().replace(/<[^>]+>/g, ''), 'at 21:35 · mean 6.5 · ▼ 19% fewer on the day before');
  ctx.AOH.d.prev.c = 100;
  assert.equal(aohSub(), 'at 21:35 · mean 6.5', 'too few counts the day before: no comparison');
});

/* the charts' file, with a stand-in for what the game lends it: the portal's zone and the game's own offset helper */
function charts(z) {
  const ctx = vm.createContext({ window: {}, document: {}, Intl, Date, Math });
  vm.runInContext(`${fnOf(game, 'cagOffset')}\nthis.cagOffset=cagOffset;`, ctx);
  vm.runInContext(lazy, ctx);
  return ctx.window.EdictumLazy.onlinehist({ AOH: null, esc: s => String(s), adminRequest: async () => ({}), aoDlg: () => null,
    zone: () => z, zoneOffset: ctx.cagOffset, zoneName: () => z }).test;
}

test('the spans on the portal\'s clock: Mexico City', () => {
  const C = charts('America/Mexico_City'), now = Date.UTC(2026, 11, 16, 3, 30); /* Tue 15 Dec 21:30 in Mexico City (UTC−6) */
  const local = (y, m, d, h = 0) => Date.UTC(y, m - 1, d, h + 6);
  assert.equal(C.ymd(now), '2026-12-15');
  const h24 = C.aohWin('24', now);
  assert.deepEqual([h24.from, h24.to, h24.pf, h24.pt, h24.kind, h24.live], [now - DAY, now, now - 2 * DAY, now - DAY, 'raw', true]);
  const wk = C.aohWin('wk', now);
  assert.equal(wk.from, local(2026, 12, 14), 'the week begins on Monday 14 Dec, midnight there');
  assert.equal(wk.to, local(2026, 12, 21)); assert.equal(wk.end, now);
  assert.equal(wk.pf, local(2026, 12, 7)); assert.equal(wk.pt, local(2026, 12, 7) + (now - wk.from), 'the same time last week');
  assert.equal(wk.name, 'This week, Mon 14 Dec to Sun 20 Dec');
  const mo = C.aohWin('mo', now);
  assert.deepEqual([mo.from, mo.to, mo.pf, mo.kind], [local(2026, 12, 1), local(2027, 1, 1), local(2026, 11, 1), 'days']);
  assert.equal(mo.pt, local(2026, 11, 1) + (now - mo.from)); assert.equal(mo.prev, 'the same days of November');
  const lm = C.aohWin('lm', now);
  assert.deepEqual([lm.from, lm.to, lm.end, lm.pf, lm.pt, lm.live, lm.name, lm.prev], [local(2026, 11, 1), local(2026, 12, 1), local(2026, 12, 1), local(2026, 10, 1), local(2026, 11, 1), false, 'November 2026', 'October 2026']);
  const dy = C.aohWin('day', now, '2026-12-13');
  assert.deepEqual([dy.from, dy.to, dy.end, dy.pf, dy.pt, dy.live, dy.name], [local(2026, 12, 13), local(2026, 12, 14), local(2026, 12, 14), local(2026, 12, 12), local(2026, 12, 13), false, 'Sun 13 Dec 2026']);
  const today = C.aohWin('day', now, '2026-12-15');
  assert.equal(today.end, now); assert.equal(today.live, true); assert.equal(today.pt, today.pf + (now - today.from));
  assert.equal(C.aohWin('day', now, 'nonsense').r, '24', 'not a date: the last 24 hours');
  /* every six hours for 48 hours, midnight a day */
  const ticks = C.aohXTicks(C.aohWin('48', now));
  assert.equal(ticks.length, 8); assert.ok(ticks.every(x => x.x.getUTCHours() % 6 === 0 && !x.x.getUTCMinutes()));
  assert.deepEqual(plain(ticks.filter(x => x.day).map(x => C.ymd(x.t))), ['2026-12-14', '2026-12-15']);
});

test('the spans across summer time: Amsterdam in March has a 23-hour day', () => {
  const C = charts('Europe/Amsterdam'), now = Date.UTC(2027, 2, 30, 10); /* Tue 30 Mar 2027, 12:00 there (UTC+2) */
  const dy = C.aohWin('day', now, '2027-03-28');
  assert.equal(dy.from, Date.UTC(2027, 2, 27, 23)); assert.equal(dy.to, Date.UTC(2027, 2, 28, 22)); assert.equal(dy.to - dy.from, 23 * HOUR);
  const wk = C.aohWin('wk', now);
  assert.equal(wk.from, Date.UTC(2027, 2, 28, 22), 'Monday 29 Mar, midnight in summer time');
  const ticks = C.aohXTicks(dy);
  assert.deepEqual(plain(ticks.map(x => x.x.getUTCHours())), [0, 3, 6, 9, 12, 15, 18, 21], 'the clock\'s own hours, not UTC\'s');
});

test('by the day, the trend, the scale and the comparison', () => {
  const C = charts('America/Mexico_City'), local = (y, m, d, h = 0) => Date.UTC(y, m - 1, d, h + 6);
  /* three days and a bit by the server's hours: the mean of a day is weighted by how many counts each hour had */
  const pts = [], d0 = local(2026, 12, 10);
  for (let h = 0; h < 3 * 24 + 6; h++) { const day = Math.floor(h / 24); pts.push({ t: d0 + h * HOUR, n: 2 + day, hi: 4 + day * 2, lo: 1, c: 12 }); }
  pts[5].c = 6; pts[5].n = 14;
  const days = C.aohGroup(pts, HOUR, 'day');
  assert.equal(days.length, 4);
  assert.deepEqual(plain(days.map(b => [C.ymd(b.t), b.hi, b.lo, b.c])), [['2026-12-10', 4, 1, 282], ['2026-12-11', 6, 1, 288], ['2026-12-12', 8, 1, 288], ['2026-12-13', 10, 1, 72]]);
  assert.equal(days[0].n, Math.round((2 * 12 * 23 + 14 * 6) / 282 * 10) / 10);
  assert.equal(days[1].n, 3);
  /* the trend: full days only, at least half counted, three at the least */
  const now = local(2026, 12, 13, 6) + 30 * MIN;
  const tr = C.aohTrend(days, now);
  assert.equal(tr.n, 3, 'today, still under way, is left out');
  assert.ok(Math.abs(tr.k - (4 - days[0].n) / 2) < 1e-9, 'the slope through three points on a line… nearly: the first day\'s mean is a little higher');
  assert.equal(C.aohTrend(days.slice(0, 2), now), null, 'two days are not a trend');
  /* the scale: whole steps, the top above the most */
  for (const max of [0, 3, 9, 50, 137, 2400]) {
    const s = C.aohScale(max);
    assert.ok(s.top >= max * 1.1 || max === 0, `${max}: top ${s.top}`);
    assert.ok(s.ticks.every(v => Number.isInteger(v)), `${max}: whole steps ${s.ticks}`);
    assert.equal(s.ticks[0], 0); assert.equal(s.ticks.at(-1), s.top);
    assert.ok(s.ticks.length >= 3 && s.ticks.length <= 7, `${max}: ${s.ticks.length} ticks`);
  }
  /* the mean against the span before, when it was counted well enough */
  const w = { prev: 'the 24 hours before' }, sum = { c: 288, avg: 6 }, span = { from: 0, to: DAY };
  assert.match(C.aohVs({ sum, prev: { ...span, c: 288, avg: 5 } }, w), /up 20%<\/span> on the 24 hours before \(5\)/);
  assert.match(C.aohVs({ sum, prev: { ...span, c: 288, avg: 8 } }, w), /down 25%/);
  assert.match(C.aohVs({ sum, prev: { ...span, c: 288, avg: 6 } }, w), /^the same as the 24 hours before/);
  assert.match(C.aohVs({ sum, prev: { ...span, c: 100, avg: 5 } }, w), /Not enough counts in the 24 hours before to compare/);
  assert.match(C.aohVs({ sum, prev: { ...span, c: 288, avg: 0 } }, w), /up from none/);
  assert.equal(C.aohVs({ sum: { c: 0 } }, w), '');
  /* the fourth figure: the trend in words, and a week's busiest hour */
  const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const dw = { kind: 'days', prev: 'x' }, dd = { sum: { c: 10, avg: 3, hi: 5, hiT: 0, lo: 1 } };
  assert.match(strip(C.aohTiles(dd, dw, 0, { k: 0.02, n: 5 })), /Trend Steady the mean held over 5 full days/);
  assert.match(strip(C.aohTiles(dd, dw, 0, { k: 0.46, n: 5 })), /Trend \+0\.5 more online on average each day, over 5 full days/);
  assert.match(strip(C.aohTiles(dd, dw, 0, { k: -1.24, n: 4 })), /Trend −1\.2 fewer online/);
  assert.match(strip(C.aohTiles(dd, dw, 0, null)), /Trend – after three full days of counts/);
  const hrs = [], h0 = local(2026, 12, 14);
  for (let h = 0; h < 48; h++) hrs.push({ t: h0 + h * HOUR, n: h % 24 === 21 ? 9 : 2, c: 12 });
  assert.deepEqual(plain(C.aohBusyHour(hrs)), { h: 21, m: 9 }, '21:00 on the portal\'s clock');
  assert.match(strip(C.aohTiles(dd, { kind: 'hour', prev: 'x', live: true }, 0, null, null, { h: 21, m: 9 })), /Busiest hour 21:00 mean 9 online at that hour/);
  /* a gap breaks the line */
  const p = C.aohPath([{ t: 0, n: 1 }, { t: 5, n: 2 }, { t: 100, n: 3 }], t => t, v => v, 10);
  assert.equal((p.d.match(/M/g) || []).length, 2); assert.equal((p.area.match(/M/g) || []).length, 1, 'a lone point has no area');
});
