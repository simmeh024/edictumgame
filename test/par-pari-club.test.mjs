// Par Pari's Club rewards at every rank-up (docs/par-pari.md › Club rewards at every rank-up): the list, what opens a
// rank's Club reward and when, the Shop's own word on who is a member for it, and the Card Studio's checks. No Firebase
// and no browser. The game's side is test/par-pari-club-page.test.mjs, the server's test/par-pari-ops.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PP_CLUB_RUNGS, PP_CLUB_IDS, PP_RUNGS, PP_RUNG_IDS, PP_CRATE_IDS, PP_RUNG_TOP, PP_WINS, PP_PACK_BACKS, ppClubIds, ppClubRise, ppClubGold, ppRecord, ppRoll, ppSettle, ppCd, ppCdClean, ppCdCheck, ppSeasonStart, ppSeasonEnd, ppPackBackSvg, PP } from '../functions/parpari-core.js';
import { entitlement, CATALOGUE } from '../functions/shop-core.js';

const DAY = 86400000, now = PP.START + 10 * DAY, run = (s, e) => [{ s, e }];

test('the list: twenty-one ranks in each of the three seasons, four rewards at the last, no piece twice or already given elsewhere', () => {
  assert.equal(PP_CLUB_RUNGS.length, PP_RUNGS.length);
  for (const S of PP_CLUB_RUNGS) { assert.equal(S.at.length, PP_RUNG_TOP); S.at.forEach((x, i) => assert.ok(x.length >= 1 && x.length <= 3, 'rank ' + (i + 1))); assert.equal(S.at[PP_RUNG_TOP - 1].length, 3, 'headwear, a win’s scene, an epithet; the mark is the fourth'); }
  assert.equal(new Set(PP_CLUB_IDS).size, PP_CLUB_IDS.length);
  const sold = new Set(Object.values(CATALOGUE.products).flatMap(p => p.grants || []));
  for (const id of PP_CLUB_IDS) assert.ok(!PP_RUNG_IDS.includes(id) && !PP_CRATE_IDS.includes(id) && !sold.has(id), id);
  for (const a of Object.keys(PP_WINS)) assert.ok(PP_CLUB_IDS.includes('pa-' + a), a);
  for (const id of PP_CLUB_IDS.filter(i => i.startsWith('pb-'))) assert.ok(PP_PACK_BACKS[id.slice(3)], id);
});

test('joining opens every rank reached in the season under way, and leaving takes nothing back', () => {
  assert.deepEqual(ppClubRise([9, 0, 0, 0], [0, 0, 0, 0], [], now), [0, 0, 0, 0], 'not a member');
  const rc = ppClubRise([9, 0, 0, 0], [0, 0, 0, 0], run(now - DAY, now + 30 * DAY), now);
  assert.deepEqual(rc, [9, 0, 0, 0]);
  assert.equal(ppClubIds(rc).length, PP_CLUB_RUNGS[0].at.slice(0, 9).flat().length);
  assert.deepEqual(ppClubRise([12, 0, 0, 0], rc, run(now - DAY, now), now + DAY), [9, 0, 0, 0], 'left: what was open stays, what came after is closed');
  assert.deepEqual(ppClubRise([12, 0, 0, 0], rc, run(now + 5 * DAY, now + 35 * DAY), now + 6 * DAY), [12, 0, 0, 0], 'back in the same season: all of it');
  assert.deepEqual(ppClubRise([16, 0, 0], [15, 0, 0], run(now - DAY, now + DAY), now), [19, 0, 0, 0], 'a list from before Lapis came is read on the ladder of eight groups');
});

test('a season’s set closes with the season, unless the nation was a member as it ended', () => {
  const S1 = ppSeasonStart(1) + 2 * DAY;
  assert.deepEqual(ppClubRise([21, 3, 0, 0], [0, 0, 0, 0], run(S1 - DAY, S1 + 30 * DAY), S1), [0, 3, 0, 0], 'joined in Season I: the preseason’s ranks stay closed');
  assert.deepEqual(ppClubRise([21, 3, 0, 0], [4, 0, 0, 0], run(S1 - DAY, S1 + 30 * DAY), S1), [4, 3, 0, 0], 'and what was open there stays');
  assert.deepEqual(ppClubRise([21, 3, 0, 0], [0, 0, 0, 0], run(ppSeasonEnd(0) - DAY, ppSeasonEnd(0) + DAY), S1 + 5 * DAY), [21, 0, 0, 0], 'a member as the preseason ended, not now');
  assert.deepEqual(ppClubRise([21, 21, 21, 0], [0, 0, 0, 0], run(0, now * 2), now), [21, 0, 0, 0], 'a season not begun opens nothing');
});

