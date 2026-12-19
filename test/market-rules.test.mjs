import test from 'node:test';
import assert from 'node:assert/strict';
import { marketTerms, marketOffer, marketAccept, marketWithdraw, marketExpire, marketResolution, MARKET_LIFETIME } from '../functions/market-rules.js';

const terms = { giveResource: 'iron', giveAmount: 15, wantResource: 'goods', wantAmount: 20 };
const offer = () => marketOffer({ owner: 'a', region: 'meridian', terms, now: 1000 });
const acceptance = () => ({ actor: 'b', region: 'meridian', now: 2000, atWar: false, reserved: { id: 'payment1', resource: 'goods', amount: 20 } });

test('only finite whole amounts of different known resources form an offer', () => {
  assert.deepEqual(marketTerms(terms), terms);
  for (const bad of [{ giveAmount: 0 }, { giveAmount: 1.5 }, { wantAmount: Infinity }, { wantAmount: 2 ** 53 }, { giveAmount: '5' }, { wantResource: 'iron' }, { giveResource: 'silver' }, { wantResource: 'au' }]) {
    assert.equal(marketTerms({ ...terms, ...bad }), null);
  }
});
test('gold, the first rare good, trades either way like a material', () => {
  const g = { giveResource: 'gold', giveAmount: 3, wantResource: 'food', wantAmount: 240 };
  assert.deepEqual(marketTerms(g), g);
  assert.deepEqual(marketTerms({ ...g, giveResource: 'timber', wantResource: 'gold', wantAmount: 2 }), { giveResource: 'timber', giveAmount: 3, wantResource: 'gold', wantAmount: 2 });
  assert.equal(marketTerms({ ...g, wantResource: 'gold' }), null);
  /* no cap on an amount since 19 December 2026 (it was 300): a big gold sale forms an offer and settles in full */
  const big = { giveResource: 'gold', giveAmount: 5000, wantResource: 'food', wantAmount: 250000 };
  assert.deepEqual(marketTerms(big), big);
  const bo = { ...marketOffer({ owner: 'a', region: 'meridian', terms: big, now: 1000 }), status: 'accepted', acceptedBy: 'b', acceptedReservation: 'pay2' };
  assert.deepEqual(marketResolution(bo, { id: 'mk2', role: 'maker', actor: 'a', resource: 'gold', amount: 5000 }, 3000), { action: 'credit', resource: 'food', amount: 250000 });
  assert.deepEqual(marketResolution(bo, { id: 'pay2', role: 'taker', actor: 'b', resource: 'food', amount: 250000 }, 3000), { action: 'credit', resource: 'gold', amount: 5000 });
  assert.equal(marketResolution(bo, { id: 'pay2', role: 'taker', actor: 'b', resource: 'food', amount: 2 ** 53 }, 3000), null);
  const o = marketOffer({ owner: 'a', region: 'meridian', terms: g, now: 1000 });
  assert.deepEqual(marketAccept(o, { actor: 'b', region: 'meridian', now: 2000, atWar: false, reserved: { id: 'pay1', resource: 'food', amount: 240 } }).status, 'accepted');
  const done = { ...o, status: 'accepted', acceptedBy: 'b', acceptedReservation: 'pay1' };
  assert.deepEqual(marketResolution(done, { id: 'pay1', role: 'taker', actor: 'b', resource: 'food', amount: 240 }, 3000), { action: 'credit', resource: 'gold', amount: 3 });
  assert.deepEqual(marketResolution(done, { id: 'mk1', role: 'maker', actor: 'a', resource: 'gold', amount: 3 }, 3000), { action: 'credit', resource: 'food', amount: 240 });
});
test('acceptance requires a live offer, a different nation in the same region, peace, and the exact reserved payment', () => {
  const o = offer(), a = acceptance();
  assert.deepEqual(marketAccept(o, a), { status: 'accepted', acceptedBy: 'b', acceptedReservation: 'payment1', acceptedAt: 2000 });
  assert.equal(marketAccept(o, { ...a, now: 1000 + MARKET_LIFETIME }).error, 'gone');
  assert.equal(marketAccept({ ...o, status: 'accepted' }, a).error, 'gone');
  assert.equal(marketAccept(o, { ...a, actor: 'a' }).error, 'participant');
  assert.equal(marketAccept(o, { ...a, region: 'elsewhere' }).error, 'participant');
  assert.equal(marketAccept(o, { ...a, atWar: true }).error, 'war');
  assert.equal(marketAccept(o, { ...a, reserved: { resource: 'goods', amount: 19 } }).error, 'payment');
});
test('only the owner can withdraw an open offer', () => {
  assert.deepEqual(marketWithdraw(offer(), { actor: 'a', now: 5000 }), { status: 'withdrawn', closedAt: 5000 });
  assert.equal(marketWithdraw(offer(), { actor: 'b', now: 5000 }).error, 'participant');
  assert.equal(marketWithdraw({ ...offer(), status: 'accepted' }, { actor: 'a', now: 5000 }).error, 'gone');
});

test('settlement pays both winning parties and refunds competing reservations', () => {
  const o = { ...offer(), status: 'accepted', acceptedBy: 'b', acceptedReservation: 'payment1' };
  const maker = { id: 'offer1', role: 'maker', actor: 'a', resource: 'iron', amount: 15 };
  const taker = { id: 'payment1', role: 'taker', actor: 'b', resource: 'goods', amount: 20 };
  assert.deepEqual(marketResolution(o, maker, 2000), { action: 'credit', resource: 'goods', amount: 20 });
  assert.deepEqual(marketResolution(o, taker, 2000), { action: 'credit', resource: 'iron', amount: 15 });
  assert.deepEqual(marketResolution(o, { ...taker, actor: 'c' }, 2000), { action: 'refund', resource: 'goods', amount: 20 });
  assert.deepEqual(marketResolution(o, { ...taker, id: 'payment2' }, 2000), { action: 'refund', resource: 'goods', amount: 20 });
});

test('withdrawal and expiration refund, while an unknown offer or mismatched reservation waits', () => {
  const o = offer(), maker = { id: 'offer1', role: 'maker', actor: 'a', resource: 'iron', amount: 15 };
  assert.deepEqual(marketResolution(null, maker, 2000), { action: 'wait' });
  assert.deepEqual(marketResolution(o, maker, 2000), { action: 'wait' });
  assert.deepEqual(marketResolution({ ...o, status: 'withdrawn' }, maker, 2000), { action: 'refund', resource: 'iron', amount: 15 });
  assert.deepEqual(marketResolution(o, maker, 1000 + MARKET_LIFETIME), { action: 'wait' });
  assert.deepEqual(marketResolution({ ...o, status: 'expired' }, maker, 1000 + MARKET_LIFETIME), { action: 'refund', resource: 'iron', amount: 15 });
  assert.deepEqual(marketResolution(o, { ...maker, amount: 14 }, 1000 + MARKET_LIFETIME), { action: 'wait' });
});

test('expiration is a server transition which cannot overwrite an accepted offer', () => {
  const o = offer(), at = 1000 + MARKET_LIFETIME;
  assert.equal(marketExpire(o, at - 1).error, 'early');
  assert.deepEqual(marketExpire(o, at), { status: 'expired', closedAt: at });
  assert.equal(marketExpire({ ...o, status: 'accepted' }, at).error, 'gone');
});
