// The Par Pari Season Pass (31 December 2026; docs/shop.md › The Season Pass): €2.49 opens one season's Club rewards, on sale from
// five days before the season until it ends, a new one each season. The dates on the page are the server's; what a pass
// opens, and that it is nothing a match reads.
//   node --test test/season-pass.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { PASS, passFrom, passSeasons, passNext, passRuns, clubRuns, BASKETABLE, GIFTABLE, GRANTABLE } from '../functions/shop-core.js';
import { ppSeasonStart, ppSeasonEnd, PP_CLUB_RUNGS, ppClubRise, ppClubIds } from '../functions/parpari-core.js';
import { gameSource } from '../game/source.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = gameSource(), P = JSON.parse(read('functions/shop-catalogue.json')).products.pppass, part = read('game/parts/js/2026-12-31-season-pass.js'), room = read('game/lazy/ppclub.js'), DAY = 864e5;
const J = x => JSON.parse(JSON.stringify(x));

test('the catalogue: €2.49 for a season, five days before it, no gift and not in the basket', () => {
  assert.equal(PASS, 'pppass'); assert.equal(P.name, 'Par Pari Season Pass'); assert.equal(P.kind, 'season'); assert.equal(P.amount, 249); assert.equal(P.daysBefore, 5); assert.ok(P.optional && !P.giftable);
  assert.deepEqual(P.grants || [], [], 'the pieces are the Club’s'); for (const L of [BASKETABLE, GIFTABLE, GRANTABLE]) assert.ok(!L.includes('pppass'));
});

test('on sale from five days before the season to its end; the next season has its own', () => {
  const s1 = ppSeasonStart(1), e1 = ppSeasonEnd(1); assert.equal(new Date(passFrom(1)).toISOString(), '2027-01-23T00:00:00.000Z'); assert.equal(e1, ppSeasonStart(2));
  assert.deepEqual(passSeasons(passFrom(1) - 1), []); assert.equal(passNext(passFrom(1) - 1), 1); assert.deepEqual(passSeasons(passFrom(1)), [1]); assert.deepEqual(passSeasons(s1 + 9 * DAY), [1]);
  assert.deepEqual(passSeasons(e1 - 5 * DAY - 1), [1]); assert.deepEqual(passSeasons(e1 - 5 * DAY), [1, 2], 'two in the last five days'); assert.deepEqual(passSeasons(e1), [2]);
  assert.ok(!passSeasons(ppSeasonEnd(0) - DAY).includes(0), 'the preseason has none'); const last = PP_CLUB_RUNGS.length - 1; assert.deepEqual(passSeasons(ppSeasonEnd(last)), [], 'and none for a season without rewards');
});

test('the page’s dates are the server’s', () => {
  const at = [...src.match(/const SSP_AT=\[(.*)\];/)[1].matchAll(/Date\.UTC\((\d+),(\d+),(\d+)\)/g)].map(m => Date.UTC(+m[1], +m[2], +m[3]));
  assert.deepEqual(at, Array.from({ length: PP_CLUB_RUNGS.length }, (_, i) => ppSeasonStart(i + 1)), 'a start for each season with a pass, and the end of the last');
  const ctx = vm.createContext({ DAY, PCL_SETS: PP_CLUB_RUNGS, shopCatP: () => P, SHOP: { doc: null }, shopNow: () => ctx.T, shopSells: () => true, T: 0 });
  vm.runInContext(part.slice(part.indexOf('const SSP_AT='), part.indexOf('function sspGo(')).replace(/^/, 'const SPASS={k:0,pc:0};') + ';globalThis.X={sspSeasons,sspOpen,sspFrom,sspEnd,sspWants,sspCovered,sspSeason,sspHolds,sspSold};', ctx);
  for (let t = Date.UTC(2027, 0, 10); t < Date.UTC(2027, 3, 5); t += DAY / 4) { ctx.T = t; assert.deepEqual(J(ctx.X.sspSeasons().filter(k => ctx.X.sspOpen(k))), passSeasons(t), new Date(t).toISOString()); }
  /* who has it, and who needs none */
  ctx.T = ppSeasonEnd(1) - 2 * DAY; assert.equal(ctx.X.sspSeason(), 1); ctx.SHOP.doc = { pass: { 1: 5 } }; assert.equal(ctx.X.sspSeason(), 2, 'who holds this one is shown the next'); assert.ok(ctx.X.sspHolds(1) && !ctx.X.sspWants(1) && ctx.X.sspWants(2) && ctx.X.sspSold());
  ctx.SHOP.doc = { cr: [{ s: ctx.T - 9 * DAY, e: ctx.T + 9 * DAY }] }; assert.ok(ctx.X.sspCovered(1) && !ctx.X.sspWants(1), 'a member to the season’s end'); assert.ok(ctx.X.sspWants(2), 'but not to the end of the next, and not renewing');
  ctx.SHOP.doc.vip = { renews: 1 }; assert.ok(!ctx.X.sspWants(2), 'one that renews needs none');
});

test('what it opens: the season’s Club rewards at the ranks reached, before it was bought as after, and no other season’s', () => {
  const now = ppSeasonStart(1) + 9 * DAY, rr = [12, 9, 0]; assert.deepEqual(J(passRuns({ 1: 5 })), [{ s: ppSeasonStart(1), e: ppSeasonEnd(1) }]); assert.deepEqual(passRuns({ 0: 5, 9: 5 }), [], 'only for a season with one'); assert.deepEqual(passRuns(null), []);
  const got = ppClubRise(rr, [0, 0, 0], clubRuns([], { 1: 5 }), now); assert.equal(got[1], 9); assert.equal(got[0], 0); assert.equal(got[2], 0); assert.deepEqual([...ppClubIds(got)].sort(), PP_CLUB_RUNGS[1].at.slice(0, 9).flat().sort());
  assert.equal(ppClubRise(rr, [0, 0, 0], clubRuns([], {}), now)[1], 0, 'without it they stay closed');
  assert.equal(ppClubRise([12, 21, 3], [0, 9, 0], clubRuns([], { 1: 5 }), ppSeasonEnd(1) + DAY)[1], 21, 'a rank reached before the season ended, settled a day later');
});

test('it is looks only, says so, and renews nothing', () => {
  for (const w of ['No match tickets, no Seals, no better cards.', 'Nothing renews. The next season has a pass of its own.', 'What you unlock stays after the season.']) assert.ok(room.includes(w), w);
  /* no rule of Par Pari asks for a pass: the server's ops know nothing of it, but the ranks opened */
  assert.ok(!/pppass|\bpass\b\s*[:[.]/i.test(read('functions/parpari-core.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
  for (const w of ['data-act="ssp-open"', 'pass.wants(', 'pass.holds(', 'function passPage(']) assert.ok(room.includes(w), w); assert.ok(part.includes('pclPass=()=>({on:sspOn'));
});