test('who is a member for it: paid, given, granted and founders’ time, not the three-day trial or a week won', () => {
  const day0 = now - 5 * DAY, only = o => entitlement({ now, ...o }).cr;
  assert.deepEqual(entitlement({ now }).cr, []);
  const txs = [{ id: 't1', product: 'vip', ok: true, ck: true, created: day0, paid: day0, period: { s: day0, e: day0 + 30 * DAY }, sub: 's1', status: 'completed' }], subs = { s1: { status: 'active', firstTxn: 't1' } };
  assert.deepEqual(only({ txs, subs }), [{ s: day0, e: day0 + 30 * DAY }], 'a paid month');
  assert.deepEqual(only({ txs, subs, adjs: [{ txn: 't1', action: 'refund', type: 'full', status: 'approved', full: true, all: true }] }), [], 'refunded: no membership, so nothing more opens');
  assert.deepEqual(only({ comp: { at: day0, until: now + 20 * DAY } }), [{ s: day0, e: now + 20 * DAY }], 'granted by an admin');
  assert.equal(only({ prizes: [day0] }).length, 1, 'a month won');
  assert.deepEqual(only({ shortPrizes: [day0] }), [], 'the three-day trial');
  assert.deepEqual(only({ weekPrizes: [day0] }), [], 'a week won');
  const both = entitlement({ now, comp: { at: day0, until: now + DAY }, weekPrizes: [day0] });
  assert.equal(both.cr[0].e, now + DAY, 'a week after a granted month does not lengthen it'); assert.ok(both.vip.until > now + DAY, 'though the membership runs on');
});

test('the ladder record keeps rc through a match and a new season, and gold marks follow it', () => {
  const L = { gv: 1, s: 2090, hi: 2090, ss: 0, w: 9, rr: [20, 0, 0, 0], rc: [20, 0, 0, 0], top: 6 };
  assert.deepEqual(ppRecord(L).rc, [20, 0, 0, 0]); assert.deepEqual(ppRecord({}).rc, [0, 0, 0, 0]);
  const x = ppSettle(L, { role: 'a', res: 'w', opp: 2090, foe: 'u', fnm: 'X', c: [], now });
  assert.deepEqual([x.L.rr[0], x.L.rc[0]], [21, 20], 'a match raises the rank, not what is open');
  assert.deepEqual(ppRoll({ ...L, rc: [21, 0, 0, 0] }, 1).rc, [21, 0, 0, 0]);
  assert.equal(ppClubGold({ rc: [21, 20, 21, 0] }), 5); assert.equal(ppClubGold(null), 0);
});

test('the Card Studio: a Club back or a win’s scene only for the nation that holds it', () => {
  assert.deepEqual(ppCdCheck({ w: 'sphinx' }, 0, []), { code: 'pp_club', w: 'sphinx' });
  assert.deepEqual(ppCdCheck({ w: 'frost' }, 0, []), { code: 'pp_pack', w: 'frost' });
  assert.deepEqual(ppCdCheck({ a: 'wings' }, 0, ['pb-sphinx']), { code: 'pp_club', a: 'wings' });
  assert.deepEqual(ppCdCheck({ w: 'sphinx', a: 'wings' }, 0, ['pb-sphinx', 'pa-wings']), { code: '' });
  assert.deepEqual(ppCdCheck({ a: 'nope' }, 0, []), { code: 'pp_design' }); assert.deepEqual(ppCdCheck({ a: 'constructor' }, 0, []), { code: 'pp_design' });
  assert.deepEqual(ppCdClean({ a: 'gold', b: 'classic' }), { a: 'gold' }); assert.equal(ppCd({ a: 'gold' }, 0).a, 'gold'); assert.equal(ppCd({ a: 'x' }, 0).a, undefined);
});

test('the three Club backs are drawn, each a different picture with no words and no outside address', () => {
  const s = ['paradehelm', 'turningroom', 'sphinx'].map(ppPackBackSvg);
  assert.equal(new Set(s).size, 3);
  for (const x of s) { assert.match(x, /^<svg viewBox="0 0 60 84"/); assert.ok(!/<text|https?:|<script/.test(x)); assert.ok(x.length > 1500 && x.length < 16000, String(x.length)); }
});
